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
