import { describe, expect, it, vi } from "vitest";
import {
  Box3,
  Mesh,
  PerspectiveCamera,
  Quaternion,
  Raycaster,
  Vector3,
} from "three";
import {
  createProject,
  DocumentStore,
  identityTransform,
  InstanceTransformGesture,
  setInstanceVisibility,
  type AssemblyAsset,
  type ProjectDocument,
} from "@k511/core";
import {
  SceneGraph,
  changeTransformComponent,
  displayedTransform,
  frameBounds,
  supportsGizmo,
} from "@k511/three";
import { mesh, node } from "./fixtures";

function nested(): ProjectDocument {
  const inner: AssemblyAsset = {
    id: "inner",
    name: "Inner",
    version: 1,
    revision: 1,
    kind: "assembly",
    clips: [],
    rules: [],
    nodes: [
      {
        ...node("piece"),
        transform: { ...identityTransform(), position: [1, 0, 0] },
      },
    ],
  };
  const outer: AssemblyAsset = {
    id: "outer",
    name: "Outer",
    version: 1,
    revision: 1,
    kind: "assembly",
    clips: [],
    rules: [],
    nodes: [
      {
        ...node("left", "inner"),
        transform: { ...identityTransform(), position: [2, 0, 0] },
      },
      {
        ...node("right", "inner"),
        transform: { ...identityTransform(), position: [-2, 0, 0] },
      },
    ],
  };
  return {
    ...createProject(),
    assets: [mesh(), inner, outer],
    instances: [
      {
        ...node("parent", "outer"),
        transform: { ...identityTransform(), position: [10, 0, 0] },
        overrides: [],
      },
      {
        ...node("child", "inner"),
        parentId: "parent",
        transform: { ...identityTransform(), position: [3, 0, 0] },
        overrides: [],
      },
    ],
  };
}
const target = (instanceId: string, occurrenceIds: string[]) => ({
  instanceId,
  address: { kind: "root" as const, occurrenceIds },
});
describe("scene graph mapping and lifecycle", () => {
  it("applies instance, occurrence and hierarchy transforms once with stable IDs", () => {
    const document = nested();
    const graph = new SceneGraph(document);
    expect(
      graph
        .lookup(target("parent", ["left", "piece"]))!
        .getWorldPosition(new Vector3())
        .toArray(),
    ).toEqual([13, 0, 0]);
    expect(
      graph
        .lookup(target("parent", ["right", "piece"]))!
        .getWorldPosition(new Vector3())
        .toArray(),
    ).toEqual([9, 0, 0]);
    expect(
      graph
        .lookup(target("child", ["piece"]))!
        .getWorldPosition(new Vector3())
        .toArray(),
    ).toEqual([14, 0, 0]);
    const root = graph.placements.get("parent");
    document.instances[0].transform.position[0] = 20;
    document.instances[0].name = "Renamed";
    graph.sync(document);
    expect(graph.placements.get("parent")).toBe(root);
    expect(
      graph
        .lookup(target("parent", ["left", "piece"]))!
        .getWorldPosition(new Vector3()).x,
    ).toBe(23);
    const outer = document.assets[2] as AssemblyAsset;
    outer.nodes.reverse();
    outer.nodes[0].name = "Another label";
    graph.sync(document);
    expect(
      graph
        .lookup(target("parent", ["left", "piece"]))!
        .getWorldPosition(new Vector3()).x,
    ).toBe(23);
    graph.dispose();
  });
  it("supports rotated/scaled parents without double placement and frames visible bounds", () => {
    const document = nested();
    document.instances[0].transform.rotation = new Quaternion()
      .setFromAxisAngle(new Vector3(0, 0, 1), Math.PI / 2)
      .toArray();
    document.instances[0].transform.scale = [2, 2, 2];
    const graph = new SceneGraph(document);
    const position = graph
      .lookup(target("child", ["piece"]))!
      .getWorldPosition(new Vector3());
    expect(position.x).toBeCloseTo(10);
    expect(position.y).toBeCloseTo(8);
    expect(
      graph.bounds("child").getCenter(new Vector3()).distanceTo(position),
    ).toBeLessThan(1e-8);
    graph.dispose();
  });
  it("picks owning instances and nested targets, excluding hidden ancestors", () => {
    const document = nested();
    const graph = new SceneGraph(document);
    const ray = new Raycaster(new Vector3(13, 0, 5), new Vector3(0, 0, -1));
    expect(graph.pick(ray)).toEqual(target("parent", ["left", "piece"]));
    document.instances[0].visible = false;
    graph.sync(document);
    expect(graph.pick(ray)).toBeNull();
    expect(graph.bounds().isEmpty()).toBe(true);
    document.instances[0].visible = true;
    graph.sync(document);
    expect(graph.pick(ray)?.instanceId).toBe("parent");
    graph.dispose();
  });
  it("updates transforms without reallocating geometry and disposes replaced resources once", () => {
    const document = nested();
    const graph = new SceneGraph(document);
    let first: Mesh | undefined;
    graph.root.traverse((item) => {
      if (!first && item instanceof Mesh) first = item;
    });
    const geometry = vi.spyOn(first!.geometry, "dispose");
    const materials = Array.isArray(first!.material)
      ? first!.material
      : [first!.material];
    const material = vi.spyOn(materials[0], "dispose");
    document.instances[0].transform.position[0] = 12;
    graph.sync(document);
    expect(geometry).not.toHaveBeenCalled();
    (document.assets[0] as ReturnType<typeof mesh>).material.color = "#ffffff";
    graph.sync(document);
    expect(geometry).not.toHaveBeenCalled();
    expect(material).toHaveBeenCalledTimes(1);
    graph.dispose();
    graph.dispose();
    expect(geometry).toHaveBeenCalledTimes(1);
  });
  it("reports unsupported resources instead of pretending that GLB loading exists", () => {
    const document = nested();
    const asset = document.assets[0] as ReturnType<typeof mesh>;
    asset.source = { type: "resource", resourceId: "file" };
    document.resources.push({
      id: "file",
      name: "External",
      mimeType: "model/gltf-binary",
      byteLength: 0,
    });
    const graph = new SceneGraph(document);
    expect(
      graph.diagnostics.some((issue) => issue.feature === "resource"),
    ).toBe(true);
    expect(graph.bounds().isEmpty()).toBe(false);
    graph.dispose();
  });
});
describe("viewport transforms and reversible manipulations", () => {
  it("previews many samples, commits one entry, and restores render poses through undo/redo", () => {
    const store = new DocumentStore(nested());
    const graph = new SceneGraph(store.document);
    const unsubscribe = store.subscribe(() => graph.sync(store.document));
    const root = graph.placements.get("parent");
    const gesture = new InstanceTransformGesture(store);
    gesture.begin("parent");
    for (const x of [11, 12, 14])
      gesture.preview({ ...identityTransform(), position: [x, 0, 0] });
    expect(root!.position.x).toBe(14);
    expect(store.authoredDocument.instances[0].transform.position[0]).toBe(10);
    expect(store.canUndo).toBe(false);
    gesture.commit();
    store.undo();
    expect(root!.position.x).toBe(10);
    expect(store.canUndo).toBe(false);
    store.redo();
    expect(root!.position.x).toBe(14);
    unsubscribe();
    graph.dispose();
  });
  it("cancels a complete gesture and ignores a late release; rejects singular transforms", () => {
    const store = new DocumentStore(nested());
    const gesture = new InstanceTransformGesture(store);
    gesture.begin("parent");
    gesture.preview({ ...identityTransform(), position: [20, 0, 0] });
    expect(() =>
      gesture.preview({ ...identityTransform(), scale: [0, 1, 1] }),
    ).toThrow();
    gesture.cancel();
    gesture.commit();
    expect(store.document.instances[0].transform.position[0]).toBe(10);
    expect(store.canUndo).toBe(false);
    expect(store.isPreviewing).toBe(false);
    store.execute(setInstanceVisibility("parent", false));
    store.undo();
    expect(store.document.instances[0].visible).toBe(true);
  });
  it("uses normalized quaternions for degree inputs and leaves unrelated channels intact", () => {
    const before = {
      ...identityTransform(),
      position: [4, 5, 6] as [number, number, number],
    };
    const changed = changeTransformComponent(before, "rotation", 1, 90);
    expect(Math.hypot(...changed.rotation)).toBeCloseTo(1);
    expect(displayedTransform(changed).rotation[1]).toBeCloseTo(90);
    expect(changed.position).toEqual([4, 5, 6]);
    expect(before.rotation).toEqual([0, 0, 0, 1]);
  });
  it("keeps gizmos off shear-prone ancestry while numeric local transforms remain valid", () => {
    const document = nested();
    document.instances[0].transform.scale = [2, 1, 1];
    expect(supportsGizmo(document, "child")).toBe(false);
    expect(supportsGizmo(document, "parent")).toBe(true);
    document.instances[0].transform.scale = [2, 2, 2];
    expect(supportsGizmo(document, "child")).toBe(true);
  });
  it.each([0.5, 2])(
    "frames every box corner at aspect %s without modifying authored transforms",
    (aspect) => {
      const camera = new PerspectiveCamera(45, aspect, 0.01, 1000);
      camera.position.set(6, 4, 8);
      const bounds = new Box3(new Vector3(-4, -1, -2), new Vector3(2, 5, 3));
      const target = frameBounds(camera, new Vector3(), bounds)!;
      expect(target.toArray()).toEqual([-1, 2, 0.5]);
      for (const x of [-4, 2])
        for (const y of [-1, 5])
          for (const z of [-2, 3]) {
            const projected = new Vector3(x, y, z).project(camera);
            expect(Math.abs(projected.x)).toBeLessThan(1);
            expect(Math.abs(projected.y)).toBeLessThan(1);
            expect(Math.abs(projected.z)).toBeLessThan(1);
          }
      expect(frameBounds(camera, target, new Box3())).toBeNull();
    },
  );
});
