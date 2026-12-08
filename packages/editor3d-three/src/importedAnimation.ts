import { AnimationMixer, LoopOnce, Object3D, SkinnedMesh } from "three";

import type { Transform } from "@k511/core";
export type ImportedNodePose = Transform & { nodePath: number[] };

/** A preview belongs to one cloned GLB root. It never writes the project document. */
export class ImportedAnimation {
  private mixer: AnimationMixer;
  private rest: {
    object: Object3D;
    position: Object3D["position"];
    rotation: Object3D["quaternion"];
    scale: Object3D["scale"];
  }[] = [];
  constructor(readonly root: Object3D) {
    this.mixer = new AnimationMixer(root);
    root.traverse((object) =>
      this.rest.push({
        object,
        position: object.position.clone(),
        rotation: object.quaternion.clone(),
        scale: object.scale.clone(),
      }),
    );
  }
  sample(index: number | null, time = 0) {
    if (
      index !== null &&
      (!Number.isInteger(index) ||
        !this.root.animations[index] ||
        !Number.isFinite(time))
    )
      throw new Error("Invalid imported clip or time");
    this.mixer.stopAllAction();
    for (const value of this.rest) {
      value.object.position.copy(value.position);
      value.object.quaternion.copy(value.rotation);
      value.object.scale.copy(value.scale);
      value.object.updateMatrix();
    }
    if (index !== null) {
      const clip = this.root.animations[index],
        action = this.mixer.clipAction(clip);
      action.reset().setLoop(LoopOnce, 1);
      action.clampWhenFinished = true;
      action.play();
      this.mixer.setTime(Math.min(clip.duration, Math.max(0, time)));
    }
    this.updateBounds();
  }
  applyPose(poses: ImportedNodePose[] | null) {
    this.sample(null);
    for (const pose of poses ?? []) {
      let node: Object3D | undefined = this.root;
      for (const index of pose.nodePath) node = node?.children[index];
      if (!node) throw new Error("Imported animation target is missing");
      node.position.fromArray(pose.position);
      node.quaternion.fromArray(pose.rotation).normalize();
      node.scale.fromArray(pose.scale);
      node.updateMatrix();
    }
    this.updateBounds();
  }
  updateBounds() {
    this.root.updateWorldMatrix(true, true);
    this.root.traverse((object) => {
      if (object instanceof SkinnedMesh) {
        object.skeleton.update();
        object.computeBoundingSphere();
        object.computeBoundingBox();
      }
    });
  }
  dispose() {
    this.mixer.stopAllAction();
    this.mixer.uncacheRoot(this.root);
  }
}
