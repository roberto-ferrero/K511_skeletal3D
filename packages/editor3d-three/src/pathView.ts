import {
  BufferGeometry,
  Group,
  Line,
  LineBasicMaterial,
  Mesh,
  MeshBasicMaterial,
  Raycaster,
  SphereGeometry,
  Vector3,
} from "three";
import { PathSampler, type PathAsset } from "@k511/core";

/** Shared by every drawn path: a warm colour that reads on the dark grid. */
const lineMaterial = new LineBasicMaterial({ color: 0xffb347 });
/** The curve of a path asset, in its own space. */
export function pathLine(asset: Pick<PathAsset, "points" | "closed" | "name">) {
  const points = new PathSampler(asset)
    .polyline()
    .map((p) => new Vector3(...p));
  const geometry = new BufferGeometry().setFromPoints(points);
  const line = new Line(geometry, lineMaterial);
  line.name = asset.name;
  line.userData.k511Path = true;
  return line;
}

/** Which part of a path is selected for editing. */
export type PathSelection = { pointId: string; part: "point" | "in" | "out" };
export interface PathViewportState {
  asset: PathAsset;
  selected: PathSelection | null;
  onSelect(selection: PathSelection | null): void;
  /** Live while dragging. */
  onPreview?(asset: PathAsset): void;
  /** A finished gizmo gesture. */
  onCommit(asset: PathAsset): void;
}

/**
 * Editing helpers for an open path asset: a sphere per point, a smaller one
 * per handle and lines from each point to its handles. The gizmo moves the
 * selected one; the viewport turns its position back into the asset.
 */
export class PathView {
  readonly root = new Group();
  private hits: Mesh[] = [];
  private handles = new Map<string, Mesh>();
  private sphere = new SphereGeometry(0.08, 12, 8);
  private small = new SphereGeometry(0.05, 10, 6);
  private pointMaterial = new MeshBasicMaterial({
    color: 0xffb347,
    depthTest: false,
  });
  private handleMaterial = new MeshBasicMaterial({
    color: 0x9edfff,
    depthTest: false,
  });
  private selectedMaterial = new MeshBasicMaterial({
    color: 0xffffff,
    depthTest: false,
  });
  private arms = new LineBasicMaterial({
    color: 0x9edfff,
    depthTest: false,
    transparent: true,
    opacity: 0.7,
  });
  private curveMaterial = new LineBasicMaterial({
    color: 0xffb347,
    depthTest: false,
  });
  private signature = "";
  state: PathViewportState;
  constructor(
    private readonly parent: Group,
    state: PathViewportState,
  ) {
    this.state = state;
    this.root.name = "Path editing helpers";
    parent.add(this.root);
    this.update(state);
  }
  private key(s: PathSelection) {
    return s.pointId + ":" + s.part;
  }
  get selectedObject() {
    return this.state.selected
      ? this.handles.get(this.key(this.state.selected))
      : undefined;
  }
  update(state: PathViewportState) {
    this.state = state;
    const signature = JSON.stringify(state.asset);
    if (signature !== this.signature) {
      this.signature = signature;
      for (const child of [...this.root.children])
        if (child instanceof Line) child.geometry.dispose();
      this.root.clear();
      this.hits = [];
      this.handles.clear();
      const curve = pathLine(state.asset);
      curve.material = this.curveMaterial;
      curve.renderOrder = 99;
      this.root.add(curve);
      for (const point of state.asset.points) {
        const at = new Vector3(...point.position);
        const add = (part: PathSelection["part"], position: Vector3) => {
          const mesh = new Mesh(
            part === "point" ? this.sphere : this.small,
            part === "point" ? this.pointMaterial : this.handleMaterial,
          );
          mesh.position.copy(position);
          mesh.renderOrder = 100;
          mesh.userData.pathSelection = { pointId: point.id, part };
          this.root.add(mesh);
          this.hits.push(mesh);
          this.handles.set(this.key({ pointId: point.id, part }), mesh);
        };
        add("point", at);
        const handles = (["in", "out"] as const).filter(
          (part) => Math.hypot(...point[part]) > 1e-6,
        );
        for (const part of handles) {
          const end = at.clone().add(new Vector3(...point[part]));
          add(part, end);
          const arm = new Line(
            new BufferGeometry().setFromPoints([at, end]),
            this.arms,
          );
          arm.renderOrder = 99;
          this.root.add(arm);
        }
      }
    }
    for (const mesh of this.hits) {
      const s = mesh.userData.pathSelection as PathSelection;
      mesh.material =
        state.selected && this.key(state.selected) === this.key(s)
          ? this.selectedMaterial
          : s.part === "point"
            ? this.pointMaterial
            : this.handleMaterial;
    }
    this.root.updateMatrixWorld(true);
  }
  pick(ray: Raycaster): PathSelection | null {
    this.root.updateWorldMatrix(true, true);
    const hit = ray.intersectObjects(this.hits, false)[0];
    return hit ? { ...hit.object.userData.pathSelection } : null;
  }
  /** The asset with the selected point or handle where the gizmo left it. */
  fromHandle(): PathAsset {
    const selected = this.state.selected!,
      object = this.selectedObject!;
    const position = object.position.toArray() as [number, number, number];
    return {
      ...this.state.asset,
      points: this.state.asset.points.map((point) => {
        if (point.id !== selected.pointId) return point;
        if (selected.part === "point") return { ...point, position };
        const value = position.map((v, i) => v - point.position[i]) as [
          number,
          number,
          number,
        ];
        const other = selected.part === "in" ? "out" : "in";
        const next = { ...point, [selected.part]: value };
        if (point.mode === "smooth") {
          const keep = Math.hypot(...point[other]) || Math.hypot(...value);
          const l = Math.hypot(...value) || 1;
          next[other] = value.map((v) => (-v / l) * keep) as [
            number,
            number,
            number,
          ];
        }
        return next;
      }),
    };
  }
  dispose() {
    for (const child of this.root.children)
      if (child instanceof Line) child.geometry.dispose();
    this.root.removeFromParent();
    this.root.clear();
    this.sphere.dispose();
    this.small.dispose();
    this.pointMaterial.dispose();
    this.handleMaterial.dispose();
    this.selectedMaterial.dispose();
    this.arms.dispose();
    this.curveMaterial.dispose();
  }
}
