import {
  BufferGeometry,
  CylinderGeometry,
  Group,
  Line,
  LineBasicMaterial,
  Mesh,
  MeshBasicMaterial,
  Quaternion,
  Raycaster,
  SphereGeometry,
  Vector3,
} from "three";
import { type AssemblyAsset } from "@k511/core";
import {
  evaluateRig,
  emptyRigPose,
  moveBoneEndpoint,
  rigPieceLocalTransforms,
  type RigPose,
  type RigSelection,
} from "./rigMath";
import { representableTransform } from "./assemblyComposition";
import { RigSkins } from "./rigSkin";
import { threePoseAdapter } from "./index";
import type { SceneGraph } from "./sceneGraph";

export interface RigViewportState {
  asset: AssemblyAsset;
  pose: RigPose | null;
  selected: RigSelection | null;
  onSelect(selection: RigSelection): void;
  onPose(pose: RigPose): void;
  /** A finished gizmo gesture, as opposed to the live updates of onPose. */
  onPoseCommit?(pose: RigPose): void;
  /** A bone end dragged in the viewport while in Structure mode. */
  onStructure?(asset: AssemblyAsset): void;
}
/** Only presentation/helper objects live here; rest data and pose snapshots remain plain records. */
export class RigView {
  readonly root = new Group();
  private handles = new Map<string, Group>();
  private hits: Mesh[] = [];
  private sphere = new SphereGeometry(0.065, 10, 8);
  private cylinder = new CylinderGeometry(0.025, 0.045, 1, 8);
  private material = new MeshBasicMaterial({
    color: 0x9edfff,
    depthTest: false,
    transparent: true,
    opacity: 0.8,
  });
  private selectedMaterial = new MeshBasicMaterial({
    color: 0xffd15a,
    depthTest: false,
  });
  private controlMaterial = new MeshBasicMaterial({
    color: 0xd283ff,
    depthTest: false,
  });
  private line = new Line(
    new BufferGeometry(),
    new LineBasicMaterial({ color: 0xd283ff, depthTest: false }),
  );
  private signature = "";
  /** Pieces deformed by the skeleton (skin bindings). */
  private skins = new RigSkins();
  /** Gizmo target for the selected bone end while editing the skeleton. */
  private structureHandle = new Group();
  state: RigViewportState;
  constructor(
    private graph: SceneGraph,
    state: RigViewportState,
  ) {
    this.state = state;
    this.root.name = "Rig editing helpers";
    graph.root.add(this.root);
    this.update(state);
  }
  private key(s: RigSelection) {
    return s.kind + ":" + s.id;
  }
  get selectedObject() {
    return this.state.selected
      ? this.handles.get(this.key(this.state.selected))
      : undefined;
  }
  get canEditStructure() {
    return Boolean(
      !this.state.pose &&
        this.state.selected?.kind === "bone" &&
        this.state.onStructure,
    );
  }
  get structureObject() {
    return this.structureHandle;
  }
  /** The skeleton with the selected bone end moved to the gizmo. */
  structureFromHandle(base: AssemblyAsset): AssemblyAsset {
    const selected = this.state.selected!;
    return moveBoneEndpoint(
      base,
      selected.id,
      selected.part ?? "origin",
      this.structureHandle.position.toArray(),
    );
  }
  get canManipulate() {
    const s = this.state.selected;
    return Boolean(
      this.state.pose &&
        s &&
        (s.kind === "control" ||
          !this.state.asset.rig!.chains.some(
            (c) =>
              c.mode === "ik" &&
              (c.rootBoneId === s.id || c.midBoneId === s.id),
          )),
    );
  }
  update(state: RigViewportState) {
    this.state = state;
    const rig = state.asset.rig!;
    const signature = JSON.stringify([
      rig.bones.map((b) => [b.id, b.length]),
      rig.controls.map((c) => c.id),
    ]);
    if (signature !== this.signature) {
      this.root.clear();
      this.handles.clear();
      this.hits = [];
      this.signature = signature;
      const add = (selection: RigSelection, length?: number) => {
        const group = new Group(),
          origin = new Mesh(this.sphere, this.material);
        origin.userData.rigSelection = selection;
        origin.renderOrder = 100;
        group.add(origin);
        this.hits.push(origin);
        if (length) {
          const body = new Mesh(this.cylinder, this.material);
          body.position.y = length / 2;
          body.scale.y = length;
          body.renderOrder = 100;
          body.userData.rigSelection = selection;
          group.add(body);
          this.hits.push(body);
          const tip = new Mesh(this.sphere, this.material);
          tip.scale.setScalar(0.7);
          tip.position.y = length;
          tip.renderOrder = 100;
          tip.userData.rigSelection = { ...selection, part: "tip" };
          group.add(tip);
          this.hits.push(tip);
        }
        this.handles.set(this.key(selection), group);
        this.root.add(group);
      };
      rig.bones.forEach((b) => add({ kind: "bone", id: b.id }, b.length));
      rig.controls.forEach((c) => add({ kind: "control", id: c.id }));
      this.root.add(this.line);
      this.root.add(this.structureHandle);
    }
    const evaluated = evaluateRig(
      rig,
      state.pose ?? emptyRigPose(),
      state.pose !== null,
    );
    const transforms = rigPieceLocalTransforms(
      state.asset,
      state.pose ?? emptyRigPose(),
      state.pose !== null,
    );
    for (const [id, t] of transforms) {
      const object = this.graph.placements.get(id);
      if (object) threePoseAdapter.applyTransform(object, t);
    }
    this.skins.sync(state.asset, (id) => this.graph.placements.get(id));
    this.skins.pose(state.asset, state.pose ? evaluated.bones : null);
    for (const [id, matrix] of evaluated.bones)
      threePoseAdapter.applyTransform(
        this.handles.get("bone:" + id)!,
        representableTransform(matrix),
      );
    for (const [id, position] of evaluated.controls)
      this.handles.get("control:" + id)!.position.copy(position);
    if (this.canEditStructure) {
      const selected = state.selected!,
        bone = rig.bones.find((b) => b.id === selected.id),
        matrix = evaluated.bones.get(selected.id);
      if (bone && matrix)
        this.structureHandle.position
          .set(0, selected.part === "tip" ? bone.length : 0, 0)
          .applyMatrix4(matrix);
      this.structureHandle.updateMatrix();
    }
    for (const mesh of this.hits) {
      const s = mesh.userData.rigSelection as RigSelection;
      mesh.material =
        this.state.selected && this.key(this.state.selected) === this.key(s)
          ? this.selectedMaterial
          : s.kind === "control"
            ? this.controlMaterial
            : this.material;
    }
    const chain = rig.chains.find(
      (c) =>
        state.selected?.id === c.targetControlId ||
        state.selected?.id === c.poleControlId,
    );
    this.line.visible = Boolean(chain);
    if (chain) {
      const root = new Vector3().setFromMatrixPosition(
        evaluated.bones.get(chain.rootBoneId)!,
      );
      const middle = new Vector3().setFromMatrixPosition(
        evaluated.bones.get(chain.midBoneId)!,
      );
      this.line.geometry.setFromPoints([
        root,
        evaluated.controls.get(chain.poleControlId)!,
        middle,
        evaluated.controls.get(chain.targetControlId)!,
      ]);
    }
    this.graph.root.updateMatrixWorld(true);
  }
  pick(ray: Raycaster): RigSelection | null {
    this.root.updateWorldMatrix(true, true);
    const hit = ray.intersectObjects(this.hits, false)[0];
    return hit ? { ...hit.object.userData.rigSelection } : null;
  }
  poseFromHandle(): RigPose {
    const pose = structuredClone(this.state.pose ?? emptyRigPose()),
      s = this.state.selected!,
      object = this.selectedObject!;
    if (s.kind === "control") pose.controls[s.id] = object.position.toArray();
    else {
      const bone = this.state.asset.rig!.bones.find((b) => b.id === s.id)!;
      const evaluated = evaluateRig(
        this.state.asset.rig!,
        this.state.pose ?? emptyRigPose(),
      );
      const parent = bone.parentId
        ? new Quaternion().setFromRotationMatrix(
            evaluated.bones.get(bone.parentId)!,
          )
        : new Quaternion();
      pose.rotations[s.id] = new Quaternion()
        .fromArray(bone.rest.rotation)
        .invert()
        .multiply(parent.invert())
        .multiply(object.quaternion)
        .normalize()
        .toArray();
    }
    return pose;
  }
  dispose() {
    this.skins.dispose();
    this.root.removeFromParent();
    this.root.clear();
    this.sphere.dispose();
    this.cylinder.dispose();
    this.material.dispose();
    this.selectedMaterial.dispose();
    this.controlMaterial.dispose();
    this.line.geometry.dispose();
    this.line.material.dispose();
  }
}
