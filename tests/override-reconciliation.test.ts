import { describe, expect, it, vi } from "vitest";
import { Mesh, MeshStandardMaterial } from "three";
import { ResourceModels, SceneGraph } from "@k511/three";
import {
  MemoryResourceRepository,
  assemblyAsset,
  assemblyPlacement,
  createProject,
  DocumentStore,
  openAssetDraft,
  prepareAssetPublication,
  AssetPublicationConflictError,
  resolveAssetPublication,
  setInstanceOverride,
  inheritedOverrideValue,
  parseProject,
  serializeProject,
  type StagedAssetPublication,
  type TargetAddress,
  type PropertyOverride,
} from "@k511/core";
import { mesh, node, assembly } from "./fixtures";
import { glbFixture } from "./glbFixture";
const target = (id: string, path: string[] = []): TargetAddress => ({
  kind: "node",
  occurrenceIds: path,
  id,
});
const material = (path: string[]): TargetAddress => ({
  kind: "root",
  occurrenceIds: path,
});
function project() {
  return {
    ...createProject(),
    assets: [
      mesh(),
      { ...assemblyAsset("inner", "Inner"), nodes: [node("a"), node("b")] },
      {
        ...assemblyAsset("outer", "Outer"),
        nodes: [node("left", "inner"), node("right", "inner")],
      },
    ],
    instances: [
      assemblyPlacement("outer", "one", "One"),
      assemblyPlacement("outer", "two", "Two"),
    ],
  };
}
function staged(
  store: DocumentStore,
  edit: (draft: ReturnType<typeof openAssetDraft>) => void,
  id = "inner",
): StagedAssetPublication {
  const draft = openAssetDraft(store.document, id);
  edit(draft);
  try {
    prepareAssetPublication(store.document, draft);
  } catch (error) {
    if (error instanceof AssetPublicationConflictError) return error.stage;
    throw error;
  }
  throw new Error("Expected conflicts");
}
function removeA(draft: ReturnType<typeof openAssetDraft>) {
  if (draft.candidate.kind === "assembly")
    draft.candidate.nodes = draft.candidate.nodes.filter((n) => n.id !== "a");
}
function color(graph: SceneGraph, instanceId: string, path: string[]) {
  const object = graph.lookup({ instanceId, address: material(path) })!;
  const meshes: Mesh[] = [];
  object.children[0].traverse((child) => {
    if (child instanceof Mesh) meshes.push(child);
  });
  return {
    mesh: meshes[0],
    material: meshes[0].material as MeshStandardMaterial,
  };
}
describe("phase 3.3 reconciliation", () => {
  it("preserves explicit equal-default values across revisions and isolates repeated occurrences/instances", () => {
    const store = new DocumentStore(project());
    store.execute(
      setInstanceOverride(
        "one",
        material(["left", "a"]),
        ["material", "color"],
        "#42aaff",
      ),
    );
    store.execute(
      setInstanceOverride(
        "one",
        target("a", ["left"]),
        ["transform", "position"],
        [0, 0, 0],
      ),
    );
    const before = store.document,
      graph = new SceneGraph(before);
    for (const value of [3, 6]) {
      const draft = openAssetDraft(store.document, "inner");
      if (draft.candidate.kind !== "assembly") throw new Error();
      draft.candidate.nodes.reverse();
      draft.candidate.nodes.find((n) => n.id === "a")!.name =
        "Renamed " + value;
      draft.candidate.nodes.find((n) => n.id === "a")!.transform.position = [
        value,
        0,
        0,
      ];
      store.execute(prepareAssetPublication(store.document, draft));
      const meshDraft = openAssetDraft(store.document, "mesh");
      if (meshDraft.candidate.kind !== "mesh") throw new Error();
      meshDraft.candidate.material.color = value === 3 ? "#ff0000" : "#00ff00";
      store.execute(prepareAssetPublication(store.document, meshDraft));
      graph.sync(store.document);
      expect(
        graph.lookup({ instanceId: "one", address: target("a", ["left"]) })!
          .position.x,
      ).toBe(0);
      expect(
        graph.lookup({ instanceId: "one", address: target("a", ["right"]) })!
          .position.x,
      ).toBe(value);
      expect(
        graph.lookup({ instanceId: "two", address: target("a", ["left"]) })!
          .position.x,
      ).toBe(value);
      expect(
        color(graph, "one", ["left", "a"]).material.color.getHexString(),
      ).toBe("42aaff");
    }
    expect(store.document.instances).toEqual(before.instances);
    expect(
      inheritedOverrideValue(
        store.document.assets,
        "outer",
        target("a", ["left"]),
        "position",
      ),
    ).toEqual([6, 0, 0]);
    const saved = store.document;
    store.execute(
      setInstanceOverride(
        "one",
        target("a", ["left"]),
        ["transform", "position"],
        undefined,
      ),
    );
    graph.sync(store.document);
    expect(
      graph.lookup({ instanceId: "one", address: target("a", ["left"]) })!
        .position.x,
    ).toBe(6);
    store.undo();
    expect(store.document).toEqual(saved);
    store.redo();
    expect(store.document.instances[0].overrides).toHaveLength(1);
    expect(parseProject(JSON.parse(serializeProject(store.document)))).toEqual(
      store.document,
    );
    graph.dispose();
  });
  it("applies inner definition, outer occurrence and scene overrides in order without leaking materials to semantic children", () => {
    const input = project(),
      inner = input.assets[1],
      outer = input.assets[2];
    if (inner.kind !== "assembly" || outer.kind !== "assembly")
      throw new Error();
    inner.nodes[0].overrides = [
      {
        target: material([]),
        propertyPath: ["material", "color"],
        value: "#ff0000",
      },
    ];
    inner.nodes[1].parentId = "a";
    outer.nodes[0].overrides = [
      {
        target: material(["a"]),
        propertyPath: ["material", "color"],
        value: "#00ff00",
      },
      {
        target: target("a"),
        propertyPath: ["transform", "position"],
        value: [2, 0, 0],
      },
    ];
    const store = new DocumentStore(input);
    expect(
      inheritedOverrideValue(
        input.assets,
        "outer",
        material(["left", "a"]),
        "color",
      ),
    ).toBe("#00ff00");
    expect(
      inheritedOverrideValue(
        input.assets,
        "outer",
        target("a", ["left"]),
        "position",
      ),
    ).toEqual([2, 0, 0]);
    store.execute(
      setInstanceOverride(
        "one",
        material(["left", "a"]),
        ["material", "color"],
        "#0000ff",
      ),
    );
    store.execute(
      setInstanceOverride(
        "one",
        material(["left", "a"]),
        ["material", "roughness"],
        0.2,
      ),
    );
    store.execute(
      setInstanceOverride(
        "one",
        target("a", ["left"]),
        ["transform", "rotation"],
        [0, 0, 1, 0],
      ),
    );
    store.execute(
      setInstanceOverride("one", target("b", ["right"]), ["visible"], false),
    );
    const graph = new SceneGraph(store.document);
    const own = color(graph, "one", ["left", "a"]),
      peer = color(graph, "two", ["left", "a"]);
    expect(own.material.color.getHexString()).toBe("0000ff");
    expect(own.material.roughness).toBe(0.2);
    expect(peer.material.color.getHexString()).toBe("00ff00");
    expect(
      color(graph, "one", ["right", "a"]).material.color.getHexString(),
    ).toBe("ff0000");
    expect(
      color(graph, "one", ["left", "b"]).material.color.getHexString(),
    ).toBe("42aaff");
    expect(own.mesh.geometry).toBe(peer.mesh.geometry);
    expect(own.material).not.toBe(peer.material);
    expect(
      graph
        .lookup({ instanceId: "one", address: target("a", ["left"]) })!
        .quaternion.toArray(),
    ).toEqual([0, 0, 1, 0]);
    expect(
      graph.lookup({ instanceId: "one", address: target("b", ["right"]) })!
        .visible,
    ).toBe(false);
    expect(graph.diagnostics).toEqual([]);
    graph.dispose();
  });
  it("stages deletion without any mutation, resolves every owner, and publishes one undoable transaction", () => {
    const input = project(),
      outer = input.assets[2];
    if (outer.kind !== "assembly") throw new Error();
    outer.nodes[0].overrides = [
      {
        target: target("a"),
        propertyPath: ["transform", "position"],
        value: [9, 0, 0],
      },
    ];
    const store = new DocumentStore(input);
    store.execute(
      setInstanceOverride(
        "one",
        material(["left", "a"]),
        ["material", "color"],
        "#ffffff",
      ),
    );
    store.execute(
      setInstanceOverride("two", target("a", ["right"]), ["visible"], false),
    );
    const before = store.document,
      change = store.lastChange,
      stage = staged(store, removeA);
    expect(stage.conflicts).toHaveLength(3);
    expect(store.document).toEqual(before);
    expect(store.lastChange).toEqual(change);
    expect(() => resolveAssetPublication(stage, [])).toThrow("every conflict");
    const resolutions = stage.conflicts.map((c) =>
      c.owner.kind === "instance" && c.owner.id === "two"
        ? { conflictId: c.id, action: "discard" as const }
        : {
            conflictId: c.id,
            action: "remap" as const,
            target:
              c.override.target.kind === "root"
                ? material(["left", "b"])
                : target("b"),
          },
    );
    const command = resolveAssetPublication(stage, resolutions);
    expect(command.publication?.reconciledAssetIds).toEqual(["outer"]);
    store.execute(command);
    const after = store.document;
    expect(after.assets[1].revision).toBe(2);
    expect(after.assets[2].revision).toBe(2);
    expect(after.instances[0].overrides[0].value).toBe("#ffffff");
    expect(after.instances[0].overrides[0].target).toEqual(
      material(["left", "b"]),
    );
    expect(after.instances[1].overrides).toEqual([]);
    expect(stage.conflicts[0].override.value).toBe("#ffffff"); // staging retains data after execution too
    store.undo();
    expect(store.document).toEqual(before);
    expect(store.lastChange?.direction).toBe("undo");
    store.redo();
    expect(store.document).toEqual(after);
  });
  it("blocks collisions, invalid remaps, duplicate decisions and stale publication without partial changes", () => {
    const store = new DocumentStore(project());
    for (const id of ["a", "b"])
      store.execute(
        setInstanceOverride("one", target(id, ["left"]), ["visible"], false),
      );
    const before = store.document,
      stage = staged(store, removeA),
      conflict = stage.conflicts[0];
    expect(() =>
      resolveAssetPublication(stage, [
        {
          conflictId: conflict.id,
          action: "remap",
          target: target("b", ["left"]),
        },
      ]),
    ).toThrow("Duplicate");
    expect(() =>
      resolveAssetPublication(stage, [
        {
          conflictId: conflict.id,
          action: "remap",
          target: material(["left", "b"]),
        },
      ]),
    ).toThrow("Incompatible");
    const choice = { conflictId: conflict.id, action: "discard" as const };
    expect(() => resolveAssetPublication(stage, [choice, choice])).toThrow(
      "exactly once",
    );
    expect(() =>
      resolveAssetPublication(stage, [{ ...choice, conflictId: "unknown" }]),
    ).toThrow("exactly once");
    const command = resolveAssetPublication(stage, [choice]);
    store.execute(
      setInstanceOverride("two", target("b", ["right"]), ["visible"], false),
    );
    const current = store.document;
    expect(() => store.execute(command)).toThrow("project changed");
    expect(store.document).toEqual(current);
    expect(stage.before).toEqual(before);
  });
  it("stages incompatible target kinds while retaining placement changes and compatible node overrides", () => {
    const input = project();
    input.assets.push(assemblyAsset("empty", "Empty"));
    const store = new DocumentStore(input);
    store.execute(
      setInstanceOverride(
        "one",
        material(["left", "a"]),
        ["material", "color"],
        "#112233",
      ),
    );
    store.execute(
      setInstanceOverride(
        "one",
        target("a", ["left"]),
        ["transform", "scale"],
        [2, 3, 4],
      ),
    );
    const stage = staged(store, (draft) => {
      if (draft.candidate.kind === "assembly")
        draft.candidate.nodes[0].assetId = "empty";
    });
    expect(stage.conflicts).toHaveLength(1);
    expect(stage.conflicts[0].reason).toContain("incompatible");
    store.execute(
      resolveAssetPublication(stage, [
        { conflictId: stage.conflicts[0].id, action: "discard" },
      ]),
    );
    expect(store.document.instances[0].overrides[0].value).toEqual([2, 3, 4]);
  });
  it("validates known paths and values but retains opaque future properties", () => {
    const store = new DocumentStore(project());
    for (const [propertyPath, value] of [
      [["material", "color"], "red"],
      [["material", "roughness"], 2],
    ] as [string[], PropertyOverride["value"]][])
      expect(() =>
        store.execute(
          setInstanceOverride(
            "one",
            material(["left", "a"]),
            propertyPath,
            value,
          ),
        ),
      ).toThrow();
    for (const [propertyPath, value] of [
      [
        ["transform", "scale"],
        [0, 1, 1],
      ],
      [
        ["transform", "rotation"],
        [0, 0, 0, 2],
      ],
      [["visible"], "yes"],
    ] as [string[], PropertyOverride["value"]][])
      expect(() =>
        store.execute(
          setInstanceOverride(
            "one",
            target("a", ["left"]),
            propertyPath,
            value,
          ),
        ),
      ).toThrow();
    const input = project();
    input.instances[0].overrides.push({
      target: target("a", ["left"]),
      propertyPath: ["future", "custom"],
      value: 7,
    });
    expect(parseProject(input).instances[0].overrides).toHaveLength(1);
    const graph = new SceneGraph(input);
    expect(graph.diagnostics.some((d) => d.feature === "override")).toBe(true);
    graph.dispose();
  });
  it("retains source materials as inherited and protects rig scale ancestry", () => {
    const input = project(),
      primitive = input.assets[0];
    if (primitive.kind !== "mesh") throw new Error();
    primitive.source = { type: "resource", resourceId: "glb" };
    expect(
      inheritedOverrideValue(
        input.assets,
        "outer",
        material(["left", "a"]),
        "color",
      ),
    ).toBeNull();
    const rig = assembly();
    input.assets.push(rig);
    const outer = input.assets[2];
    if (outer.kind !== "assembly") throw new Error();
    outer.nodes[0].assetId = rig.id;
    input.assets[0] = mesh();
    const store = new DocumentStore(input);
    expect(() =>
      store.execute(
        setInstanceOverride(
          "one",
          target("left"),
          ["transform", "scale"],
          [1, 2, 1],
        ),
      ),
    ).toThrow("uniform");
  });
});

it("restores original GLB materials on nested reset while sharing geometry and textures safely", async () => {
  const input = project(),
    bytes = glbFixture(),
    repository = new MemoryResourceRepository();
  const resource = {
    id: "glb",
    name: "Nested.glb",
    mimeType: "model/gltf-binary",
    byteLength: bytes.length,
  };
  await repository.put(resource, bytes);
  input.resources.push(resource);
  input.assets[0] = {
    ...mesh(),
    source: { type: "resource", resourceId: "glb" },
  };
  const store = new DocumentStore(input),
    models = new ResourceModels(repository),
    graph = new SceneGraph(store.document, models);
  await vi.waitFor(() => expect(models.states[0]?.status).toBe("ready"));
  graph.sync(store.document);
  const base = color(graph, "two", ["left", "a"]),
    original = base.material.color.getHexString();
  store.execute(
    setInstanceOverride(
      "one",
      material(["left", "a"]),
      ["material", "color"],
      "#ff0088",
    ),
  );
  store.execute(
    setInstanceOverride(
      "one",
      material(["left", "a"]),
      ["material", "metalness"],
      0.9,
    ),
  );
  graph.sync(store.document);
  const local = color(graph, "one", ["left", "a"]);
  expect(local.material.color.getHexString()).toBe("ff0088");
  expect(local.material.metalness).toBe(0.9);
  expect(local.mesh.geometry).toBe(base.mesh.geometry);
  expect(local.material).not.toBe(base.material);
  expect(local.material.map).toBe(base.material.map);
  expect(color(graph, "two", ["left", "a"]).material.color.getHexString()).toBe(
    original,
  );
  store.execute(
    setInstanceOverride(
      "one",
      material(["left", "a"]),
      ["material", "color"],
      undefined,
    ),
  );
  graph.sync(store.document);
  expect(color(graph, "one", ["left", "a"]).material.color.getHexString()).toBe(
    original,
  );
  expect((await repository.get("glb"))?.bytes).toEqual(bytes);
  graph.dispose();
  models.dispose();
});
