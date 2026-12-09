import type { SerializableMap } from "./model";

/** Three numbers (x, y, z) keyed together on one track. */
export interface Vector3Value extends SerializableMap {
  x: number;
  y: number;
  z: number;
}

export function sanitizeVector3(input: unknown): Vector3Value | undefined {
  if (!input || typeof input !== "object" || Array.isArray(input))
    return undefined;
  const { x, y, z } = input as Vector3Value;
  if (
    ![x, y, z].every(
      (value) => typeof value === "number" && Number.isFinite(value),
    ) ||
    Object.keys(input).length !== 3
  )
    return undefined;
  return { x, y, z };
}

/** Each component is interpolated on its own, with the same progression. */
export function interpolateVector3(
  a: Vector3Value,
  b: Vector3Value,
  t: number,
): Vector3Value {
  return {
    x: a.x + (b.x - a.x) * t,
    y: a.y + (b.y - a.y) * t,
    z: a.z + (b.z - a.z) * t,
  };
}
