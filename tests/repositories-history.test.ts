import { describe, expect, it } from "vitest";
import {
  createEditorSession,
  createProject,
  createRuntimeInstance,
  DocumentStore,
  MemoryAssetRepository,
  MemoryResourceRepository,
} from "@k511/core";
import { fixture, mesh } from "./fixtures";

describe("session repository ports", () => {
  it("preserves bytes and metadata across ownership boundaries", async () => {
    const repo = new MemoryResourceRepository();
    const bytes = new Uint8Array([1, 2, 3]);
    const record = {
      id: "model",
      name: "Model",
      mimeType: "model/gltf-binary",
      byteLength: 3,
    };
    await repo.put(record, bytes);
    bytes[0] = 99;
    record.name = "Changed";
    const first = (await repo.get("model"))!;
    expect(first.bytes[0]).toBe(1);
    expect(first.record.name).toBe("Model");
    first.bytes[1] = 99;
    expect((await repo.get("model"))!.bytes[1]).toBe(2);
    await expect(repo.put(record, new Uint8Array(1))).rejects.toThrow(/length/);
    expect((await repo.get("model"))!.bytes).toEqual(new Uint8Array([1, 2, 3]));
  });
  it("publishes revisions atomically and rejects competing writers and missing resources", async () => {
    const resources = new MemoryResourceRepository();
    const repo = new MemoryAssetRepository(resources);
    const original = mesh();
    await repo.save(original, null);
    original.name = "Mutated outside";
    expect((await repo.get("mesh"))!.name).toBe("Cube");
    const next = { ...mesh(), revision: 2 };
    const results = await Promise.allSettled([
      repo.save(next, 1),
      repo.save({ ...next, name: "Other" }, 1),
    ]);
    expect(results.map((r) => r.status)).toEqual(["fulfilled", "rejected"]);
    await expect(
      repo.save(
        {
          ...mesh(),
          revision: 3,
          source: { type: "resource", resourceId: "missing" },
        },
        2,
      ),
    ).rejects.toThrow(/resource/);
    expect((await repo.get("mesh"))!.revision).toBe(2);
    const read = (await repo.get("mesh"))!;
    read.name = "External";
    expect((await repo.get("mesh"))!.name).toBe("Cube");
  });
});
describe("document commands and state separation", () => {
  it("groups previews into one undo entry and redoes the final value", () => {
    const store = new DocumentStore(fixture());
    store.beginGesture("Move");
    for (const x of [1, 2, 3])
      store.previewGesture((p) => {
        p.instances[0].transform.position[0] += x;
        return p;
      });
    expect(store.document.instances[0].transform.position[0]).toBe(3);
    expect(store.authoredDocument.instances[0].transform.position[0]).toBe(0);
    expect(store.canUndo).toBe(false);
    store.commitGesture();
    expect(store.canUndo).toBe(true);
    store.undo();
    expect(store.document.instances[0].transform.position[0]).toBe(0);
    expect(store.canUndo).toBe(false);
    store.redo();
    expect(store.document.instances[0].transform.position[0]).toBe(3);
  });
  it("cancels a gesture and rejects invalid changes without corrupting history", () => {
    const store = new DocumentStore(fixture());
    const before = store.document;
    store.beginGesture("Move");
    store.previewGesture((p) => {
      p.instances[0].transform.position[0] = 10;
      return p;
    });
    expect(() =>
      store.previewGesture((p) => {
        p.instances[0].assetId = "missing";
        return p;
      }),
    ).toThrow();
    expect(store.document.instances[0].transform.position[0]).toBe(10);
    expect(() => store.execute({ label: "Blocked", apply: (p) => p })).toThrow(
      /gesture/,
    );
    store.cancelGesture();
    expect(store.document).toEqual(before);
    expect(store.canUndo).toBe(false);
    expect(() =>
      store.execute({
        label: "Invalid",
        apply: (p) => {
          p.assets = [];
          return p;
        },
      }),
    ).toThrow();
    expect(store.document).toEqual(before);
  });
  it("isolates editor/runtime state and read snapshots from authored history", () => {
    const store = new DocumentStore(createProject());
    const editor = createEditorSession();
    const a = createRuntimeInstance();
    const b = createRuntimeInstance();
    editor.activeAssetId = "other";
    a.playing = true;
    a.time = 4;
    a.poses.set("x", {
      position: [1, 0, 0],
      rotation: [0, 0, 0, 1],
      scale: [1, 1, 1],
    });
    store.document.name = "Leaked";
    expect(b.time).toBe(0);
    expect(b.poses.size).toBe(0);
    expect(store.canUndo).toBe(false);
    expect(store.document).toEqual(createProject());
    store.execute({ label: "Rename", apply: (p) => ({ ...p, name: "New" }) });
    store.undo();
    store.execute({ label: "Noop", apply: (p) => p });
    expect(store.canRedo).toBe(true);
    store.execute({
      label: "Branch",
      apply: (p) => ({ ...p, name: "Different" }),
    });
    expect(store.canRedo).toBe(false);
  });
});
