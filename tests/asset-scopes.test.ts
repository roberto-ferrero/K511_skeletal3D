import { describe, expect, it } from "vitest";
import { Mesh, MeshStandardMaterial, Vector3 } from "three";
import {
  assemblyAsset,
  assemblyPlacement,
  assetType,
  createProject,
  DocumentStore,
  emptyAnimation,
  identityTransform,
  parseProject,
  prepareAssetPublication,
  resolveTarget,
  serializeProject,
  sceneAnimationScope,
  type MeshAsset,
  type AssemblyAsset,
} from "@k511/core";
import {
  decodeGlb,
  meshElements,
  ResourceModels,
  SceneGraph,
} from "@k511/three";
import { MemoryResourceRepository } from "@k511/core";
import { mesh } from "./fixtures";
import { glbFixture } from "./glbFixture";
import { skinnedGlbFixture } from "./skinnedGlbFixture";
import { AssetImport } from "../packages/editor3d-lab/src/assetImport";

describe("asset editing scopes", () => {
  it("imports a skinned GLB as a real RiggedAssembly even before its internal timeline is opened", async () => {
    const store = new DocumentStore(createProject()),
      resources = new MemoryResourceRepository(),
      bytes = skinnedGlbFixture();
    await new AssetImport(store, resources).start({
      name: "character.glb",
      size: bytes.length,
      arrayBuffer: async () => bytes.slice().buffer,
    });
    const asset = store.document.assets[0];
    expect(asset.kind).toBe("assembly");
    expect(assetType(asset)).toBe("RiggedAssembly");
    expect(asset).toMatchObject({ importedModel: { info: { boneCount: 2 } } });
    expect(asset).not.toHaveProperty("source");
    expect(store.document.clips).toBeUndefined();
    expect(
      (await resources.get(store.document.resources[0].id))!.bytes,
    ).toEqual(bytes);
    store.undo();
    expect(store.document.assets).toEqual([]);
    store.redo();
    expect(store.document.assets[0]).toEqual(asset);
  });
  it("migrates edited clips without changing identities, instances or source bytes", () => {
    const owner = {
      ...assemblyAsset("mesh", "Cube"),
      importedModel: { resourceId: "res", info: { boneCount: 2, clips: [] } },
    };
    const clip = emptyAnimation(owner, "edited", "Edited");
    const legacy = {
      ...mesh(),
      source: {
        type: "resource" as const,
        resourceId: "res",
        info: owner.importedModel.info,
      },
      importedClips: [clip],
      hiddenImportedClips: [0],
    };
    const document = {
      ...createProject(),
      assets: [legacy],
      resources: [
        {
          id: "res",
          name: "rig.glb",
          mimeType: "model/gltf-binary",
          byteLength: 4,
        },
      ],
      instances: [assemblyPlacement("mesh", "one", "Character")],
    };
    const result = parseProject(document);
    expect(result.assets[0]).toMatchObject({
      kind: "assembly",
      id: "mesh",
      importedClips: [clip],
      hiddenImportedClips: [0],
    });
    expect(result.instances).toEqual(document.instances);
    expect(parseProject(JSON.parse(serializeProject(result)))).toEqual(result);
    expect(assetType({ ...owner, importedClips: [] })).toBe("RiggedAssembly");
  });
  it("preserves generic legacy Mesh clips by promoting their owner and retaining a static geometry child", () => {
    const clip = emptyAnimation(
      assemblyAsset("owner", "Owner"),
      "motion",
      "Motion",
    );
    const result = parseProject({
      ...createProject(),
      assets: [{ ...mesh(), clips: [clip] }],
    });
    const owner = result.assets.find((a) => a.id === "mesh") as AssemblyAsset;
    expect(owner.kind).toBe("assembly");
    expect(owner.clips).toEqual([clip]);
    expect(owner.nodes).toHaveLength(1);
    expect(
      result.assets.find((a) => a.id === owner.nodes[0].assetId),
    ).toMatchObject({ kind: "mesh", source: mesh().source });
    expect(parseProject(result)).toEqual(result);
  });
  it("serializes Scene clips separately and validates their instance addresses", () => {
    const document = {
      ...createProject(),
      assets: [mesh()],
      instances: [assemblyPlacement("mesh", "one", "One")],
    };
    const scope = sceneAnimationScope(document);
    const clip = {
      ...emptyAnimation(scope, "scene-motion", "Scene motion"),
      targets: [
        {
          objectKey: "one",
          target: { kind: "node" as const, occurrenceIds: [], id: "one" },
        },
      ],
    };
    const result = parseProject({ ...document, clips: [clip] });
    expect(result.assets[0]).not.toHaveProperty("clips");
    expect(sceneAnimationScope(result).clips).toHaveLength(1);
    expect(() => parseProject({ ...result, instances: [] })).toThrow(
      /Missing node/,
    );
  });
  it("extracts private static elements without changing their appearance and publishes movement relative to the origin", async () => {
    const bytes = glbFixture(),
      decoded = await decodeGlb(bytes),
      resources = new MemoryResourceRepository();
    const record = {
      id: "res",
      name: "parts.glb",
      mimeType: "model/gltf-binary",
      byteLength: bytes.length,
    };
    await resources.put(record, bytes);
    const asset: MeshAsset = {
      ...mesh(),
      source: { type: "resource", resourceId: "res" },
    };
    const elements = meshElements(asset, decoded.scene);
    expect(elements.map((e) => e.transform.position)).toEqual([
      [3, 2, 3],
      [-1, 2, 3],
    ]);
    const project = {
      ...createProject(),
      assets: [asset],
      resources: [record],
      instances: [
        assemblyPlacement("mesh", "one", "One"),
        {
          ...assemblyPlacement("mesh", "two", "Two"),
          transform: {
            ...identityTransform(),
            position: [10, 0, 0] as [number, number, number],
          },
        },
      ],
    };
    const models = new ResourceModels(resources);
    const graph = new SceneGraph(project, models);
    await new Promise<void>((resolve) => {
      const off = models.subscribe(() => {
        if (models.states.every((s) => s.status === "ready")) {
          off();
          resolve();
        }
      });
    });
    graph.sync(project);
    const bounds = graph.bounds("one").clone();
    const store = new DocumentStore(project);
    const published = { ...asset, elements };
    store.execute(
      prepareAssetPublication(store.document, {
        base: asset,
        candidate: published,
      }),
    );
    graph.sync(store.document);
    expect(graph.bounds("one").min.toArray()).toEqual(bounds.min.toArray());
    expect(graph.bounds("one").max.toArray()).toEqual(bounds.max.toArray());
    const original = store.document.assets[0] as MeshAsset;
    const next = structuredClone(original);
    next.elements![0].transform.position[0] += 2;
    next.elements![0].material.color = "#00ff00";
    next.elements![0].overrideMaterial = true;
    store.execute(
      prepareAssetPublication(store.document, {
        base: original,
        candidate: next,
      }),
    );
    graph.sync(store.document);
    expect(graph.placements.get("one")!.position.toArray()).toEqual([0, 0, 0]);
    expect(graph.placements.get("two")!.position.toArray()).toEqual([10, 0, 0]);
    const meshes: Mesh[] = [];
    graph.placements.get("one")!.traverse((o) => {
      if (o instanceof Mesh) meshes.push(o);
    });
    expect(meshes[0].getWorldPosition(new Vector3()).toArray()).toEqual([
      5, 2, 3,
    ]);
    expect(
      (meshes[0].material as MeshStandardMaterial).color.getHexString(),
    ).toBe("00ff00");
    expect(() =>
      resolveTarget(store.document.assets, "mesh", {
        kind: "node",
        occurrenceIds: [],
        id: elements[0].id,
      }),
    ).toThrow(/assembly/);
    store.undo();
    graph.sync(store.document);
    expect(graph.bounds("one").max.toArray()).toEqual(bounds.max.toArray());
    expect((await resources.get("res"))!.bytes).toEqual(bytes);
    graph.dispose();
    models.dispose();
    decoded.dispose();
  });
});
