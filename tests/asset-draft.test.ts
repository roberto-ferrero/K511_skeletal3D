import { describe, expect, it } from "vitest";
import {
  assemblyAsset,
  assemblyPlacement,
  assetDraftChanged,
  createProject,
  DocumentStore,
  openAssetDraft,
  prepareAssetPublication,
  setInstanceMaterialColor,
} from "@k511/core";
import { SceneGraph } from "@k511/three";
import { Mesh, MeshStandardMaterial } from "three";
import { mesh, node } from "./fixtures";

function project() {
  const inner = {
    ...assemblyAsset("inner", "Inner"),
    nodes: [node("a"), node("b")],
  };
  const outer = {
    ...assemblyAsset("outer", "Outer"),
    nodes: [node("left", "inner"), node("right", "inner")],
  };
  return {
    ...createProject(),
    assets: [mesh(), inner, outer],
    instances: [
      {
        ...assemblyPlacement("outer", "one", "One"),
        transform: {
          ...assemblyPlacement("outer", "one", "One").transform,
          position: [4, 0, 0] as [number, number, number],
        },
      },
      assemblyPlacement("outer", "two", "Two"),
      assemblyPlacement("mesh", "direct", "Direct"),
    ],
  };
}
describe("asset draft publication", () => {
  it("opens independent serializable buffers and ignores empty optional override normalization", () => {
    const input = project(),
      draft = openAssetDraft(input, "inner");
    if (draft.candidate.kind !== "assembly") throw new Error();
    draft.candidate.nodes[0].overrides = [];
    expect(assetDraftChanged(draft.base, draft.candidate)).toBe(false);
    draft.candidate.nodes[0].name = "Changed";
    expect(input.assets[1]).toEqual(draft.base);
    expect(assetDraftChanged(draft.base, draft.candidate)).toBe(true);
    expect(JSON.parse(JSON.stringify(draft))).toEqual(draft);
  });
  it("publishes one revision atomically, registers transitive dependents once and preserves placements/overrides", () => {
    const store = new DocumentStore(project());
    store.execute(setInstanceMaterialColor("direct", "#ff0000"));
    const before = store.document,
      draft = openAssetDraft(before, "mesh");
    if (draft.candidate.kind !== "mesh") throw new Error();
    draft.candidate.material.color = "#00ff00";
    const command = prepareAssetPublication(before, draft);
    expect(command.publication).toEqual({
      assetId: "mesh",
      fromRevision: 1,
      toRevision: 2,
      dependentAssetIds: ["inner", "outer"],
      instanceIds: ["one", "two", "direct"],
    });
    const graph = new SceneGraph(before);
    store.execute(command);
    graph.sync(store.document);
    expect(store.document.instances).toEqual(before.instances);
    expect(store.document.assets[1]).toEqual(before.assets[1]);
    expect(store.document.assets[0].revision).toBe(2);
    const colors: string[] = [];
    graph.root.traverse((object) => {
      if (object instanceof Mesh)
        colors.push(
          (object.material as MeshStandardMaterial).color.getHexString(),
        );
    });
    expect(colors.filter((color) => color === "00ff00")).toHaveLength(8);
    expect(colors.filter((color) => color === "ff0000")).toHaveLength(1);
    const saved = store.document;
    expect(store.lastChange?.publication).toEqual(command.publication);
    const event = store.lastChange!;
    event.publication!.instanceIds.length = 0;
    expect(store.lastChange!.publication!.instanceIds).toHaveLength(3);
    store.undo();
    expect(store.document).toEqual(before);
    expect(store.lastChange?.direction).toBe("undo");
    store.redo();
    expect(store.document).toEqual(saved);
    expect(store.lastChange?.direction).toBe("redo");
    graph.dispose();
  });
  it("keeps draft data out of the live project and rejects no-op revisions", () => {
    const store = new DocumentStore(project()),
      draft = openAssetDraft(store.document, "inner");
    expect(() => prepareAssetPublication(store.document, draft)).toThrow(
      "No draft changes",
    );
    expect(store.canUndo).toBe(false);
    expect(store.lastChange).toBeNull();
  });
  it("rejects stale assets including same-revision content changes and missing assets", () => {
    const input = project(),
      draft = openAssetDraft(input, "mesh");
    draft.candidate.name = "Renamed";
    input.assets[0].name = "Host change";
    expect(() => prepareAssetPublication(input, draft)).toThrow(
      "published asset changed",
    );
    const empty = createProject();
    expect(() => prepareAssetPublication(empty, draft)).toThrow(
      "published asset changed",
    );
  });
  it("merges unrelated host edits using the latest project and guards a race after preparation", () => {
    const store = new DocumentStore(project()),
      draft = openAssetDraft(store.document, "mesh");
    draft.candidate.name = "Cube edited";
    store.execute({
      label: "Host",
      apply(doc) {
        doc.name = "New project name";
        return doc;
      },
    });
    const command = prepareAssetPublication(store.document, draft);
    store.execute({
      label: "Late edit",
      apply(doc) {
        doc.name = "Later";
        return doc;
      },
    });
    expect(() => store.execute(command)).toThrow("project changed");
    expect(store.document.name).toBe("Later");
    store.execute(prepareAssetPublication(store.document, draft));
    expect(store.document.name).toBe("Later");
  });
  it("rejects identity, kind and revision changes", () => {
    const input = project();
    for (const change of [
      { id: "other" },
      { revision: 8 },
      assemblyAsset("mesh", "Wrong kind"),
    ]) {
      const draft = openAssetDraft(input, "mesh");
      draft.candidate =
        "kind" in change ? change : { ...draft.candidate, ...change };
      expect(() => prepareAssetPublication(input, draft)).toThrow(
        "identity, kind and revision",
      );
    }
  });
  it("rejects indirect asset cycles and leaves history and draft intact", () => {
    const store = new DocumentStore(project()),
      draft = openAssetDraft(store.document, "inner");
    if (draft.candidate.kind !== "assembly") throw new Error();
    draft.candidate.nodes.push(node("cycle", "outer"));
    const before = store.document;
    expect(() => prepareAssetPublication(before, draft)).toThrow();
    expect(store.document).toEqual(before);
    expect(draft.candidate.nodes).toHaveLength(3);
    expect(store.canUndo).toBe(false);
  });
  it("retains dangling override data by rejecting incompatible publication before any update", () => {
    const input = project();
    input.instances[0].overrides = [
      {
        target: { kind: "node", occurrenceIds: ["left"], id: "a" },
        propertyPath: ["visible"],
        value: false,
      },
    ];
    const store = new DocumentStore(input),
      draft = openAssetDraft(store.document, "inner");
    if (draft.candidate.kind !== "assembly") throw new Error();
    draft.candidate.nodes = draft.candidate.nodes.filter(
      (node) => node.id !== "a",
    );
    const before = store.document;
    expect(() => prepareAssetPublication(before, draft)).toThrow();
    expect(store.document).toEqual(before);
    expect(store.lastChange).toBeNull();
  });
  it("freezes a prepared candidate against caller mutations", () => {
    const store = new DocumentStore(project()),
      draft = openAssetDraft(store.document, "inner");
    draft.candidate.name = "Saved";
    const command = prepareAssetPublication(store.document, draft);
    draft.candidate.name = "Later";
    store.execute(command);
    expect(store.document.assets[1].name).toBe("Saved");
  });
});
