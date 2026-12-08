import { describe, it, expect, vi } from "vitest";
import { Vector3, SkinnedMesh } from "three";
import {
  cloneModel,
  decodeGlb,
  disposeInstanceModel,
  ImportedAnimation,
  glbPartsToAssembly,
  ResourceModels,
  SceneGraph,
} from "@k511/three";
import {
  createProject,
  DocumentStore,
  MemoryResourceRepository,
  parseProject,
  serializeProject,
  assemblyAsset,
  assemblyPlacement,
} from "@k511/core";
import { AssetImport } from "../packages/editor3d-lab/src/assetImport";
import { skinnedGlbFixture } from "./skinnedGlbFixture";
const skin = (root: { getObjectByName(name: string): unknown }) =>
  root.getObjectByName("Body") as SkinnedMesh;
const vertex = (mesh: SkinnedMesh) =>
  mesh
    .applyBoneTransform(
      2,
      new Vector3().fromBufferAttribute(mesh.geometry.attributes.position, 2),
    )
    .toArray();
describe("skinned GLB import", () => {
  it("rejects invalid joint references and out-of-range vertex joint indices", async () => {
    const bytes = skinnedGlbFixture(),
      view = new DataView(bytes.buffer),
      length = view.getUint32(12, true);
    const text = new TextDecoder().decode(bytes.slice(20, 20 + length));
    const invalid = bytes.slice();
    invalid.set(
      new TextEncoder().encode(
        text.replace('"joints":[2,3]', '"joints":[2,9]'),
      ),
      20,
    );
    await expect(decodeGlb(invalid)).rejects.toMatchObject({
      code: "invalidGlb",
    });
    const doc = JSON.parse(text);
    const jointView = doc.bufferViews[doc.accessors[3].bufferView];
    new DataView(bytes.buffer).setUint16(
      28 + length + jointView.byteOffset,
      20,
      true,
    );
    await expect(decodeGlb(bytes)).rejects.toMatchObject({
      code: "invalidGlb",
    });
  });

  it.each([false, true])(
    "keeps bones, weighted deformation and named/UUID clip targets private (unnamed=%s)",
    async (unnamed) => {
      const model = await decodeGlb(skinnedGlbFixture(unnamed));
      const a = cloneModel(model.scene),
        b = cloneModel(model.scene),
        sa = skin(a),
        sb = skin(b);
      expect(model.info).toEqual({
        boneCount: 2,
        clips: [
          { name: "bend", duration: 1 },
          { name: "lift", duration: 1 },
        ],
      });
      expect(sa.geometry).toBe(sb.geometry);
      expect(sa.material).not.toBe(sb.material);
      expect(sa.skeleton).not.toBe(sb.skeleton);
      expect(sa.skeleton.bones[0]).not.toBe(sb.skeleton.bones[0]);
      const p = new ImportedAnimation(a);
      p.sample(0, 1);
      expect(vertex(sa)[0]).toBeCloseTo(1.5);
      expect(vertex(sb)[0]).toBeCloseTo(0.5);
      expect(vertex(skin(model.scene))[0]).toBeCloseTo(0.5);
      p.sample(0, 0.3);
      const direct = vertex(sa);
      p.sample(1, 0.7);
      p.sample(0, 0.3);
      expect(vertex(sa)).toEqual(direct);
      p.sample(1, 1);
      expect(vertex(sa)).toEqual([0.5, 2.5, 0]);
      p.sample(null);
      expect(vertex(sa)).toEqual([0.5, 0.5, 0]);
      sa.skeleton.computeBoneTexture();
      const texture = sa.skeleton.boneTexture!,
        release = vi.spyOn(texture, "dispose");
      const geometry = vi.spyOn(sa.geometry, "dispose");
      p.dispose();
      disposeInstanceModel(a);
      expect(release).toHaveBeenCalledOnce();
      expect(geometry).not.toHaveBeenCalled();
      disposeInstanceModel(b);
      model.dispose();
      expect(geometry).toHaveBeenCalledOnce();
    },
  );
  it("rejects static conversion and invalid clip samples without dropping the skeleton", async () => {
    const model = await decodeGlb(skinnedGlbFixture());
    expect(() =>
      glbPartsToAssembly(model.scene, "res", "asset", "Converted", () =>
        crypto.randomUUID(),
      ),
    ).toThrow(/retain their skeleton/);
    const p = new ImportedAnimation(model.scene);
    expect(() => p.sample(20, 0)).toThrow();
    expect(() => p.sample(0, NaN)).toThrow();
    p.dispose();
    model.dispose();
  });
  it("imports atomically, retains bytes through undo/redo and serializes only metadata", async () => {
    const bytes = skinnedGlbFixture(),
      store = new DocumentStore(createProject()),
      resources = new MemoryResourceRepository();
    const importer = new AssetImport(store, resources);
    await importer.start({
      name: "character.glb",
      size: bytes.length,
      arrayBuffer: async () => bytes.slice().buffer,
    });
    expect(importer.state.status).toBe("ready");
    expect(store.document.assets[0]).toMatchObject({
      kind: "assembly",
      importedModel: { info: { boneCount: 2 } },
    });
    const saved = store.document,
      id = saved.resources[0].id;
    expect(parseProject(JSON.parse(serializeProject(saved)))).toEqual(saved);
    store.undo();
    expect(store.document.assets).toHaveLength(0);
    expect((await resources.get(id))!.bytes).toEqual(bytes);
    store.redo();
    expect(store.document).toEqual(saved);
  });
  it("poses one nested occurrence, updates bounds/picking data, and keeps siblings/rest/history intact", async () => {
    const bytes = skinnedGlbFixture(),
      resources = new MemoryResourceRepository();
    const record = {
      id: "res",
      name: "Rig.glb",
      mimeType: "model/gltf-binary",
      byteLength: bytes.length,
    };
    await resources.put(record, bytes);
    const store = new DocumentStore({
      ...createProject(),
      resources: [record],
      assets: [
        {
          version: 1,
          id: "skin",
          name: "Skin",
          revision: 1,
          kind: "mesh",
          source: { type: "resource", resourceId: "res" },
          material: { color: "#ffffff" },
        },
        {
          ...assemblyAsset("outer", "Outer"),
          nodes: [
            assemblyPlacement("skin", "left", "Left"),
            assemblyPlacement("skin", "right", "Right"),
          ],
        },
      ],
      instances: [
        assemblyPlacement("outer", "one", "One"),
        assemblyPlacement("outer", "two", "Two"),
      ],
    });
    const models = new ResourceModels(resources),
      graph = new SceneGraph(store.document, models);
    await vi.waitFor(() => expect(models.states[0]?.status).toBe("ready"));
    graph.sync(store.document);
    const before = serializeProject(store.document),
      bounds = graph.bounds("one");
    expect(graph.sampleImportedClip("one", ["left"], 0, 1)).toBe(true);
    const left = graph.lookup({
      instanceId: "one",
      address: { kind: "root", occurrenceIds: ["left"] },
    })!;
    const right = graph.lookup({
      instanceId: "one",
      address: { kind: "root", occurrenceIds: ["right"] },
    })!;
    expect(vertex(skin(left))[0]).toBeCloseTo(1.5);
    expect(vertex(skin(right))[0]).toBeCloseTo(0.5);
    expect(graph.bounds("one").max.x).toBeGreaterThan(bounds.max.x);
    expect(graph.bounds("two").max.x).toEqual(bounds.max.x);
    graph.sampleImportedClip("one", ["left"], null);
    expect(graph.bounds("one").max.x).toEqual(bounds.max.x);
    expect(serializeProject(store.document)).toEqual(before);
    expect(store.canUndo).toBe(false);
    graph.dispose();
    expect(models.states).toHaveLength(0);
    models.dispose();
  });
});
