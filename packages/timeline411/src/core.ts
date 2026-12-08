/** Development bridge: the implementation remains in the connected TMOG checkout. */
export { createTimeline, Timeline411 } from "@timeline411-source/core/timeline";
export type {
  CreateTimelineConfig,
  Timeline411Options,
  Timeline411Events,
} from "@timeline411-source/core/timeline";
export { evaluateSheet } from "@timeline411-source/core/evaluator";
export {
  TimelinePlayer,
  browserAnimationClock,
} from "@timeline411-source/core/player";
export type {
  AnimationClock,
  PlaybackState,
} from "@timeline411-source/core/player";
export {
  parseTheatreProjectState,
  validateTheatreProjectState,
} from "@timeline411-source/core/validation";
export type {
  TimelineDocument,
  TheatreProjectState,
  EvaluatedSheet,
  SerializableMap,
} from "@timeline411-source/core/model";

export { timelineTypes } from "@timeline411-source/core/propTypes";

export {
  registerTimelineObjectPropertyCatalog,
  getTimelineObjectPropertyCatalog,
} from "@timeline411-source/core/propertyCatalog";
