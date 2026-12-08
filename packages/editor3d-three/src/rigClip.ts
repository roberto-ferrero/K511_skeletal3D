import {
  identityTransform,
  type AnimationClip,
  type Rig,
  type Transform,
} from "@k511/core";
import {
  timelineTypes,
  type SerializableMap,
  type Timeline411,
} from "@tmog/timeline411/core";
import { hasTimelineObject, registerClipTargets } from "./instanceClip";
import { emptyRigPose, type RigPose, type RigSelection } from "./rigMath";
import { hasTransformChannel } from "./transformChannels";

/** Bones owned by an IK chain are solved, so their rotation cannot be keyed. */
export function ikOwnedBones(rig: Rig): Set<string> {
  return new Set(
    rig.chains
      .filter((chain) => chain.mode === "ik")
      .flatMap((chain) => [chain.rootBoneId, chain.midBoneId]),
  );
}
/** What Insert Pose records: every FK bone and every IK control. */
export function keyableRigTargets(rig: Rig): RigSelection[] {
  const owned = ikOwnedBones(rig);
  return [
    ...rig.bones
      .filter((bone) => !owned.has(bone.id))
      .map((bone) => ({ kind: "bone" as const, id: bone.id })),
    ...rig.controls.map((control) => ({
      kind: "control" as const,
      id: control.id,
    })),
  ];
}
export function rigObjectKey(
  clip: AnimationClip,
  selection: RigSelection,
): string | undefined {
  return clip.targets.find(
    (b) =>
      b.target.kind === selection.kind &&
      b.target.occurrenceIds.length === 0 &&
      b.target.id === selection.id,
  )?.objectKey;
}
function check(rig: Rig, selection: RigSelection) {
  if (selection.kind === "bone") {
    if (!rig.bones.some((bone) => bone.id === selection.id))
      throw new Error("rig.missingTarget");
    if (ikOwnedBones(rig).has(selection.id)) throw new Error("rig.ikOwned");
  } else if (!rig.controls.some((control) => control.id === selection.id))
    throw new Error("rig.missingTarget");
}
/** A bone track stores the rotation applied after rest; a control track its position. */
function restOf(rig: Rig, selection: RigSelection): Transform {
  return selection.kind === "bone"
    ? identityTransform()
    : {
        ...identityTransform(),
        position: rig.controls.find((c) => c.id === selection.id)!.transform
          .position,
      };
}
function withTarget(
  timeline: Timeline411,
  clip: AnimationClip,
  rig: Rig,
  selection: RigSelection,
) {
  check(rig, selection);
  const existing = rigObjectKey(clip, selection);
  if (existing) return { clip, key: existing };
  let key = selection.kind + "-" + selection.id;
  while (
    clip.targets.some((b) => b.objectKey === key) ||
    hasTimelineObject(timeline, clip.sheetId, key)
  )
    key += "-target";
  return {
    key,
    clip: {
      ...clip,
      targets: [
        ...clip.targets,
        {
          objectKey: key,
          target: { ...selection, occurrenceIds: [] },
          rest: restOf(rig, selection),
        },
      ],
    },
  };
}
/** Adds the reference only, like instances: its channel is activated or keyed afterwards. */
export function addRigTargetToTimeline(
  timeline: Timeline411,
  clip: AnimationClip,
  rig: Rig,
  selection: RigSelection,
): AnimationClip {
  const next = withTarget(timeline, clip, rig, selection);
  if (hasTimelineObject(timeline, clip.sheetId, next.key)) return next.clip;
  timeline.store.transaction("Add rig target to animation", (tx) => {
    tx.ensureObject({ sheetId: clip.sheetId, objectKey: next.key });
  });
  registerClipTargets(timeline, next.clip);
  return next.clip;
}
const vector = (v: readonly number[]) => ({ x: v[0], y: v[1], z: v[2] });
/**
 * Records the posed value of each target at the playhead as ONE undoable
 * step. A first key away from time 0 also pins the rest value at 0, so the
 * motion starts from rest instead of holding the new pose backwards.
 */
export function keyRigTargets(
  timeline: Timeline411,
  input: AnimationClip,
  rig: Rig,
  pose: RigPose,
  selections: readonly RigSelection[],
): AnimationClip {
  let clip = input;
  const time = timeline.getPlayer(clip.sheetId).position;
  const items = selections.map((selection) => {
    const next = withTarget(timeline, clip, rig, selection);
    clip = next.clip;
    const rest = restOf(rig, selection);
    return selection.kind === "bone"
      ? {
          key: next.key,
          paths: [
            {
              path: ["rotation"],
              value: (([x, y, z, w]) => ({ x, y, z, w }))(
                pose.rotations[selection.id] ?? rest.rotation,
              ),
              rest: { ...vector(rest.rotation), w: rest.rotation[3] },
            },
          ],
        }
      : {
          key: next.key,
          paths: (["x", "y", "z"] as const).map((axis, i) => ({
            path: ["position", axis],
            value: (pose.controls[selection.id] ?? rest.position)[i]!,
            rest: rest.position[i]!,
          })),
        };
  });
  timeline.store.transaction("Key rig pose", (tx) => {
    for (const item of items) {
      tx.ensureObject({ sheetId: clip.sheetId, objectKey: item.key });
      for (const entry of item.paths) {
        const address = {
          sheetId: clip.sheetId,
          objectKey: item.key,
          path: entry.path,
        };
        const before =
          timeline.document.sheetsById[clip.sheetId].sequence?.tracksByObject[
            item.key
          ];
        const previousId =
          before?.trackIdByPropPath[JSON.stringify(entry.path)];
        const trackId = tx.sequenceProperty(address);
        const frame = {
          connectedRight: true,
          type: "bezier" as const,
          handles: [0, 0, 1, 1] as [number, number, number, number],
        };
        if (!previousId && time > 0)
          tx.addKeyframe(
            { ...address, trackId },
            { position: 0, value: entry.rest, initial: true, ...frame },
          );
        const existing = previousId
          ? before!.trackData[previousId].keyframes.find(
              (k) => Math.abs(k.position - time) < 1e-6,
            )
          : undefined;
        if (existing)
          tx.updateKeyframe(
            { ...address, trackId, keyframeId: existing.id },
            { value: entry.value },
          );
        else
          tx.addKeyframe(
            { ...address, trackId },
            {
              position: time,
              value: entry.value,
              ...(time === 0 ? { initial: true } : {}),
              ...frame,
            },
          );
      }
    }
  });
  registerClipTargets(timeline, clip);
  return clip;
}
/** The animated part of a rig pose at `time`; targets without tracks are absent. */
export function sampleRigTimeline(
  timeline: Timeline411,
  clip: AnimationClip,
  time = timeline.getPlayer(clip.sheetId).position,
): RigPose {
  const pose = emptyRigPose();
  let values: Record<string, SerializableMap | undefined> | undefined;
  for (const binding of clip.targets) {
    const target = binding.target;
    if (
      (target.kind !== "bone" && target.kind !== "control") ||
      target.occurrenceIds.length ||
      !hasTimelineObject(timeline, clip.sheetId, binding.objectKey)
    )
      continue;
    const channel = target.kind === "bone" ? "rotation" : "position";
    if (
      !hasTransformChannel(timeline, clip.sheetId, binding.objectKey, channel)
    )
      continue;
    values ??= timeline.evaluate(clip.sheetId, time).objects as Record<
      string,
      SerializableMap | undefined
    >;
    const value = values[binding.objectKey]?.[channel];
    if (target.kind === "bone") {
      const q = timelineTypes.quaternion().sanitize(value);
      if (q) pose.rotations[target.id] = [q.x, q.y, q.z, q.w];
    } else {
      const rest = binding.rest?.position ?? [0, 0, 0];
      const v = value as SerializableMap | undefined;
      pose.controls[target.id] = (["x", "y", "z"] as const).map((axis, i) =>
        typeof v?.[axis] === "number" ? (v[axis] as number) : rest[i]!,
      ) as [number, number, number];
    }
  }
  return pose;
}
export const hasRigPose = (pose: RigPose) =>
  Object.keys(pose.rotations).length + Object.keys(pose.controls).length > 0;
