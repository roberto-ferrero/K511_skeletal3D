import { Euler, MathUtils, Matrix4, Quaternion, Vector3 } from "three";
import type { Matrix4Tuple } from "@shared/types/math";

export type TimelineTransform = {
  position: { x: number; y: number; z: number };
  rotation: { x: number; y: number; z: number };
  scale: { x: number; y: number; z: number };
};

export function transformMatrix(value: TimelineTransform): Matrix4Tuple {
  return new Matrix4()
    .compose(
      new Vector3(value.position.x, value.position.y, value.position.z),
      new Quaternion().setFromEuler(
        new Euler(
          MathUtils.degToRad(value.rotation.x),
          MathUtils.degToRad(value.rotation.y),
          MathUtils.degToRad(value.rotation.z),
          "XYZ",
        ),
      ),
      new Vector3(value.scale.x, value.scale.y, value.scale.z),
    )
    .toArray();
}

export function readTimelineTransform(matrix: Matrix4Tuple): TimelineTransform {
  const base = new Matrix4().fromArray(matrix);
  if (
    matrix.length !== 16 ||
    !matrix.every(Number.isFinite) ||
    Math.abs(base.determinant()) < Number.EPSILON
  ) {
    throw new Error("Unsupported timeline transform");
  }
  const position = new Vector3();
  const quaternion = new Quaternion();
  const scale = new Vector3();
  base.decompose(position, quaternion, scale);
  const rotation = new Euler().setFromQuaternion(quaternion, "XYZ");
  const result = {
    position: { x: position.x, y: position.y, z: position.z },
    rotation: {
      x: MathUtils.radToDeg(rotation.x),
      y: MathUtils.radToDeg(rotation.y),
      z: MathUtils.radToDeg(rotation.z),
    },
    scale: { x: scale.x, y: scale.y, z: scale.z },
  };
  // Reject shear/perspective rather than silently approximating the editor pose.
  const reconstructed = transformMatrix(result);
  if (
    reconstructed.some(
      (value, index) =>
        !Number.isFinite(value) ||
        Math.abs(value - matrix[index]) >
          1e-6 * Math.max(1, Math.abs(matrix[index])),
    )
  ) {
    throw new Error("Unsupported timeline transform");
  }
  return result;
}
