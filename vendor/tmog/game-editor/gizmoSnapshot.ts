import { Matrix4, Quaternion, Vector3 } from "three";
import type { Graph } from "@shared/types/pageGraph";
import type { Matrix4Tuple } from "@shared/types/math";
import { computeWorldMatrix } from "@shared/utils/math";

import type { TimelineSession } from "./TimelineSession";
import { changedChannels, type EditTarget } from "./timelineChannels";
import { readTimelineTransform } from "./timelineTransforms";

export type Handle = {
  kind: "Arrow" | "Slider" | "Rotator" | "Sphere";
  axis: number;
};
export const handles: Handle[] = [
  "Arrow",
  "Slider",
  "Rotator",
  "Sphere",
].flatMap((kind) =>
  [0, 1, 2].map((axis) => ({ kind: kind as Handle["kind"], axis })),
);

/** Capture parent and object matrices once: a drag must not chase its own preview. */
export function gizmoSnapshot(
  graph: Graph,
  session: TimelineSession,
  ids: string[],
  single: boolean,
) {
  const blocks = new Map(graph.blocks);
  for (const [id, block] of blocks) {
    const matrix = session.getPreviewMatrix(id);
    if (matrix && block.type === "object3d")
      blocks.set(id, { ...block, metadata: { ...block.metadata, matrix } });
  }
  const locals = new Map(
    ids.map((id) => [id, blocks.get(id)!.metadata.matrix]),
  );
  const worlds = new Map(ids.map((id) => [id, computeWorldMatrix(id, blocks)]));
  const parents = new Map(
    ids.map((id) => {
      const parent = blocks.get(id)!.parent_block_client_id;
      return [
        id,
        parent ? computeWorldMatrix(parent, blocks).invert() : new Matrix4(),
      ];
    }),
  );
  const center = new Vector3();
  for (const world of worlds.values())
    center.add(new Vector3().setFromMatrixPosition(world));
  center.divideScalar(ids.length);
  const pivot = single
    ? new Matrix4().fromArray(locals.get(ids[0])!)
    : new Matrix4().setPosition(center);
  const inverse = pivot.clone().invert();
  const matrices = (next: Matrix4): Map<string, Matrix4Tuple> =>
    single
      ? new Map([[ids[0], next.toArray()]])
      : new Map(
          ids.map((id) => [
            id,
            parents
              .get(id)!
              .clone()
              .multiply(next)
              .multiply(inverse)
              .multiply(worlds.get(id)!)
              .toArray(),
          ]),
        );
  const targets = (handle: Handle): EditTarget[] => {
    const affected = new Map(
      ids.map((id) => [
        id,
        new Set<ReturnType<typeof changedChannels>[number]>(),
      ]),
    );
    // Two finite samples cover coupled Euler channels, not just the derivative at zero.
    for (const amount of [0.31, 0.73]) {
      const position = new Vector3(),
        rotation = new Quaternion(),
        scale = new Vector3();
      pivot.decompose(position, rotation, scale);
      const direction = new Vector3().setComponent(handle.axis, 1);
      if (handle.kind === "Arrow")
        position.add(
          direction.applyQuaternion(rotation).multiplyScalar(amount),
        );
      if (handle.kind === "Slider")
        for (const axis of [0, 1, 2].filter((axis) => axis !== handle.axis))
          position.add(
            new Vector3().setComponent(axis, amount).applyQuaternion(rotation),
          );
      if (handle.kind === "Rotator")
        rotation.multiply(new Quaternion().setFromAxisAngle(direction, amount));
      if (handle.kind === "Sphere")
        scale.setComponent(
          handle.axis,
          scale.getComponent(handle.axis) * (1 + amount),
        );
      const candidate = matrices(
        new Matrix4().compose(position, rotation, scale),
      );
      for (const id of ids)
        for (const channel of changedChannels(
          readTimelineTransform(locals.get(id)!),
          readTimelineTransform(candidate.get(id)!),
        ))
          affected.get(id)!.add(channel);
    }
    return ids.map((id) => ({ id, channels: [...affected.get(id)!] }));
  };
  return { pivot, matrices, targets };
}
