import { expect, it, vi } from "vitest";
import {
  Bone,
  BoxGeometry,
  Group,
  Mesh,
  MeshStandardMaterial,
  PerspectiveCamera,
  Raycaster,
  SkeletonHelper,
  Vector3,
} from "three";
import { cloneModel, disposeInstanceModel, type SceneGraph } from "@k511/three";
import {
  ImportedView,
  type ImportedViewportState,
} from "../packages/editor3d-three/src/importedView";

it("isolates shared-material siblings, restricts picking, aligns skeleton overlays in context and disposes helpers", () => {
  const source = new Group(),
    geometry = new BoxGeometry(),
    material = new MeshStandardMaterial();
  source.add(new Mesh(geometry, material));
  const sibling = new Mesh(geometry, material);
  sibling.position.x = 3;
  source.add(sibling);
  const bone = new Bone(),
    tip = new Bone();
  tip.position.y = 1;
  bone.add(tip);
  source.add(bone);
  const model = cloneModel(source),
    root = new Group();
  root.position.set(10, 2, 0);
  model.position.z = 4;
  root.add(model);
  const state: ImportedViewportState = {
    instanceId: "rig",
    selectedPath: [0],
    focusPath: [0],
    canTransform: true,
    onSelect: vi.fn(),
    onActivate: vi.fn(),
    onExit: vi.fn(),
    onStart: vi.fn(),
    onCommit: vi.fn(),
  };
  const graph = {
    root,
    importedRoot: () => model,
    refreshImported: vi.fn(),
  } as unknown as SceneGraph;
  const view = new ImportedView(graph, state);
  root.updateMatrixWorld(true);
  const first = model.children[0] as Mesh<BoxGeometry, MeshStandardMaterial>;
  const other = model.children[1] as Mesh<BoxGeometry, MeshStandardMaterial>;
  expect(first.material).not.toBe(other.material);
  expect(first.material.opacity).toBe(1);
  expect(other.material.opacity).toBe(0.15);
  expect(material.opacity).toBe(1);
  expect(
    view.pick(new Raycaster(new Vector3(10, 2, 10), new Vector3(0, 0, -1))),
  ).toEqual([0]);
  expect(
    view.pick(new Raycaster(new Vector3(13, 2, 10), new Vector3(0, 0, -1))),
  ).toBeNull();
  const helper = root.children.find(
    (child) => child instanceof SkeletonHelper,
  )! as SkeletonHelper;
  expect(helper.getWorldPosition(new Vector3()).toArray()).toEqual([10, 2, 4]);
  const release = vi.spyOn(helper.geometry, "dispose");
  view.update({ ...state, focusPath: null });
  expect(other.material.opacity).toBe(1);
  expect(
    view.pick(new Raycaster(new Vector3(13, 2, 10), new Vector3(0, 0, -1))),
  ).toEqual([1]);
  // Bone markers become pickable once the viewport has placed them, and a
  // bone wins over the surface it sits inside.
  const camera = new PerspectiveCamera(45, 1, 0.1, 100);
  camera.position.set(10, 2, 14);
  camera.updateMatrixWorld(true);
  view.syncOverlay(camera, 600);
  expect(
    view.pick(new Raycaster(new Vector3(10, 2, 10), new Vector3(0, 0, -1))),
  ).toEqual([2]);
  expect(
    view.pick(new Raycaster(new Vector3(10, 3, 10), new Vector3(0, 0, -1))),
  ).toEqual([2, 0]);
  expect(
    view.pick(new Raycaster(new Vector3(13, 2, 10), new Vector3(0, 0, -1))),
  ).toEqual([1]);
  view.update({ ...state, focusPath: [0] });
  expect(
    view.pick(new Raycaster(new Vector3(10, 3, 10), new Vector3(0, 0, -1))),
  ).toBeNull();
  view.update({ ...state, focusPath: null });
  model.scale.set(2, 1, 1);
  expect(view.canManipulate).toBe(false);
  model.scale.setScalar(1);
  expect(view.canManipulate).toBe(true);
  view.dispose();
  expect(release).toHaveBeenCalledOnce();
  expect(helper.parent).toBeNull();
  disposeInstanceModel(model);
  geometry.dispose();
  material.dispose();
});
