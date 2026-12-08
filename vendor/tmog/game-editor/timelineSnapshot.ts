import { timelineEventsObjectKey } from "@features/timeline/core/eventTracks";
import type { TimelineDocument } from "@features/timeline/core/model";
import { decodePropertyPath } from "@features/timeline/core/paths";
import { parseTheatreProjectState } from "@features/timeline/core/validation";

import { type TimelineTransform } from "./timelineTransforms";

export type TimelineSnapshot = {
  formatVersion: 1;
  projectId: string;
  pageClientId: string;
  bindings: Record<
    string,
    {
      objectType: "tmog.object3d";
      defaults: TimelineTransform;
    }
  >;
  document: TimelineDocument;
};

export class InvalidTimelineSnapshotError extends Error {
  constructor() {
    super("Invalid timeline snapshot");
    this.name = "InvalidTimelineSnapshotError";
  }
}

function record(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

function check(condition: unknown): asserts condition {
  if (!condition) throw new InvalidTimelineSnapshotError();
}

// These maps eventually reach object/path helpers. Reject prototype keys before
// passing an untrusted document to the Timeline engine.
function checkKeys(value: unknown, depth = 0): void {
  check(depth < 64);
  if (!value || typeof value !== "object") return;
  for (const [key, child] of Object.entries(value)) {
    check(!["__proto__", "constructor", "prototype"].includes(key));
    checkKeys(child, depth + 1);
  }
}

export function parseTimelineSnapshot(
  input: unknown,
  projectId: string,
  pageClientId: string,
): TimelineSnapshot {
  try {
    checkKeys(input);
    check(record(input));
    check(input.formatVersion === 1);
    check(input.projectId === projectId && input.pageClientId === pageClientId);
    check(record(input.bindings));
    const document = parseTheatreProjectState(input.document);
    check(Object.keys(document.sheetsById).length === 1);
    const sheet = document.sheetsById[pageClientId];
    check(sheet?.sequence);
    const objectIds = new Set([
      ...Object.keys(sheet.staticOverrides.byObject),
      ...Object.keys(sheet.sequence.tracksByObject),
    ]);
    for (const tracks of Object.values(sheet.sequence.tracksByObject)) {
      for (const [path, trackId] of Object.entries(tracks.trackIdByPropPath)) {
        check(
          decodePropertyPath(path).every(
            (part) => !["__proto__", "constructor", "prototype"].includes(part),
          ),
        );
        check(Object.prototype.hasOwnProperty.call(tracks.trackData, trackId));
      }
    }
    const bindings: TimelineSnapshot["bindings"] = {};
    for (const [id, binding] of Object.entries(input.bindings)) {
      check(id.length && id !== timelineEventsObjectKey && objectIds.has(id));
      check(record(binding) && binding.objectType === "tmog.object3d");
      check(record(binding.defaults));
      const defaults = binding.defaults;
      for (const property of ["position", "rotation", "scale"]) {
        const vector = defaults[property];
        check(record(vector));
        for (const axis of ["x", "y", "z"]) {
          check(
            typeof vector[axis] === "number" && Number.isFinite(vector[axis]),
          );
          if (property === "scale") check(vector[axis] !== 0);
        }
      }
      bindings[id] = {
        objectType: "tmog.object3d",
        defaults: JSON.parse(JSON.stringify(defaults)) as TimelineTransform,
      };
    }
    for (const id of objectIds)
      check(
        id === timelineEventsObjectKey ||
          Object.prototype.hasOwnProperty.call(bindings, id),
      );
    return { formatVersion: 1, projectId, pageClientId, bindings, document };
  } catch {
    throw new InvalidTimelineSnapshotError();
  }
}

function canonical(value: unknown): unknown {
  if (Array.isArray(value)) return value.map(canonical);
  if (!record(value)) return value;
  return Object.fromEntries(
    Object.keys(value)
      .sort()
      .map((key) => [key, canonical(value[key])]),
  );
}

/** Undo creates a new revision ID even when the saved content is restored. */
export function snapshotFingerprint(snapshot: TimelineSnapshot): string {
  return JSON.stringify(
    canonical({
      ...snapshot,
      document: { ...snapshot.document, revisionHistory: [] },
    }),
  );
}
