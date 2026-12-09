export type SerializablePrimitive = string | number | boolean

export interface SerializableMap {
  [key: string]: SerializableValue | undefined
}

export type SerializableValue = SerializablePrimitive | SerializableMap

export type PropertyPath = readonly string[]

export interface TheatreProjectState {
  sheetsById: Record<string, TheatreSheetState>
  definitionVersion: '0.4.0'
  revisionHistory: string[]
}

export type TimelineDocument = TheatreProjectState

export interface TheatreSheetState {
  staticOverrides: {
    byObject: Record<string, SerializableMap>
  }
  sequence?: TheatreSequenceState
}

export interface TheatreSequenceState {
  type: 'PositionalSequence'
  length: number
  subUnitsPerUnit: number
  tracksByObject: Record<string, TheatreObjectTracksState>
}

export interface TheatreObjectTracksState {
  trackIdByPropPath: Record<string, string>
  trackData: Record<string, TheatreBasicKeyframedTrack>
}

/**
 * 'spline' is glTF CUBICSPLINE: a Hermite curve through the keys whose
 * tangents (units per second) are the keys' own, or automatic when absent.
 */
export type TheatreKeyframeType = 'bezier' | 'hold' | 'spline'

export type CubicBezierHandles = readonly [number, number, number, number]

export interface TheatreKeyframe {
  id: string
  /** Initial channel state: its value is editable, its time and existence are fixed. */
  initial?: boolean
  value: SerializableValue
  position: number
  handles: [number, number, number, number]
  connectedRight: boolean
  type?: TheatreKeyframeType
  /** CUBICSPLINE tangent arriving at this key (same shape as value, per second). */
  inTangent?: SerializableValue
  /** CUBICSPLINE tangent leaving this key (same shape as value, per second). */
  outTangent?: SerializableValue
}

export interface TheatreBasicKeyframedTrack {
  type: 'BasicKeyframedTrack'
  __debugName?: string
  keyframes: TheatreKeyframe[]
}

export type EasingPreset =
  | 'linear'
  | 'hold'
  | 'spline'
  | 'ease'
  | 'easeIn'
  | 'easeOut'
  | 'easeInOut'

export interface TrackAddress {
  sheetId: string
  objectKey: string
  trackId: string
}

export interface ObjectAddress {
  sheetId: string
  objectKey: string
}

export interface PropertyAddress extends ObjectAddress {
  path: PropertyPath
}

export interface KeyframeAddress extends TrackAddress {
  keyframeId: string
}

export interface EvaluatedSheet {
  readonly sheetId: string
  readonly time: number
  readonly objects: Readonly<Record<string, SerializableMap>>
}

export function cloneDocument(document: TimelineDocument): TimelineDocument {
  return JSON.parse(JSON.stringify(document)) as TimelineDocument
}

export function cloneValue<T extends SerializableValue | undefined>(value: T): T {
  if (typeof structuredClone === 'function') return structuredClone(value)
  return JSON.parse(JSON.stringify(value)) as T
}
