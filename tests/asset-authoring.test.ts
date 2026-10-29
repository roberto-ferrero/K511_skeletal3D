import { describe, expect, it, vi } from "vitest";
import {
  addAsset,
  createProject,
  DocumentStore,
  MemoryResourceRepository,
  primitiveAsset,
  serializeProject,
} from "@k511/core";
import { decodeGlb, GlbImportError } from "@k511/three";
import {
  AssetImport,
  type ImportSource,
} from "../packages/editor3d-lab/src/assetImport";
import { glbFixture } from "./glbFixture";

const source = (bytes = glbFixture()): ImportSource => ({
  name: "offset.glb",
  size: bytes.length,
  arrayBuffer: async () => bytes.slice().buffer,
});
function setup(decode = decodeGlb) {
  const store = new DocumentStore(createProject());
  const repo = new MemoryResourceRepository();
  return { store, repo, importer: new AssetImport(store, repo, decode) };
}
function deferred<T>() {
  let resolve!: (value: T) => void;
  const promise = new Promise<T>((r) => {
    resolve = r;
  });
  return { promise, resolve };
}
describe("primitive and resource commands", () => {
  it.each(["box", "sphere", "cylinder", "plane"] as const)(
    "authors %s with material and an editable identity placement in one undo entry",
    (shape) => {
      const { store } = setup();
      store.execute(
        addAsset(
          primitiveAsset("asset", "Shape", shape, {
            color: "#123456",
            roughness: 0.1,
            metalness: 0.9,
          }),
          "instance",
        ),
      );
      expect(store.document.instances[0].transform.scale).toEqual([1, 1, 1]);
      expect(store.document.assets[0]).toMatchObject({
        source: { shape },
        material: { roughness: 0.1, metalness: 0.9 },
      });
      store.undo();
      expect(store.document.assets).toHaveLength(0);
      expect(store.canUndo).toBe(false);
      store.redo();
      expect(store.document.instances).toHaveLength(1);
    },
  );
  it("rejects invalid material settings and generates unique sibling names", () => {
    expect(() =>
      primitiveAsset("asset", "Shape", "box", { color: "red" }),
    ).toThrow();
    expect(() =>
      primitiveAsset("asset", "Shape", "box", {
        color: "#123456",
        roughness: 2,
      }),
    ).toThrow();
    const { store } = setup();
    for (let i = 0; i < 3; i++)
      store.execute(
        addAsset(
          primitiveAsset("a" + i, "Box", "box", { color: "#123456" }),
          "i" + i,
        ),
      );
    expect(store.document.instances.map((i) => i.name)).toEqual([
      "Box",
      "Box 2",
      "Box 3",
    ]);
  });
});
describe("atomic GLB import", () => {
  it("retains exact bytes, serializes stable IDs, and supports undo/redo without losing resources", async () => {
    const { store, repo, importer } = setup();
    const bytes = glbFixture();
    await importer.start(source(bytes));
    expect(importer.state.status).toBe("ready");
    const doc = store.document,
      resourceId = doc.resources[0].id;
    expect((await repo.get(resourceId))?.bytes).toEqual(bytes);
    expect(doc.assets[0]).toMatchObject({
      source: { type: "resource", resourceId },
    });
    expect(serializeProject(doc)).not.toMatch(/blob:|data:|uuid|matrixWorld/);
    store.undo();
    expect(store.document.assets).toHaveLength(0);
    expect(store.document.resources).toHaveLength(0);
    expect(await repo.get(resourceId)).toBeDefined();
    store.redo();
    expect(store.document).toEqual(doc);
  });
  it("preserves the scene on failed imports and retries the same source", async () => {
    const { store, repo, importer } = setup();
    const before = store.document;
    const read = vi
      .fn()
      .mockResolvedValueOnce(new Uint8Array([1]).buffer)
      .mockResolvedValueOnce(glbFixture().buffer);
    await importer.start({ name: "retry.glb", size: 1, arrayBuffer: read });
    expect(importer.state.status).toBe("error");
    expect(store.document).toEqual(before);
    expect(await repo.list()).toEqual([]);
    await importer.retry();
    expect(importer.state.status).toBe("ready");
    expect(read).toHaveBeenCalledTimes(2);
  });
  it("cancels pending file reads without committing or storing anything", async () => {
    const { store, repo, importer } = setup();
    const read = deferred<ArrayBuffer>();
    const pending = importer.start({
      name: "cancel.glb",
      size: 10,
      arrayBuffer: () => read.promise,
    });
    expect(importer.state.status).toBe("loading");
    importer.cancel();
    read.resolve(glbFixture().slice().buffer);
    await pending;
    expect(importer.state.status).toBe("cancelled");
    expect(store.canUndo).toBe(false);
    expect(await repo.list()).toEqual([]);
  });
  it("disposes late decoded models after cancellation or supersession", async () => {
    const model = await decodeGlb(glbFixture());
    const dispose = vi.spyOn(model, "dispose");
    const delayed = deferred<typeof model>();
    const { importer, repo } = setup(() => delayed.promise);
    const pending = importer.start(source());
    await vi.waitFor(() => expect(importer.state.status).toBe("loading"));
    await Promise.resolve();
    importer.cancel();
    delayed.resolve(model);
    await pending;
    expect(dispose).toHaveBeenCalledTimes(1);
    expect(await repo.list()).toEqual([]);
  });
  it("rolls back staged bytes when cancelled during repository persistence", async () => {
    const { importer, repo, store } = setup();
    const put = repo.put.bind(repo),
      gate = deferred<void>();
    vi.spyOn(repo, "put").mockImplementation(async (record, bytes) => {
      await put(record, bytes);
      await gate.promise;
    });
    const pending = importer.start(source());
    await vi.waitFor(async () => expect(await repo.list()).toHaveLength(1));
    importer.cancel();
    gate.resolve();
    await pending;
    expect(await repo.list()).toEqual([]);
    expect(store.canUndo).toBe(false);
  });
  it("protects active gestures and allows retry after cancellation of the gesture", async () => {
    const { importer, repo, store } = setup();
    store.beginGesture("edit");
    await importer.start(source());
    expect(importer.state.error?.code).toBe("busy");
    expect(await repo.list()).toEqual([]);
    store.cancelGesture();
    await importer.retry();
    expect(importer.state.status).toBe("ready");
  });
  it("reports decoding and file read errors without mutating history", async () => {
    const { importer, store, repo } = setup(async () => {
      throw new GlbImportError("textureFailure");
    });
    await importer.start(source());
    expect(importer.state.error?.code).toBe("textureFailure");
    await importer.start({
      name: "bad.glb",
      size: 10,
      arrayBuffer: async () => {
        throw new Error("disk");
      },
    });
    expect(importer.state.error?.code).toBe("readFailure");
    expect(store.canUndo).toBe(false);
    expect(await repo.list()).toEqual([]);
  });
});
