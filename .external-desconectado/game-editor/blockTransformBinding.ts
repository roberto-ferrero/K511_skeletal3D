import { Matrix4 } from "three";
import type { Object3D } from "three";
import type { Timeline411 } from "@features/timeline/core/timeline";
import type { Block } from "@shared/types/pageGraph";

import { readTimelineTransform, transformMatrix } from "./timelineTransforms";

type ObjectBlock = Extract<Block, { type: "object3d" }>;

/**
 * Technical bridge for phase 3.1. The caller owns the rendered transform root
 * and must restore/dispose it before the editor takes control again.
 * This module never writes the graph, its history, or socket operations.
 */
export function bindBlockTransform(
  timeline: Timeline411,
  pageId: string,
  block: ObjectBlock,
  target: Object3D,
) {
  const base = new Matrix4().fromArray(block.metadata.matrix);
  const object = timeline
    .composition(pageId)
    .object(block.client_id, readTimelineTransform(block.metadata.matrix));
  const originalAutoUpdate = target.matrixAutoUpdate;
  let active = false;
  let disposed = false;

  const apply = () => {
    if (!active || disposed) return;
    target.matrixAutoUpdate = false;
    target.matrix.fromArray(transformMatrix(object.value));
    target.matrix.decompose(target.position, target.quaternion, target.scale);
    target.updateWorldMatrix(true, true);
  };
  const unsubscribe = object.onValuesChange(apply, { emitCurrent: false });
  const restore = () => {
    if (!active) return;
    active = false;
    target.matrix.copy(base);
    target.matrix.decompose(target.position, target.quaternion, target.scale);
    target.matrixAutoUpdate = originalAutoUpdate;
    target.updateWorldMatrix(true, true);
  };

  return {
    object,
    preview() {
      if (disposed) return;
      active = true;
      apply();
    },
    restore,
    dispose() {
      if (disposed) return;
      restore();
      unsubscribe();
      disposed = true;
    },
  };
}
