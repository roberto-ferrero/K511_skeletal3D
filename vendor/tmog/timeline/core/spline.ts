import type {SerializableMap, SerializableValue, TheatreKeyframe} from './model'
import {cloneValue} from './model'
import {isSerializableMap} from './paths'

/**
 * glTF CUBICSPLINE segments: a cubic Hermite curve between two keys. Each key
 * may carry its own in/out tangents (value units per second, the same shape
 * as its value); a missing tangent is automatic (Catmull-Rom from the
 * neighbouring keys, one-sided at the ends). Quaternion maps ({x, y, z, w})
 * are normalized after interpolation, as glTF players do.
 */
export function evaluateSplineSegment(
  keyframes: readonly TheatreKeyframe[],
  leftIndex: number,
  time: number,
): SerializableValue {
  const left = keyframes[leftIndex]
  const right = keyframes[leftIndex + 1]
  const span = right.position - left.position
  if (span <= 0) return cloneValue(right.value)
  const s = (time - left.position) / span
  const s2 = s * s
  const s3 = s2 * s
  const outgoing = left.outTangent ?? automaticTangent(keyframes, leftIndex)
  const incoming = right.inTangent ?? automaticTangent(keyframes, leftIndex + 1)
  const value = combine(
    [left.value, outgoing, right.value, incoming],
    [
      2 * s3 - 3 * s2 + 1,
      (s3 - 2 * s2 + s) * span,
      -2 * s3 + 3 * s2,
      (s3 - s2) * span,
    ],
    left.value,
  )
  return normalizeQuaternion(value)
}

/** The tangent a key gets when it has none of its own. */
export function automaticTangent(
  keyframes: readonly TheatreKeyframe[],
  index: number,
): SerializableValue {
  const before = keyframes[Math.max(0, index - 1)]
  const after = keyframes[Math.min(keyframes.length - 1, index + 1)]
  const span = after.position - before.position
  if (span <= 0) return combine([before.value], [0], before.value)
  return combine([after.value, before.value], [1 / span, -1 / span], before.value)
}

/** True when both values are numbers, or maps of numbers with the same keys. */
export function sameNumericShape(
  value: SerializableValue,
  reference: SerializableValue,
): boolean {
  if (typeof reference === 'number') {
    return typeof value === 'number' && Number.isFinite(value)
  }
  if (!isSerializableMap(reference) || !isSerializableMap(value)) return false
  const keys = Object.keys(reference)
  return (
    keys.length === Object.keys(value).length &&
    keys.every((key) =>
      typeof value[key] !== 'undefined' &&
      typeof reference[key] !== 'undefined' &&
      sameNumericShape(value[key], reference[key]),
    )
  )
}

/** Weighted sum of numeric values; non-numeric parts keep the fallback. */
function combine(
  values: readonly SerializableValue[],
  weights: readonly number[],
  fallback: SerializableValue,
): SerializableValue {
  if (typeof fallback === 'number') {
    let sum = 0
    values.forEach((value, index) => {
      if (typeof value === 'number') sum += value * weights[index]
    })
    return sum
  }
  if (isSerializableMap(fallback)) {
    const result: SerializableMap = {}
    for (const key of Object.keys(fallback)) {
      result[key] = combine(
        values.map((value) =>
          isSerializableMap(value) && typeof value[key] !== 'undefined'
            ? value[key]
            : 0,
        ),
        weights,
        fallback[key] ?? 0,
      )
    }
    return result
  }
  return cloneValue(fallback)
}

function normalizeQuaternion(value: SerializableValue): SerializableValue {
  if (!isSerializableMap(value)) return value
  const keys = Object.keys(value).sort().join()
  if (keys !== 'w,x,y,z') return value
  const {x, y, z, w} = value as Record<'x' | 'y' | 'z' | 'w', number>
  const length = Math.hypot(x, y, z, w)
  if (!(length > 1e-12)) return value
  return {x: x / length, y: y / length, z: z / length, w: w / length}
}
