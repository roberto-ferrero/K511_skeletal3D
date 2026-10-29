import { describe, it, expect } from "vitest";
import {
  Mesh,
  MeshStandardMaterial,
  Vector3,
  Raycaster,
  Quaternion,
} from "three";
import {
  assemblyAsset,
  assemblyPlacement,
  createProject,
  DocumentStore,
  createLibraryFolder,
  moveLibraryItem,
  renameLibraryItem,
  serializeProject,
  deserializeProject,
} from "@k511/core";
import {
  ContextLayer,
  SceneGraph,
  contextAllowsGizmo,
  editingPlane,
} from "@k511/three";
import { mesh, node } from "./fixtures";
function project() {
  const inner = { ...assemblyAsset("inner", "Inner"), nodes: [node("part")] };
  const outer = {
    ...assemblyAsset("outer", "Outer"),
    nodes: [node("left", "inner"), node("right", "inner")],
  };
  outer.nodes[0].transform.position = [2, 1, 0];
  outer.nodes[1].transform.position = [-2, 1, 0];
  const one = assemblyPlacement("outer", "one", "One");
  one.transform.position = [5, 0, 2];
  one.transform.rotation = new Quaternion()
    .setFromAxisAngle(new Vector3(0, 1, 0), Math.PI / 2)
    .toArray();
  return {
    ...createProject(),
    assets: [mesh(), inner, outer],
    instances: [one, assemblyPlacement("outer", "two", "Two")],
  };
}
describe("library organization", () => {
  it("serializes folders, renames and moves assets without changing IDs, placement or overrides; undo restores organization", () => {
    const store = new DocumentStore(project()),
      before = store.document;
    store.execute(createLibraryFolder("characters", "Characters"));
    store.execute(createLibraryFolder("parts", "Parts", "characters"));
    store.execute(moveLibraryItem({ kind: "asset", id: "mesh" }, "parts"));
    store.execute(
      renameLibraryItem(
        store.document,
        { kind: "folder", id: "parts" },
        "Pieces",
      ),
    );
    expect(store.document.instances).toEqual(before.instances);
    expect(store.document.assets).toEqual(before.assets);
    expect(deserializeProject(serializeProject(store.document))).toEqual(
      store.document,
    );
    store.undo();
    expect(store.document.library!.folders[1].name).toBe("Parts");
    store.redo();
    expect(store.document.library!.folders[1].name).toBe("Pieces");
    store.execute(
      renameLibraryItem(store.document, { kind: "asset", id: "mesh" }, "Block"),
    );
    expect(store.document.assets[0]).toMatchObject({
      id: "mesh",
      name: "Block",
      revision: 2,
    });
    expect(store.document.instances).toEqual(before.instances);
  });
  it("rejects cycles, duplicate siblings, missing assets/folders and unsafe moves atomically", () => {
    const store = new DocumentStore(project());
    store.execute(createLibraryFolder("a", "A"));
    store.execute(createLibraryFolder("b", "B", "a"));
    const before = store.document;
    for (const command of [
      moveLibraryItem({ kind: "folder", id: "a" }, "b"),
      moveLibraryItem({ kind: "folder", id: "a" }, "a"),
      moveLibraryItem({ kind: "asset", id: "missing" }, "a"),
      moveLibraryItem({ kind: "asset", id: "mesh" }, "missing"),
      createLibraryFolder("c", "A"),
      createLibraryFolder("c", ""),
      createLibraryFolder("a", "Duplicate ID"),
    ])
      expect(() => store.execute(command)).toThrow();
    expect(store.document).toEqual(before);
  });
});
describe("context render layer", () => {
  it("keeps the nested occurrence world matrix, ghosts only the surroundings and never mutates authored materials", () => {
    const input = project(),
      before = JSON.stringify(input);
    const target = {
      instanceId: "one",
      address: { kind: "root" as const, occurrenceIds: ["left"] },
    };
    const live = new SceneGraph(input),
      context = new ContextLayer({ document: input, target });
    expect(context.matrix.elements).toEqual(
      live.lookup(target)!.matrixWorld.elements,
    );
    expect(context.graph.lookup(target)!.children[0].visible).toBe(false);
    expect(
      context.graph.lookup({
        instanceId: "one",
        address: { kind: "root", occurrenceIds: ["right"] },
      })!.children[0].visible,
    ).toBe(true);
    context.graph.root.traverse((object) => {
      if (object instanceof Mesh)
        expect((object.material as MeshStandardMaterial).opacity).toBeCloseTo(
          0.18,
        );
    });
    live.root.traverse((object) => {
      if (object instanceof Mesh)
        expect((object.material as MeshStandardMaterial).opacity).toBe(1);
    });
    expect(JSON.stringify(input)).toBe(before);
    const inner = input.assets.find((a) => a.id === "inner")!;
    if (inner.kind !== "assembly") throw new Error();
    const active = new SceneGraph({
      ...input,
      instances: inner.nodes.map((n) => ({ ...n, overrides: [] })),
    });
    active.root.matrixAutoUpdate = false;
    active.root.matrix.copy(context.matrix);
    active.root.updateMatrixWorld(true);
    expect(
      active.placements.get("part")!.getWorldPosition(new Vector3()).toArray(),
    ).toEqual(new Vector3().setFromMatrixPosition(context.matrix).toArray());
    const ghostCenter = context.graph.placements
      .get("two")!
      .getWorldPosition(new Vector3());
    const ray = new Raycaster(
      ghostCenter.clone().add(new Vector3(0, 10, 0)),
      new Vector3(0, -1, 0),
    );
    expect(active.pick(ray)).toBeNull();
    expect(contextAllowsGizmo(context.matrix)).toBe(true);
    context.matrix.scale(new Vector3(2, 1, 1));
    expect(contextAllowsGizmo(context.matrix)).toBe(false);
    active.dispose();
    context.dispose();
    live.dispose();
  });
  it("places the drop plane in active local space and rejects vanished contexts", () => {
    const input = project(),
      context = new ContextLayer({
        document: input,
        target: {
          instanceId: "one",
          address: { kind: "root", occurrenceIds: ["left"] },
        },
      });
    const point = new Vector3(3, 0, 4).applyMatrix4(context.matrix);
    expect(editingPlane(context.matrix).distanceToPoint(point)).toBeCloseTo(0);
    expect(
      point.clone().applyMatrix4(context.matrix.clone().invert()).toArray(),
    ).toEqual([3, 0, 4]);
    context.dispose();
    expect(
      () =>
        new ContextLayer({
          document: input,
          target: {
            instanceId: "one",
            address: { kind: "root", occurrenceIds: ["gone"] },
          },
        }),
    ).toThrow("no longer exists");
  });
});
