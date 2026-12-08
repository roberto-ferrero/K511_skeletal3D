import type { AnimationClip, ClipSchedule } from "./model";
import { clipDuration } from "./clipSchedules";

/**
 * A child's clips are played from an "animation" channel of its object in
 * the parent clip: each keyframe names the clip that starts at its time and
 * plays until the next keyframe. The value NO_CLIP stops it.
 */
export const ANIMATION_CHANNEL = "animation";
export const NO_CLIP = "none";
const PATH = JSON.stringify([ANIMATION_CHANNEL]);

type Sheet = {
  staticOverrides?: { byObject?: Record<string, Record<string, unknown>> };
  sequence?: {
    tracksByObject?: Record<
      string,
      {
        trackIdByPropPath: Record<string, string>;
        trackData: Record<
          string,
          { keyframes: { id: string; position: number; value: unknown }[] }
        >;
      }
    >;
  };
};
type Document = { sheetsById: Record<string, unknown> };

/**
 * The schedules an animation channel describes, in time order. A clip
 * repeats until the next keyframe; NO_CLIP marks where a clip stops.
 */
export function animationTrackSchedules(
  clip: Pick<AnimationClip, "sheetId" | "targets">,
  document: Document = (clip as AnimationClip).timeline,
): ClipSchedule[] {
  const sheet = document.sheetsById[clip.sheetId] as Sheet | undefined;
  const out: ClipSchedule[] = [];
  for (const binding of clip.targets) {
    const target = binding.target;
    if (target.kind !== "node" || target.occurrenceIds.length) continue;
    const object = sheet?.sequence?.tracksByObject?.[binding.objectKey],
      trackId = object?.trackIdByPropPath[PATH];
    const keys = trackId
      ? [...(object!.trackData[trackId]?.keyframes ?? [])].sort(
          (a, b) => a.position - b.position,
        )
      : [];
    if (!keys.length) {
      // Activated but never keyed: a constant choice from the start.
      const value =
        sheet?.staticOverrides?.byObject?.[binding.objectKey]?.[
          ANIMATION_CHANNEL
        ];
      if (typeof value === "string" && value !== NO_CLIP)
        out.push(schedule(binding.objectKey, target.id, value, 0, 0));
      continue;
    }
    keys.forEach((key, index) => {
      if (typeof key.value !== "string") return;
      out.push(
        schedule(binding.objectKey, target.id, key.value, key.position, index),
      );
    });
  }
  return out.sort((a, b) => a.start - b.start);
}
function schedule(
  objectKey: string,
  instanceId: string,
  clipId: string,
  start: number,
  index: number,
): ClipSchedule {
  return {
    id: objectKey + ":" + index,
    instanceId,
    clipId,
    start,
    speed: 1,
    loop: true,
  };
}
/** Everything a clip asks its children to play: channel keys and any legacy rows. */
export function clipChildSchedules(
  clip: AnimationClip,
  document: Document = clip.timeline,
): ClipSchedule[] {
  return [
    ...(clip.schedules ?? []),
    ...animationTrackSchedules(clip, document),
  ];
}

/**
 * Rewrites the older "child animation" rows as keyframes of the animation
 * channel, so one timeline holds everything. A non-looping row also gets a
 * NO_CLIP key where it ends. Rows at a speed other than 1 keep their start
 * but play at normal speed.
 */
export function migrateClipSchedules(
  clip: AnimationClip,
  durationOf: (instanceId: string, clipId: string) => number | undefined,
): AnimationClip {
  if (!clip.schedules?.length) return clip;
  const next = JSON.parse(JSON.stringify(clip)) as AnimationClip;
  const sheet = next.timeline.sheetsById[next.sheetId] as Sheet & {
    staticOverrides: { byObject: Record<string, Record<string, unknown>> };
  };
  sheet.sequence ??= {
    tracksByObject: {},
  } as unknown as NonNullable<Sheet["sequence"]>;
  const tracks = (sheet.sequence!.tracksByObject ??= {});
  let id = 0;
  for (const row of clip.schedules) {
    let binding = next.targets.find(
      (b) =>
        b.target.kind === "node" &&
        !b.target.occurrenceIds.length &&
        b.target.id === row.instanceId,
    );
    if (!binding) {
      let key = "instance-" + row.instanceId;
      while (next.targets.some((b) => b.objectKey === key)) key += "-target";
      binding = {
        objectKey: key,
        target: { kind: "node", occurrenceIds: [], id: row.instanceId },
      };
      next.targets.push(binding);
    }
    sheet.staticOverrides.byObject[binding.objectKey] ??= {};
    const object = (tracks[binding.objectKey] ??= {
      trackIdByPropPath: {},
      trackData: {},
    });
    const trackId = (object.trackIdByPropPath[PATH] ??=
      binding.objectKey + "-animation");
    const keyframes = (object.trackData[trackId] ??= {
      type: "BasicKeyframedTrack",
      keyframes: [],
    } as never).keyframes;
    const put = (position: number, value: string) => {
      const at = keyframes.findIndex(
        (k) => Math.abs(k.position - position) < 1e-6,
      );
      const frame = {
        id: "migrated-" + ++id,
        position,
        value,
        connectedRight: true,
        type: "hold",
        handles: [0, 0, 1, 1],
        ...(position === 0 ? { initial: true } : {}),
      };
      if (at >= 0) keyframes[at] = frame;
      else keyframes.push(frame);
    };
    put(row.start, row.clipId);
    const length = durationOf(row.instanceId, row.clipId);
    if (!row.loop && length !== undefined)
      put(
        Math.min(clipDuration(clip), row.start + length / row.speed),
        NO_CLIP,
      );
  }
  for (const object of Object.values(tracks))
    for (const track of Object.values(object.trackData))
      track.keyframes.sort((a, b) => a.position - b.position);
  delete next.schedules;
  return next;
}
