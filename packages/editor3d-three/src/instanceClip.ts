import {
  registerTransformObject,
  hasTransformChannel,
} from "./transformChannels";
import { mergeAxisTracks } from "./vectorTracks";
import {
  ANIMATION_CHANNEL,
  NO_PATH,
  PATH_CHANNEL,
  PATH_FORWARD_AXES,
  PATH_FORWARD_CHANNEL,
  PATH_PROGRESS_CHANNEL,
  PathSampler,
  followPath,
  type PathAsset,
  type PathForwardAxis,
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
/** Paths placed next to an object, which it can follow. */
export type PathsOf = (
  instanceId: string,
) => readonly { id: string; name: string }[];
/** A placed path: its curve and where it stands. */
export type PathResolver = (
  instanceId: string,
) => { asset: PathAsset; transform: Transform } | undefined;
export function registerClipTargets(
  timeline: Timeline411,
  clip: AnimationClip,
  resolve?: (id: string) => Transform | undefined,
  clipsOf?: ClipsOf,
  pathsOf?: PathsOf,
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
      pathsOf?.(id) ?? [],
    );
  }
}
export function createInstanceTimeline(
  clip: AnimationClip,
  resolve?: (id: string) => Transform | undefined,
  clipsOf?: ClipsOf,
  pathsOf?: PathsOf,
) {
  const timeline = new Timeline411(
    mergeAxisTracks(clip.timeline as unknown as TimelineDocument),
    { id: clip.id },
  );
  try {
    validateInstanceTimeline(clip, timeline.document);
    registerClipTargets(timeline, clip, resolve, clipsOf, pathsOf);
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
  pathsOf?: PathsOf,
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
  registerClipTargets(timeline, next, resolve, clipsOf, pathsOf);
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
      if (path.length === 1 && path[0] === PATH_CHANNEL) {
        for (const frame of object.trackData[id].keyframes)
          if (typeof frame.value !== "string" || !frame.value)
            throw new Error("Invalid path channel value.");
        continue;
      }
      if (path.length === 1 && path[0] === PATH_PROGRESS_CHANNEL) {
        for (const frame of object.trackData[id].keyframes)
          if (typeof frame.value !== "number" || !Number.isFinite(frame.value))
            throw new Error("Invalid path progress value.");
        continue;
      }
      if (path.length === 1 && path[0] === PATH_FORWARD_CHANNEL) {
        for (const frame of object.trackData[id].keyframes)
          if (!PATH_FORWARD_AXES.includes(frame.value as PathForwardAxis))
            throw new Error("Invalid path axis value.");
        continue;
      }
      if (path.length === 1 && path[0] === ANIMATION_CHANNEL) {
        for (const frame of object.trackData[id].keyframes)
          if (typeof frame.value !== "string" || !frame.value)
            throw new Error("Invalid animation channel value.");
        continue;
      }
      if (
        path.length !== 1 ||
        !["position", "rotation", "scale"].includes(path[0])
      )
        throw new Error("Unsupported instance animation channel.");
      for (const frame of object.trackData[id].keyframes) {
        const vector =
          path[0] === "rotation"
            ? undefined
            : timelineTypes.vector3().sanitize(frame.value);
        if (
          path[0] === "rotation"
            ? !timelineTypes.quaternion().sanitize(frame.value)
            : !vector ||
              (path[0] === "scale" &&
                [vector.x, vector.y, vector.z].some((v) => Math.abs(v) <= 1e-9))
        )
          throw new Error("Invalid instance animation value.");
      }
    }
  }
}
export function sampleInstanceTimeline(
  timeline: Timeline411,
  clip: AnimationClip,
  resolve?: (id: string) => Transform | undefined,
  paths?: PathResolver,
): InstancePose[] {
  const samplers = new Map<string, PathSampler>();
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
        (["position", "rotation", "scale", PATH_CHANNEL] as const).some(
          (channel) =>
            hasTransformChannel(
              timeline,
              clip.sheetId,
              b.objectKey,
              channel as keyof Transform,
            ),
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
      const has = (key: string) =>
        hasTransformChannel(
          timeline,
          clip.sheetId,
          binding.objectKey,
          key as keyof Transform,
        );
      const pathId = has(PATH_CHANNEL) ? value?.[PATH_CHANNEL] : undefined;
      const placed =
        typeof pathId === "string" && pathId !== NO_PATH
          ? paths?.(pathId)
          : undefined;
      if (placed) {
        let sampler = samplers.get(pathId as string);
        if (!sampler)
          samplers.set(
            pathId as string,
            (sampler = new PathSampler(placed.asset)),
          );
        const progress = Number(value?.[PATH_PROGRESS_CHANNEL] ?? 0);
        const forward = String(value?.[PATH_FORWARD_CHANNEL] ?? "+Z");
        // On a path, the object's own keys are an offset in the path's frame.
        return {
          instanceId: binding.target.id,
          transform: transformSchema.parse(
            followPath(
              placed.asset,
              placed.transform,
              Number.isFinite(progress) ? progress : 0,
              (PATH_FORWARD_AXES as readonly string[]).includes(forward)
                ? (forward as PathForwardAxis)
                : "+Z",
              {
                position: has("position")
                  ? (read("position") as [number, number, number])
                  : null,
                rotation: has("rotation")
                  ? (read("rotation") as [number, number, number, number])
                  : null,
              },
              read("scale") as [number, number, number],
              sampler,
            ),
          ),
        };
      }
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
const KEY_TIME = 1e-6;
const TRANSFORM_CHANNELS = ["position", "rotation", "scale"] as const;
/** Keyframes of an instance's transform tracks at the playhead (or `time`). */
export function instanceKeyedAt(
  timeline: Timeline411,
  clip: AnimationClip,
  instanceId: string,
  time = timeline.getPlayer(clip.sheetId).position,
): (keyof Transform)[] {
  const key = instanceObjectKey(clip, instanceId);
  const object = key
    ? timeline.document.sheetsById[clip.sheetId]?.sequence?.tracksByObject[key]
    : undefined;
  if (!object) return [];
  return TRANSFORM_CHANNELS.filter((channel) => {
    const id = object.trackIdByPropPath[JSON.stringify([channel])];
    return Boolean(
      id &&
        object.trackData[id]?.keyframes.some(
          (k) => Math.abs(k.position - time) < KEY_TIME,
        ),
    );
  });
}
/**
 * Writes a transform into the instance's keyframes at the playhead, in one
 * undo step: each channel gets its key there updated, or a new one when its
 * track has none at this time. A channel without a track gets one, starting
 * from the instance's rest value.
 */
export function keyInstanceTransform(
  timeline: Timeline411,
  clip: AnimationClip,
  instanceId: string,
  channels: readonly (keyof Transform)[],
  transform: Transform,
  rest: Transform,
  label = "Key transform",
) {
  const key = instanceObjectKey(clip, instanceId);
  if (!key) throw new Error("The instance is not in this animation.");
  const time = timeline.getPlayer(clip.sheetId).position;
  const value = (t: Transform, channel: keyof Transform) => {
    const [x, y, z, w] = t[channel];
    return channel === "rotation" ? { x, y, z, w } : { x, y, z };
  };
  const frame = {
    connectedRight: true,
    type: "bezier" as const,
    handles: [0, 0, 1, 1] as [number, number, number, number],
  };
  timeline.store.transaction(label, (tx) => {
    for (const channel of channels) {
      const address = {
        sheetId: clip.sheetId,
        objectKey: key,
        path: [channel],
      };
      const before =
        timeline.document.sheetsById[clip.sheetId].sequence?.tracksByObject[
          key
        ];
      const previousId = before?.trackIdByPropPath[JSON.stringify([channel])];
      const trackId = tx.sequenceProperty(address);
      if (!previousId && time > 0)
        tx.addKeyframe(
          { ...address, trackId },
          {
            position: 0,
            value: value(rest, channel),
            initial: true,
            ...frame,
          },
        );
      const existing = previousId
        ? before!.trackData[previousId].keyframes.find(
            (k) => Math.abs(k.position - time) < KEY_TIME,
          )
        : undefined;
      if (existing)
        tx.updateKeyframe(
          { ...address, trackId, keyframeId: existing.id },
          { value: value(transform, channel) },
        );
      else
        tx.addKeyframe(
          { ...address, trackId },
          {
            position: time,
            value: value(transform, channel),
            ...(time === 0 ? { initial: true } : {}),
            ...frame,
          },
        );
    }
  });
}
/** Whether an instance has a path channel in the clip: its place comes from the path. */
export function followsPath(
  timeline: Timeline411,
  clip: AnimationClip,
  instanceId: string,
) {
  const key = instanceObjectKey(clip, instanceId);
  return Boolean(
    key &&
      hasTransformChannel(
        timeline,
        clip.sheetId,
        key,
        PATH_CHANNEL as keyof Transform,
      ),
  );
}
