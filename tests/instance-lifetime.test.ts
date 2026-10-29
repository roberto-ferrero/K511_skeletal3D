import { describe, expect, it, vi } from "vitest";
import {
  Color,
  Mesh,
  MeshStandardMaterial,
  Object3D,
  PerspectiveCamera,
  Quaternion,
  Raycaster,
  Texture,
  Vector3,
} from "three";
import {
  createProject,
  DocumentStore,
  identityTransform,
  instanceMaterialColor,
  MemoryResourceRepository,
  parseProject,
  placeAsset,
  removeInstance,
  renameInstance,
  setInstanceMaterialColor,
} from "@k511/core";
import {
  decodeGlb,
  frameBounds,
  ResourceModels,
  SceneGraph,
  type DecodedGlb,
} from "@k511/three";
import { mesh, fixture } from "./fixtures";
import { glbFixture } from "./glbFixture";

function primitiveStore() {
  return new DocumentStore({ ...createProject(), assets: [mesh()] });
}
function firstMesh(root: Object3D): Mesh {
  let result!: Mesh;
  root.traverse((object) => {
    if (!result && object instanceof Mesh) result = object;
  });
  return result;
}
const mat = (object: Mesh) => object.material as MeshStandardMaterial;
async function resourceFixture(decode = decodeGlb) {
  const repository = new MemoryResourceRepository(),
    bytes = glbFixture();
  const resource = {
    id: "glb",
    name: "Model.glb",
    mimeType: "model/gltf-binary",
    byteLength: bytes.length,
  };
  await repository.put(resource, bytes);
  const store = new DocumentStore({
    ...createProject(),
    assets: [{ ...mesh(), source: { type: "resource", resourceId: "glb" } }],
    resources: [resource],
  });
  store.execute(placeAsset("mesh", "a", "First"));
  store.execute(placeAsset("mesh", "b", "Second"));
  const models = new ResourceModels(repository, decode),
    graph = new SceneGraph(store.document, models);
  return { repository, store, models, graph };
}
async function ready(
  models: ResourceModels,
  graph: SceneGraph,
  store: DocumentStore,
) {
  await vi.waitFor(() => expect(models.states[0]?.status).toBe("ready"));
  graph.sync(store.document);
}

describe("named scene instances", () => {
  it("places distinct IDs from a shared definition with independent transforms and atomic undo", () => {
    const store = primitiveStore();
    store.execute(placeAsset("mesh", "a"));
    store.execute(placeAsset("mesh", "b"));
    expect(store.document.assets).toHaveLength(1);
    expect(store.document.instances.map((i) => i.name)).toEqual([
      "Cube",
      "Cube 2",
    ]);
    store.execute({
      label: "Move first",
      apply(doc) {
        doc.instances[0].transform.position[0] = 5;
        return doc;
      },
    });
    expect(store.document.instances[1].transform.position).toEqual([0, 0, 0]);
    store.undo();
    store.undo();
    expect(store.document.instances.map((i) => i.id)).toEqual(["a"]);
    store.redo();
    expect(store.document.instances[1].id).toBe("b");
  });
  it("supports assembly placement, rejects duplicate names and retains stable identity on rename", () => {
    const store = new DocumentStore(fixture());
    store.execute(placeAsset("robot", "third", "Third robot"));
    store.execute(renameInstance("third", "Renamed"));
    expect(store.document.instances.at(-1)?.id).toBe("third");
    const before = store.document;
    expect(() =>
      store.execute(placeAsset("robot", "fourth", "Renamed")),
    ).toThrow();
    expect(() => store.execute(renameInstance("third", "   "))).toThrow();
    expect(() => store.execute(placeAsset("missing", "x"))).toThrow();
    expect(store.document).toEqual(before);
  });
  it("removes scene descendants, preserves library data and restores the subtree in one undo", () => {
    const store = primitiveStore();
    store.execute(placeAsset("mesh", "a"));
    store.execute(placeAsset("mesh", "b"));
    store.execute(placeAsset("mesh", "c"));
    store.execute({
      label: "Parent",
      apply(doc) {
        doc.instances[1].parentId = "a";
        return doc;
      },
    });
    const before = store.document;
    store.execute(removeInstance("a"));
    expect(store.document.instances.map((i) => i.id)).toEqual(["c"]);
    expect(store.document.assets).toEqual(before.assets);
    store.undo();
    expect(store.document).toEqual(before);
    store.redo();
    expect(store.document.instances).toHaveLength(1);
  });
  it("serializes explicit per-instance colors, validates them and resets only that property", () => {
    const store = primitiveStore();
    store.execute(placeAsset("mesh", "a"));
    store.execute(placeAsset("mesh", "b"));
    store.execute(setInstanceMaterialColor("a", "#123456"));
    expect(
      instanceMaterialColor(
        parseProject(JSON.parse(JSON.stringify(store.document))).instances[0],
      ),
    ).toBe("#123456");
    expect(instanceMaterialColor(store.document.instances[1])).toBeUndefined();
    expect(() => store.execute(setInstanceMaterialColor("b", "red"))).toThrow();
    const broken = store.document;
    broken.instances[0].overrides[0].value = 42;
    expect(() => parseProject(broken)).toThrow(/color/);
    store.execute(setInstanceMaterialColor("a", null));
    expect(store.document.instances[0].overrides).toEqual([]);
    store.undo();
    expect(instanceMaterialColor(store.document.instances[0])).toBe("#123456");
  });
});

describe("shared immutable resources with private instance state", () => {
  it("shares primitive geometry while keeping materials and survivor objects independent", () => {
    const store = primitiveStore();
    store.execute(placeAsset("mesh", "a"));
    store.execute(placeAsset("mesh", "b"));
    const graph = new SceneGraph(store.document),
      a = firstMesh(graph.placements.get("a")!),
      b = firstMesh(graph.placements.get("b")!);
    expect(a.geometry).toBe(b.geometry);
    expect(a.material).not.toBe(b.material);
    const geometry = vi.spyOn(a.geometry, "dispose"),
      material = vi.spyOn(mat(a), "dispose");
    store.execute(setInstanceMaterialColor("a", "#ff0000"));
    graph.sync(store.document);
    expect(mat(a).color.getHexString()).toBe("ff0000");
    expect(mat(b).color.getHexString()).toBe("42aaff");
    store.execute(removeInstance("a"));
    graph.sync(store.document);
    expect(firstMesh(graph.placements.get("b")!)).toBe(b);
    expect(material).toHaveBeenCalledTimes(1);
    expect(geometry).not.toHaveBeenCalled();
    store.execute(removeInstance("b"));
    graph.sync(store.document);
    expect(geometry).toHaveBeenCalledTimes(1);
    graph.dispose();
    expect(geometry).toHaveBeenCalledTimes(1);
  });
  it("retains scene children when a parent content definition changes", () => {
    const store = primitiveStore();
    store.execute(placeAsset("mesh", "a"));
    store.execute(placeAsset("mesh", "b"));
    store.execute({
      label: "Parent",
      apply(doc) {
        doc.assets.push({ ...mesh(), id: "other" });
        doc.instances[1].assetId = "other";
        doc.instances[1].parentId = "a";
        return doc;
      },
    });
    const graph = new SceneGraph(store.document),
      child = graph.placements.get("b")!,
      material = vi.spyOn(mat(firstMesh(child)), "dispose");
    store.execute({
      label: "Definition",
      apply(doc) {
        const asset = doc.assets[0];
        if (asset.kind === "mesh") asset.material.color = "#ffffff";
        return doc;
      },
    });
    graph.sync(store.document);
    expect(graph.placements.get("b")).toBe(child);
    expect(child.parent).toBe(graph.placements.get("a"));
    expect(material).not.toHaveBeenCalled();
    graph.dispose();
  });
  it("shares GLB geometry and textures; editing/removing one copy cannot change or dispose the other", async () => {
    const imageClose = vi.fn(),
      texture = new Texture();
    texture.image = { close: imageClose };
    const decode = vi.fn(async (bytes: Uint8Array) => {
      const result = await decodeGlb(bytes);
      result.scene.traverse((o) => {
        if (o instanceof Mesh) mat(o).map = texture;
      });
      return result;
    });
    const { store, models, graph, repository } = await resourceFixture(decode);
    await ready(models, graph, store);
    const a = firstMesh(graph.placements.get("a")!),
      b = firstMesh(graph.placements.get("b")!),
      survivor = graph.placements.get("b");
    expect(decode).toHaveBeenCalledTimes(1);
    expect(a.geometry).toBe(b.geometry);
    expect(mat(a).map).toBe(mat(b).map);
    expect(a.material).not.toBe(b.material);
    const geometry = vi.spyOn(a.geometry, "dispose"),
      tex = vi.spyOn(texture, "dispose"),
      original = mat(b).color.clone();
    const source = firstMesh(models.get("glb")!),
      sourcePosition = source.position.clone(),
      otherPosition = b.position.clone();
    a.position.x += 6;
    mat(a).roughness = 0.19;
    store.execute(setInstanceMaterialColor("a", "#ff0000"));
    graph.sync(store.document);
    expect(mat(a).color.equals(new Color("#ff0000"))).toBe(true);
    expect(mat(b).color.equals(original)).toBe(true);
    expect(a.position.x).toBe(sourcePosition.x + 6);
    expect(b.position.equals(otherPosition)).toBe(true);
    expect(source.position.equals(sourcePosition)).toBe(true);
    expect(mat(b).roughness).not.toBe(0.19);
    store.execute(setInstanceMaterialColor("a", null));
    graph.sync(store.document);
    expect(mat(a).color.equals(original)).toBe(true);
    expect(mat(a).roughness).toBe(0.19);
    store.execute({
      label: "Move",
      apply(doc) {
        doc.instances[0].transform.position[0] = 8;
        return doc;
      },
    });
    graph.sync(store.document);
    expect(graph.placements.get("b")?.position.x).toBe(0);
    store.execute(removeInstance("a"));
    graph.sync(store.document);
    expect(graph.placements.get("b")).toBe(survivor);
    expect(firstMesh(survivor!)).toBe(b);
    expect(geometry).not.toHaveBeenCalled();
    expect(tex).not.toHaveBeenCalled();
    expect(
      graph.pick(new Raycaster(new Vector3(3, 2, 10), new Vector3(0, 0, -1)))
        ?.instanceId,
    ).toBe("b");
    store.execute(removeInstance("b"));
    graph.sync(store.document);
    expect(geometry).toHaveBeenCalledTimes(1);
    expect(tex).toHaveBeenCalledTimes(1);
    expect(imageClose).toHaveBeenCalledTimes(1);
    expect(models.states).toEqual([]);
    expect(await repository.get("glb")).toBeDefined();
    graph.dispose();
    models.dispose();
    expect(tex).toHaveBeenCalledTimes(1);
  });
  it("preserves leases across two graphs and reloads original bytes after removal and undo", async () => {
    const { store, models, graph } = await resourceFixture();
    await ready(models, graph, store);
    const other = new SceneGraph(store.document, models),
      a = firstMesh(graph.root),
      b = firstMesh(other.root),
      dispose = vi.spyOn(a.geometry, "dispose");
    expect(a.geometry).toBe(b.geometry);
    graph.dispose();
    expect(dispose).not.toHaveBeenCalled();
    other.sync(createProject());
    expect(dispose).toHaveBeenCalledTimes(1);
    other.sync(store.document);
    await ready(models, other, store);
    expect(firstMesh(other.root).geometry).not.toBe(a.geometry);
    expect(other.bounds().min.toArray()).toEqual([-1.5, 1.5, 3]);
    other.dispose();
    models.dispose();
  });
  it("discards a late load after last removal even when the same resource is placed again", async () => {
    const pending: Array<(model: DecodedGlb) => void> = [];
    const decode = vi.fn(
      () => new Promise<DecodedGlb>((resolve) => pending.push(resolve)),
    );
    const { store, models, graph } = await resourceFixture(decode);
    await vi.waitFor(() => expect(pending).toHaveLength(1));
    graph.sync(createProject());
    graph.sync(store.document);
    await vi.waitFor(() => expect(pending).toHaveLength(2));
    const stale = await decodeGlb(glbFixture()),
      dispose = vi.spyOn(stale, "dispose");
    pending[0](stale);
    await vi.waitFor(() => expect(dispose).toHaveBeenCalledTimes(1));
    expect(models.states[0].status).toBe("loading");
    pending[1](await decodeGlb(glbFixture()));
    await ready(models, graph, store);
    expect(graph.diagnostics).toEqual([]);
    graph.dispose();
    models.dispose();
  });
});

describe("framing retains authored model space", () => {
  it.each([0.5, 2])(
    "frames transformed GLB copies at aspect %s without changing scales, pivots or source geometry",
    async (aspect) => {
      const { store, models, graph } = await resourceFixture();
      store.execute({
        label: "Transforms",
        apply(doc) {
          doc.instances[0].transform = {
            ...identityTransform(),
            position: [10, 4, -3],
            scale: [2, 3, 4],
            rotation: new Quaternion()
              .setFromAxisAngle(new Vector3(0, 1, 0), 0.4)
              .toArray(),
          };
          return doc;
        },
      });
      await ready(models, graph, store);
      const before = store.document;
      const placements = [...graph.placements.values()].map((object) =>
        object.matrix.toArray(),
      );
      const positions = firstMesh(graph.root)
        .geometry.getAttribute("position")
        .array.slice();
      const camera = new PerspectiveCamera(45, aspect, 0.01, 1000);
      camera.position.set(7, 5, 8);
      let target = new Vector3();
      for (let i = 0; i < 5; i++)
        target = frameBounds(
          camera,
          target,
          graph.bounds(i % 2 ? "a" : undefined),
        )!;
      expect(store.document).toEqual(before);
      expect(
        [...graph.placements.values()].map((object) => object.matrix.toArray()),
      ).toEqual(placements);
      expect(
        firstMesh(graph.root).geometry.getAttribute("position").array,
      ).toEqual(positions);
      const bounds = graph.bounds();
      for (const x of [bounds.min.x, bounds.max.x])
        for (const y of [bounds.min.y, bounds.max.y])
          for (const z of [bounds.min.z, bounds.max.z]) {
            const projected = new Vector3(x, y, z).project(camera);
            expect(Math.abs(projected.x)).toBeLessThan(1);
            expect(Math.abs(projected.y)).toBeLessThan(1);
          }
      graph.dispose();
      models.dispose();
    },
  );
});
