import {
  Bone,
  Box3,
  Group,
  Mesh,
  MeshBasicMaterial,
  OrthographicCamera,
  PerspectiveCamera,
  SkeletonHelper,
  SphereGeometry,
  Vector3,
  type Camera,
  type Object3D,
  type Raycaster,
  type Material,
} from "three";
import { contextAllowsGizmo } from "./contextLayer";
import type { Transform } from "@k511/core";
import { importedNode } from "./importedComponents";
import { isWorldVisible, type SceneGraph } from "./sceneGraph";
export type ImportedViewportState = {
  instanceId: string;
  selectedPath: number[] | null;
  focusPath: number[] | null;
  canTransform: boolean;
  onSelect(path: number[] | null): void;
  onActivate(path: number[]): void;
  onExit(): void;
  onStart(): void;
  onCommit(transform: Transform, channel: keyof Transform): void;
};
export class ImportedView {
  private root?: Object3D;
  private skeleton?: SkeletonHelper;
  // One pickable marker per imported bone, drawn over the model at a constant
  // screen size so a bone can be chosen directly in the viewport.
  private joints = new Group();
  private jointBones = new Map<Mesh, Object3D>();
  private jointGeometry = new SphereGeometry(1, 12, 8);
  private jointMaterial = new MeshBasicMaterial({
    color: "#5fd0ff",
    depthTest: false,
    transparent: true,
    opacity: 0.9,
  });
  private jointSelected = new MeshBasicMaterial({
    color: "#ffb020",
    depthTest: false,
  });
  private paths = new Map<Object3D, number[]>();
  private surfaces = new Map<
    Material,
    { opacity: number; transparent: boolean; depthWrite: boolean }
  >();
  constructor(
    private graph: SceneGraph,
    public state: ImportedViewportState,
  ) {
    this.update(state);
  }
  private restoreMaterials() {
    for (const [m, original] of this.surfaces) {
      Object.assign(m, original);
      m.needsUpdate = true;
    }
    this.surfaces.clear();
  }
  update(state: ImportedViewportState) {
    this.state = state;
    const root = this.graph.importedRoot(state.instanceId);
    this.restoreMaterials();
    if (root !== this.root) {
      this.skeleton?.removeFromParent();
      this.skeleton?.geometry.dispose();
      if (this.skeleton)
        for (const m of Array.isArray(this.skeleton.material)
          ? this.skeleton.material
          : [this.skeleton.material])
          m.dispose();
      this.root = root;
      this.paths.clear();
      this.skeleton = undefined;
      this.joints.clear();
      this.joints.removeFromParent();
      this.jointBones.clear();
      if (root) {
        const walk = (node: Object3D, path: number[]) => {
          this.paths.set(node, path);
          node.children.forEach((child, i) => walk(child, [...path, i]));
        };
        walk(root, []);
        this.skeleton = new SkeletonHelper(root);
        // The helper vertices are relative to the imported root, whose world
        // matrix already includes the editing context and instance transform.
        this.skeleton.matrixWorld = root.matrixWorld;
        this.skeleton.matrixWorldAutoUpdate = false;
        for (const m of Array.isArray(this.skeleton.material)
          ? this.skeleton.material
          : [this.skeleton.material])
          m.depthTest = false;
        this.skeleton.renderOrder = 5;
        this.graph.root.add(this.skeleton);
        root.traverse((node) => {
          if (!(node instanceof Bone)) return;
          const marker = new Mesh(this.jointGeometry, this.jointMaterial);
          marker.matrixAutoUpdate = false;
          marker.matrixWorldAutoUpdate = false;
          marker.matrixWorld.makeScale(0, 0, 0);
          marker.renderOrder = 6;
          this.jointBones.set(marker, node);
          this.joints.add(marker);
        });
        this.graph.root.add(this.joints);
      }
    }
    const selected = this.selectedObject;
    for (const [marker, bone] of this.jointBones) {
      marker.material =
        bone === selected ? this.jointSelected : this.jointMaterial;
      marker.renderOrder = bone === selected ? 7 : 6;
      marker.visible = this.inside(this.paths.get(bone) ?? []);
    }
    if (root && state.focusPath) {
      root.traverse((node) => {
        if (!(node instanceof Mesh) || this.inside(this.paths.get(node) ?? []))
          return;
        for (const material of Array.isArray(node.material)
          ? node.material
          : [node.material]) {
          if (!this.surfaces.has(material))
            this.surfaces.set(material, {
              opacity: material.opacity,
              transparent: material.transparent,
              depthWrite: material.depthWrite,
            });
          material.opacity = this.surfaces.get(material)!.opacity * 0.15;
          material.transparent = true;
          material.depthWrite = false;
          material.needsUpdate = true;
        }
      });
    }
  }
  private inside(path: number[]) {
    return (
      !this.state.focusPath ||
      this.state.focusPath.every((v, i) => path[i] === v)
    );
  }
  get selectedObject() {
    return this.root && this.state.selectedPath
      ? importedNode(this.root, this.state.selectedPath)
      : undefined;
  }
  get canManipulate() {
    const node = this.selectedObject;
    node?.parent?.updateWorldMatrix(true, false);
    return Boolean(
      this.state.canTransform &&
        node &&
        isWorldVisible(node) &&
        (!node.parent || contextAllowsGizmo(node.parent.matrixWorld)),
    );
  }
  /** Place the bone markers on their bones at a constant screen size. */
  syncOverlay(camera: Camera, viewportHeight = 600) {
    if (!this.jointBones.size) return;
    const position = new Vector3(),
      eye = camera.getWorldPosition(new Vector3()),
      pixels = 6 / Math.max(1, viewportHeight);
    for (const [marker, bone] of this.jointBones) {
      position.setFromMatrixPosition(bone.matrixWorld);
      const span =
        camera instanceof PerspectiveCamera
          ? 2 *
            position.distanceTo(eye) *
            Math.tan((camera.fov * Math.PI) / 360)
          : camera instanceof OrthographicCamera
            ? (camera.top - camera.bottom) / camera.zoom
            : 1;
      const radius = Math.max(1e-6, span * pixels);
      marker.matrixWorld
        .makeScale(radius, radius, radius)
        .setPosition(position);
    }
  }
  pick(ray: Raycaster) {
    if (!this.root) return null;
    // Bones win over surfaces. The hit area is twice the drawn marker so a
    // small joint stays easy to click.
    const center = new Vector3();
    let best: Object3D | undefined,
      bestRatio = 2;
    for (const [marker, bone] of this.jointBones) {
      if (!marker.visible) continue;
      center.setFromMatrixPosition(marker.matrixWorld);
      const radius = marker.matrixWorld.elements[0]!;
      if (radius <= 0) continue;
      const ratio = ray.ray.distanceToPoint(center) / radius;
      if (ratio < bestRatio) {
        bestRatio = ratio;
        best = bone;
      }
    }
    if (best) {
      const path = this.paths.get(best);
      if (path?.length) return path;
    }
    for (const hit of ray.intersectObject(this.root, true)) {
      const path = this.paths.get(hit.object);
      if (path?.length && this.inside(path) && isWorldVisible(hit.object))
        return path;
    }
    return null;
  }
  bounds() {
    const object = this.selectedObject;
    if (!object) return new Box3();
    const bounds = new Box3().setFromObject(object);
    if (bounds.isEmpty()) {
      const p = object.getWorldPosition(new Vector3());
      bounds.set(p.clone().addScalar(-0.1), p.clone().addScalar(0.1));
    }
    return bounds;
  }
  refresh() {
    this.graph.refreshImported(this.state.instanceId);
  }
  dispose() {
    this.restoreMaterials();
    this.joints.removeFromParent();
    this.jointGeometry.dispose();
    this.jointMaterial.dispose();
    this.jointSelected.dispose();
    this.skeleton?.removeFromParent();
    this.skeleton?.geometry.dispose();
    if (this.skeleton)
      for (const m of Array.isArray(this.skeleton.material)
        ? this.skeleton.material
        : [this.skeleton.material])
        m.dispose();
  }
}
