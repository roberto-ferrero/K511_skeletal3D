import { Matrix4, Quaternion, Vector3 } from "three";
import type { Matrix4Tuple } from "@shared/types/math";

import {
  channels,
  changedChannels,
  type Axis,
  type Channel,
  type TransformProperty,
} from "./timelineChannels";
import { readTimelineTransform } from "./timelineTransforms";

/** Keyboard transforms use parent axes; PivotControls uses the object's local axes. */
export function keyboardChannels(
  matrix: Matrix4Tuple,
  property: TransformProperty,
  axis?: Axis,
): Channel[] {
  if (!axis) return channels.filter((channel) => channel.startsWith(property));
  if (property !== "rotation") return [`${property}.${axis}`];
  const position = new Vector3(),
    rotation = new Quaternion(),
    scale = new Vector3();
  new Matrix4().fromArray(matrix).decompose(position, rotation, scale);
  const direction = new Vector3();
  direction[axis] = 1;
  const affected = new Set<Channel>();
  for (const angle of [0.31, 0.73]) {
    const next = new Matrix4().compose(
      position,
      new Quaternion().setFromAxisAngle(direction, angle).multiply(rotation),
      scale,
    );
    for (const channel of changedChannels(
      readTimelineTransform(matrix),
      readTimelineTransform(next.toArray()),
    ))
      affected.add(channel);
  }
  return [...affected];
}
