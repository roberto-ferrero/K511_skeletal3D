import { Object3D } from "three";
import type { Transform } from "@k511/core";
/** Applies a local domain pose without retaining mutable domain vectors. */
export interface PoseAdapter {
  applyTransform(object: Object3D, transform: Transform): void;
}
export const threePoseAdapter: PoseAdapter = {
  applyTransform(object, transform) {
    object.position.fromArray(transform.position);
    object.quaternion.fromArray(transform.rotation);
    object.scale.fromArray(transform.scale);
    object.updateMatrix();
  },
};
export * from "./sceneGraph";
export * from "./transformMath";
export * from "./viewport";
export * from "./glb";
export * from "./resourceModels";
export * from "./assemblyComposition";

export * from "./contextLayer";

export * from "./viewNavigation";

export * from "./rigMath";
export * from "./importedAnimation";

export type { RigViewportState } from "./rigView";

export * from "./importedClip";

export * from "./meshContent";

export * from "./instanceClip";

export * from "./transformChannels";

export * from "./importedComponents";

export type { ImportedViewportState } from "./importedView";

export * from "./nestedPlayback";
export * from "./rigClip";
export * from "./rigExport";
export * from "./scenePlayer";

export * from "./importedPose";
export * from "./rigSkin";
export { PathView, pathLine } from "./pathView";
export type { PathSelection, PathViewportState } from "./pathView";
