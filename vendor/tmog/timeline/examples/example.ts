import { createTimeline } from "../core/timeline";

import state from "./state.json";

/** Isolated sample data: no Three.js renderer, bindings or automatic playback. */
export function createExampleTimeline(id: string) {
  return createTimeline({ id, state });
}
