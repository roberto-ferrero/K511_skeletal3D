import { describe, expect, it, vi } from "vitest";
import {
  Mesh,
  MeshStandardMaterial,
  Object3D,
  Quaternion,
  Raycaster,
  Vector3,
} from "three";
import {
  addAsset,
  createProject,
  DocumentStore,
  identityTransform,
  InstanceTransformGesture,
  MemoryResourceRepository,
  placeAsset,
  primitiveAsset,
  removeInstance,
  setInstanceMaterialColor,
  type ProjectDocument,
} from "@k511/core";
import {
  decodeGlb,
  GlbImportError,
  ResourceModels,
  SceneGraph,
  supportsGizmo,
  type DecodedGlb,
} from "@k511/three";
import {
  AssetImport,
  type ImportSource,
} from "../packages/editor3d-lab/src/assetImport";
import { glbFixture } from "./glbFixture";

const source = (
  bytes = glbFixture(),
  name = "Acceptance.glb",
): ImportSource => ({
  name,
  size: bytes.length,
  arrayBuffer: async () => bytes.slice().buffer,
});
function deferred<T>() {
  let resolve!: (value: T) => void;
  const promise = new Promise<T>((done) => {
    resolve = done;
  });
  return { promise, resolve };
}
function meshes(root: Object3D) {
  const result: Mesh[] = [];
  root.traverse((object) => {
    if (object instanceof Mesh) result.push(object);
  });
  return result;
}
const material = (mesh: Mesh) => mesh.material as MeshStandardMaterial;
function expectPosition(object: Object3D, expected: number[]) {
  const actual = object.getWorldPosition(new Vector3()).toArray();
  actual.forEach((value, index) => expect(value).toBeCloseTo(expected[index]));
}
async function populated() {
  const store = new DocumentStore(createProject("acceptance-project"));
  const resources = new MemoryResourceRepository();
  const importer = new AssetImport(store, resources);
  await importer.start(source());
  expect(importer.state.status).toBe("ready");
  const assetId = store.document.assets[0].id;
  const originalId = store.document.instances[0].id;
  store.execute(placeAsset(assetId, "copy", "Copy"));
  store.execute(setInstanceMaterialColor("copy", "#80aaff"));
  const before = store.document;
  store.execute({
    label: "Pending rename",
    apply(doc) {
      doc.name = "Redo must survive";
      return doc;
    },
  });
  const future = store.document;
  store.undo();
  const records = await resources.list();
  const bytes = await Promise.all(
    records.map(async (record) => (await resources.get(record.id))!.bytes),
  );
  return {
    store,
    resources,
    assetId,
    originalId,
    before,
    future,
    records,
    bytes,
  };
}
async function expectIntact(fixture: Awaited<ReturnType<typeof populated>>) {
  const { store, resources, before, future, records, bytes } = fixture;
  expect(store.document).toEqual(before);
  expect(await resources.list()).toEqual(records);
  for (let index = 0; index < records.length; index++)
    expect((await resources.get(records[index].id))?.bytes).toEqual(
      bytes[index],
    );
  expect(store.canUndo).toBe(true);
  expect(store.canRedo).toBe(true);
  store.redo();
  expect(store.document).toEqual(future);
  store.undo();
  expect(store.document).toEqual(before);
}

describe("phase 2.4.1: import, edit and remove linked GLB copies", () => {
  it("keeps the surviving copy rendered, pickable and editable through removal and undo", async () => {
    const { store, resources, originalId } = await populated();
    const models = new ResourceModels(resources);
    const graph = new SceneGraph(store.document, models);
    const offStore = store.subscribe(() => graph.sync(store.document));
    const offModels = models.subscribe(() => graph.sync(store.document));
    try {
      await vi.waitFor(() => expect(models.states[0]?.status).toBe("ready"));
      const original = graph.placements.get(originalId)!;
      const originalParts = meshes(original),
        copyParts = meshes(graph.placements.get("copy")!);
      expect(originalParts).toHaveLength(2);
      expect(copyParts).toHaveLength(2);
      for (let index = 0; index < 2; index++) {
        expect(copyParts[index].geometry).toBe(originalParts[index].geometry);
        expect(copyParts[index].material).not.toBe(
          originalParts[index].material,
        );
        expect(material(copyParts[index]).color.getHexString()).toBe("80aaff");
        expect(material(originalParts[index]).color.getHexString()).not.toBe(
          "80aaff",
        );
      }
      const color = material(originalParts[0]).color.clone();
      const geometryDispose = vi.spyOn(originalParts[0].geometry, "dispose");
      store.execute(removeInstance("copy"));
      expect(graph.placements.get(originalId)).toBe(original);
      expect(meshes(original)).toEqual(originalParts);
      expect(geometryDispose).not.toHaveBeenCalled();
      expect(material(originalParts[0]).color.equals(color)).toBe(true);
      expect(
        graph.pick(new Raycaster(new Vector3(3, 2, 10), new Vector3(0, 0, -1)))
          ?.instanceId,
      ).toBe(originalId);
      store.undo();
      expect(
        material(meshes(graph.placements.get("copy")!)[0]).color.getHexString(),
      ).toBe("80aaff");
      store.redo();
      const gesture = new InstanceTransformGesture(store);
      gesture.begin(originalId);
      gesture.preview({ ...identityTransform(), position: [4, 0, 0] });
      gesture.commit();
      expectPosition(originalParts[0], [7, 2, 3]);
      expect(
        graph.pick(new Raycaster(new Vector3(7, 2, 10), new Vector3(0, 0, -1)))
          ?.instanceId,
      ).toBe(originalId);
      store.undo();
      expectPosition(originalParts[0], [3, 2, 3]);
      expect(await resources.list()).toHaveLength(1);
    } finally {
      offStore();
      offModels();
      graph.dispose();
      models.dispose();
    }
  });
});

describe("phase 2.4.2: protect an existing project and its history", () => {
  it.each([
    "read",
    "invalid GLB",
    "texture decode",
    "persistence",
    "resource collision",
  ] as const)(
    "leaves populated resources, overrides and the redo branch intact after %s failure",
    async (failure) => {
      const fixture = await populated();
      let decode = decodeGlb;
      let input = source();
      if (failure === "read")
        input = {
          ...input,
          arrayBuffer: async () => {
            throw new Error("Read failed");
          },
        };
      if (failure === "invalid GLB") input = source(new Uint8Array([1, 2, 3]));
      if (failure === "texture decode")
        decode = async () => {
          throw new GlbImportError("textureFailure");
        };
      if (failure === "persistence") {
        const put = fixture.resources.put.bind(fixture.resources);
        vi.spyOn(fixture.resources, "put").mockImplementation(
          async (record, bytes) => {
            await put(record, bytes);
            throw new Error("Persistence failed after staging");
          },
        );
      }
      // Reuse the UUID produced by the successful original import.
      const id =
        failure === "resource collision"
          ? () =>
              fixture.records[0].id.replace(/^resource-/, "") as ReturnType<
                typeof crypto.randomUUID
              >
          : undefined;
      const importer = new AssetImport(
        fixture.store,
        fixture.resources,
        decode,
        id,
      );
      await importer.start(input);
      expect(importer.state.status).toBe("error");
      await expectIntact(fixture);
    },
  );
  it.each(["read", "decode", "persistence"] as const)(
    "ignores completion cancelled during %s without touching the populated project",
    async (stage) => {
      const fixture = await populated();
      const gate = deferred<void>(),
        entered = deferred<void>();
      let lateModel: DecodedGlb | undefined;
      let decode = decodeGlb;
      let input = source();
      if (stage === "read")
        input = {
          ...input,
          arrayBuffer: async () => {
            entered.resolve();
            await gate.promise;
            return glbFixture().slice().buffer;
          },
        };
      if (stage === "decode")
        decode = async (bytes) => {
          lateModel = await decodeGlb(bytes);
          vi.spyOn(lateModel, "dispose");
          entered.resolve();
          await gate.promise;
          return lateModel;
        };
      if (stage === "persistence") {
        const put = fixture.resources.put.bind(fixture.resources);
        vi.spyOn(fixture.resources, "put").mockImplementation(
          async (record, bytes) => {
            await put(record, bytes);
            entered.resolve();
            await gate.promise;
          },
        );
      }
      const importer = new AssetImport(
        fixture.store,
        fixture.resources,
        decode,
      );
      const pending = importer.start(input);
      await entered.promise;
      importer.cancel();
      expect(importer.state.status).toBe("cancelled");
      gate.resolve();
      await pending;
      if (lateModel) expect(lateModel.dispose).toHaveBeenCalledOnce();
      await expectIntact(fixture);
    },
  );
  it("does not let a superseded read failure replace a later successful import", async () => {
    const fixture = await populated();
    const gate = deferred<void>();
    const importer = new AssetImport(fixture.store, fixture.resources);
    const old = importer.start({
      ...source(),
      arrayBuffer: async () => {
        await gate.promise;
        throw new Error("Late read failure");
      },
    });
    await importer.start(source(glbFixture(), "Newest.glb"));
    const after = fixture.store.document;
    expect(importer.state.status).toBe("ready");
    gate.resolve();
    await old;
    expect(importer.state).toMatchObject({
      status: "ready",
      name: "Newest.glb",
    });
    expect(fixture.store.document).toEqual(after);
    expect(await fixture.resources.list()).toHaveLength(2);
    fixture.store.undo();
    expect(fixture.store.document).toEqual(fixture.before);
  });
});

describe("phase 2.4.2: parent changes respect local authored transforms", () => {
  it("reparents a GLB and scene descendant, supports undo/redo, and rejects a cycle atomically", async () => {
    const fixture = await populated();
    const { store, resources, originalId } = fixture;
    store.execute(removeInstance("copy"));
    const quarterTurn = (angle: number) =>
      new Quaternion().setFromAxisAngle(new Vector3(0, 0, 1), angle).toArray();
    store.execute(
      addAsset(
        primitiveAsset("parent-asset", "Parent", "box", { color: "#ffffff" }),
        "parent-a",
      ),
    );
    store.execute(placeAsset("parent-asset", "parent-b", "Parent B"));
    store.execute(placeAsset("parent-asset", "descendant", "Descendant"));
    store.execute({
      label: "Configure fixture parents",
      apply(doc) {
        const a = doc.instances.find((i) => i.id === "parent-a")!;
        const b = doc.instances.find((i) => i.id === "parent-b")!;
        a.transform = {
          position: [10, 0, 0],
          rotation: quarterTurn(Math.PI / 2),
          scale: [2, 2, 2],
        };
        b.transform = {
          position: [-3, 5, 0],
          rotation: quarterTurn(-Math.PI / 2),
          scale: [3, 3, 3],
        };
        const child = doc.instances.find((i) => i.id === originalId)!;
        child.parentId = a.id;
        child.transform.position = [2, 1, 0];
        const descendant = doc.instances.find((i) => i.id === "descendant")!;
        descendant.parentId = child.id;
        descendant.transform.position = [0, 2, 0];
        return doc;
      },
    });
    const models = new ResourceModels(resources),
      graph = new SceneGraph(store.document, models);
    const offStore = store.subscribe(() => graph.sync(store.document));
    const offModels = models.subscribe(() => graph.sync(store.document));
    const reparent = (parentId: string | null) =>
      store.execute({
        label: "Host reparent",
        apply(doc: ProjectDocument) {
          doc.instances.find((i) => i.id === originalId)!.parentId = parentId;
          return doc;
        },
      });
    try {
      await vi.waitFor(() => expect(models.states[0]?.status).toBe("ready"));
      const child = graph.placements.get(originalId)!,
        descendant = graph.placements.get("descendant")!;
      const part =
        meshes(child).find((mesh) => mesh.name === "Part_A") ??
        meshes(child)[0];
      const originalLocal = store.document.instances.find(
        (i) => i.id === originalId,
      )!.transform;
      expectPosition(child, [8, 4, 0]);
      expectPosition(part, [4, 10, 6]);
      expectPosition(descendant, [4, 4, 0]);
      reparent("parent-b");
      expect(graph.placements.get(originalId)).toBe(child);
      expectPosition(child, [0, -1, 0]);
      expectPosition(part, [6, -10, 9]);
      expectPosition(descendant, [6, -1, 0]);
      expect(
        store.document.instances.find((i) => i.id === originalId)!.transform,
      ).toEqual(originalLocal);
      store.undo();
      expectPosition(part, [4, 10, 6]);
      store.redo();
      expectPosition(part, [6, -10, 9]);
      const valid = store.document;
      expect(() => reparent("descendant")).toThrow();
      expect(store.document).toEqual(valid);
      expect(child.parent).toBe(graph.placements.get("parent-b"));
      reparent(null);
      expectPosition(child, [2, 1, 0]);
      expectPosition(part, [5, 3, 3]);
      expectPosition(descendant, [2, 3, 0]);
      reparent("parent-a");
      store.execute({
        label: "Non-uniform parent",
        apply(doc) {
          doc.instances.find((i) => i.id === "parent-a")!.transform.scale = [
            2, 1, 1,
          ];
          return doc;
        },
      });
      expect(supportsGizmo(store.document, originalId)).toBe(false);
      const gesture = new InstanceTransformGesture(store);
      gesture.begin(originalId);
      gesture.preview({ ...originalLocal, position: [4, 1, 0] });
      gesture.commit();
      expectPosition(child, [9, 8, 0]);
      expectPosition(part, [7, 14, 3]);
      store.undo();
      expectPosition(child, [9, 4, 0]);
      store.undo();
      expect(supportsGizmo(store.document, originalId)).toBe(true);
    } finally {
      offStore();
      offModels();
      graph.dispose();
      models.dispose();
    }
  });
});
