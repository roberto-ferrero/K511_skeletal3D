import type { SerializableMap } from "./model";

export interface QuaternionValue extends SerializableMap {
  x: number;
  y: number;
  z: number;
  w: number;
}

/** Serializable rotations are normalized at the authoring boundary. */
export function sanitizeQuaternion(
  input: unknown,
): QuaternionValue | undefined {
  if (!input || typeof input !== "object") return undefined;
  const { x, y, z, w } = input as QuaternionValue;
  if (
    ![x, y, z, w].every(
      (value) => typeof value === "number" && Number.isFinite(value),
    )
  )
    return undefined;
  const length = Math.hypot(x, y, z, w);
  if (length < 1e-12) return undefined;
  return { x: x / length, y: y / length, z: z / length, w: w / length };
}

/** Shortest-arc SLERP, including antipodal representations and near-zero angles. */
export function interpolateQuaternion(
  a: QuaternionValue,
  b: QuaternionValue,
  t: number,
): QuaternionValue {
  let dot = a.x * b.x + a.y * b.y + a.z * b.z + a.w * b.w;
  const sign = dot < 0 ? -1 : 1;
  dot = Math.min(1, Math.abs(dot));
  const angle = Math.acos(dot);
  const denominator = Math.sin(angle);
  const left =
    denominator < 1e-6 ? 1 - t : Math.sin((1 - t) * angle) / denominator;
  const right =
    (denominator < 1e-6 ? t : Math.sin(t * angle) / denominator) * sign;
  return (
    sanitizeQuaternion({
      x: a.x * left + b.x * right,
      y: a.y * left + b.y * right,
      z: a.z * left + b.z * right,
      w: a.w * left + b.w * right,
    }) ?? a
  );
}

/** Euler angles in degrees, X then Y then Z (three.js "XYZ" order). */
export interface EulerDegrees {
  x: number;
  y: number;
  z: number;
}

/** The XYZ Euler angles, in degrees, of a normalized quaternion. */
export function quaternionToEulerDegrees(q: QuaternionValue): EulerDegrees {
  const { x, y, z, w } = q;
  const m11 = 1 - 2 * (y * y + z * z),
    m12 = 2 * (x * y - z * w),
    m13 = 2 * (x * z + y * w),
    m22 = 1 - 2 * (x * x + z * z),
    m23 = 2 * (y * z - x * w),
    m32 = 2 * (y * z + x * w),
    m33 = 1 - 2 * (x * x + y * y);
  const degrees = 180 / Math.PI;
  const ry = Math.asin(Math.max(-1, Math.min(1, m13)));
  const [rx, rz] =
    Math.abs(m13) < 0.9999999
      ? [Math.atan2(-m23, m33), Math.atan2(-m12, m11)]
      : [Math.atan2(m32, m22), 0];
  return { x: rx * degrees, y: ry * degrees, z: rz * degrees };
}

/** The quaternion of XYZ Euler angles given in degrees. */
export function eulerDegreesToQuaternion(e: EulerDegrees): QuaternionValue {
  const half = Math.PI / 360;
  const c1 = Math.cos(e.x * half),
    c2 = Math.cos(e.y * half),
    c3 = Math.cos(e.z * half),
    s1 = Math.sin(e.x * half),
    s2 = Math.sin(e.y * half),
    s3 = Math.sin(e.z * half);
  return (
    sanitizeQuaternion({
      x: s1 * c2 * c3 + c1 * s2 * s3,
      y: c1 * s2 * c3 - s1 * c2 * s3,
      z: c1 * c2 * s3 + s1 * s2 * c3,
      w: c1 * c2 * c3 - s1 * s2 * s3,
    }) ?? { x: 0, y: 0, z: 0, w: 1 }
  );
}
