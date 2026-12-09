import {
  registerTransformObject,
  hasTransformChannel,
} from "./transformChannels";
import {
  ANIMATION_CHANNEL,
  identityTransform,
  targetKey,
  transformSchema,
  type AnimationClip,
  type AssetInstance,
  type Transform,
} from "@k511/core";
import {
  Timeline411,
  timelineEventsObjectKey,
  timelineTypes,
  type TimelineDocument,
  type SerializableMap,
} from "@tmog/timeline411/core";

export type InstancePose = { instanceId: string; transform: Transform };
export function instanceObjectKey(
  clip: AnimationClip,
  instanceId: string,
): string | undefined {
  return clip.targets.find(
    (b) =>
      b.target.kind === "node" &&
      b.target.occurrenceIds.length === 0 &&
      b.target.id === instanceId,
  )?.objectKey;
}
export function hasTimelineObject(
  timeline: Timeline411,
  sheetId: string,
  key: string,
): boolean {
  const sheet = timeline.document.sheetsById[sheetId];
  return (
    Object.hasOwn(sheet?.sequence?.tracksByObject ?? {}, key) ||
    Object.hasOwn(sheet?.staticOverrides.byObject ?? {}, key)
  );
}
/** Rig targets animate one channel: a bone its rotation, an IK control its position. */
/** The clips a placed child can play, for the animation channel. */
export type ClipsOf = (
  instanceId: string,
) => readonly { id: string; name: string }[];
export function registerClipTargets(
  timeline: Timeline411,
  clip: AnimationClip,
  resolve?: (id: string) => Transform | undefined,
  clipsOf?: ClipsOf,
) {
  for (const binding of clip.targets) {
    if (!hasTimelineObject(timeline, clip.sheetId, binding.objectKey)) continue;
    if (binding.target.kind === "root" || binding.target.occurrenceIds.length)
      throw new Error(
        "This editor currently supports direct instance transform targets.",
      );
    if (binding.target.kind !== "node") {
      registerTransformObject(
        timeline,
        clip.sheetId,
        binding.objectKey,
        binding.rest ?? identityTransform(),
        undefined,
        [binding.target.kind === "bone" ? "rotation" : "position"],
      );
      continue;
    }
    const id = binding.target.id;
    registerTransformObject(
      timeline,
      clip.sheetId,
      binding.objectKey,
      binding.rest ?? identityTransform(),
      () => resolve?.(id) ?? binding.rest ?? identityTransform(),
      undefined,
      clipsOf?.(id) ?? [],
    );
  }
}
export function createInstanceTimeline(
  clip: AnimationClip,
  resolve?: (id: string) => Transform | undefined,
  clipsOf?: ClipsOf,
) {
  const timeline = new Timeline411(clip.timeline, { id: clip.id });
  try {
    validateInstanceTimeline(clip, timeline.document);
    registerClipTargets(timeline, clip, resolve, clipsOf);
    return timeline;
  } catch (error) {
    timeline.dispose();
    throw error;
  }
}
/** Add only the reference. Channels are activated through the Timeline411 property catalog. */
export function addInstanceToTimeline(
  timeline: Timeline411,
  clip: AnimationClip,
  instance: AssetInstance,
  resolve?: (id: string) => Transform | undefined,
  clipsOf?: ClipsOf,
): AnimationClip {
  const target = { kind: "node" as const, occurrenceIds: [], id: instance.id };
  const existing = clip.targets.find(
    (b) => targetKey(b.target) === targetKey(target),
  );
  if (existing && hasTimelineObject(timeline, clip.sheetId, existing.objectKey))
    return clip;
  let key = existing?.objectKey ?? "instance-" + instance.id;
  if (!existing)
    while (
      clip.targets.some((b) => b.objectKey === key) ||
      hasTimelineObject(timeline, clip.sheetId, key)
    )
      key += "-target";
  const rest = transformSchema.parse(instance.transform);
  const next = {
    ...clip,
    targets: existing
      ? clip.targets
      : [...clip.targets, { objectKey: key, target, rest }],
  };
  timeline.store.transaction("Add instance to animation", (tx) => {
    tx.ensureObject({ sheetId: clip.sheetId, objectKey: key });
  });
  registerClipTargets(timeline, next, resolve, clipsOf);
  return next;
}
export function instanceClipSnapshot(
  clip: AnimationClip,
  timeline: Timeline411,
): AnimationClip {
  const next = {
    ...clip,
    targets: clip.targets.filter((b) =>
      hasTimelineObject(timeline, clip.sheetId, b.objectKey),
    ),
    timeline: timeline.serialize() as unknown as AnimationClip["timeline"],
  };
  validateInstanceTimeline(next, timeline.document);
  return next;
}
export function validateInstanceTimeline(
  clip: AnimationClip,
  document: TimelineDocument,
) {
  // The timeline's own event track (cues with a label) is not a target.
  const bound = new Set([
    ...clip.targets.map((b) => b.objectKey),
    timelineEventsObjectKey,
  ]);
  const sheet = document.sheetsById[clip.sheetId];
  if (!sheet) throw new Error("Missing instance animation sheet.");
  for (const key of Object.keys(sheet.staticOverrides.byObject))
    if (!bound.has(key))
      throw new Error("Animation object has no instance binding.");
  for (const [key, object] of Object.entries(
    sheet.sequence?.tracksByObject ?? {},
  )) {
    if (!bound.has(key))
      throw new Error("Animation object has no instance binding.");
    if (key === timelineEventsObjectKey) {
      for (const track of Object.values(object.trackData))
        for (const frame of track.keyframes)
          if (typeof frame.value !== "string")
            throw new Error("Invalid timeline event.");
      continue;
    }
    for (const [encoded, id] of Object.entries(object.trackIdByPropPath)) {
      const path = JSON.parse(encoded);
      if (path.length === 1 && path[0] === ANIMATION_CHANNEL) {
        for (const frame of object.trackData[id].keyframes)
          if (typeof frame.value !== "string" || !frame.value)
            throw new Error("Invalid animation channel value.");
        continue;
      }
      const quaternion = path.length === 1 && path[0] === "rotation";
      if (
        !quaternion &&
        !(
          path.length === 2 &&
          ["position", "scale"].includes(path[0]) &&
          ["x", "y", "z"].includes(path[1])
        )
      )
        throw new Error("Unsupported instance animation channel.");
      for (const frame of object.trackData[id].keyframes)
        if (
          quaternion
            ? !timelineTypes.quaternion().sanitize(frame.value)
            : typeof frame.value !== "number" ||
              !Number.isFinite(frame.value) ||
              (path[0] === "scale" && Math.abs(frame.value) <= 1e-9)
        )
          throw new Error("Invalid instance animation value.");
    }
  }
}
export function sampleInstanceTimeline(
  timeline: Timeline411,
  clip: AnimationClip,
  resolve?: (id: string) => Transform | undefined,
): InstancePose[] {
  const evaluated = timeline.evaluate(
    clip.sheetId,
    timeline.player.position,
  ).objects;
  return clip.targets
    .filter(
      (b) =>
        // Bone and control targets are sampled as a rig pose instead.
        b.target.kind !== "bone" &&
        b.target.kind !== "control" &&
        hasTimelineObject(timeline, clip.sheetId, b.objectKey) &&
        (["position", "rotation", "scale"] as const).some((channel) =>
          hasTransformChannel(timeline, clip.sheetId, b.objectKey, channel),
        ),
    )
    .map((binding) => {
      if (binding.target.kind !== "node" || binding.target.occurrenceIds.length)
        throw new Error("Unsupported instance target.");
      const value = evaluated[binding.objectKey],
        rest =
          resolve?.(binding.target.id) ?? binding.rest ?? identityTransform();
      const read = (key: keyof Transform) => {
        if (
          !hasTransformChannel(timeline, clip.sheetId, binding.objectKey, key)
        )
          return rest[key];
        const item = value?.[key] as SerializableMap | undefined;
        return (
          key === "rotation" ? ["x", "y", "z", "w"] : ["x", "y", "z"]
        ).map((axis, i) => Number(item?.[axis] ?? rest[key][i]));
      };
      return {
        instanceId: binding.target.id,
        transform: transformSchema.parse({
          position: read("position"),
          rotation: read("rotation"),
          scale: read("scale"),
        }),
      };
    });
}
