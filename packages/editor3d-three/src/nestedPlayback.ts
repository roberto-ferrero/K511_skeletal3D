import {
  NO_CLIP,
  clipChildSchedules,
  assetClipOptions,
  scheduleLocalTime,
  type AnimationClip,
  type AssetDefinition,
  type ClipSchedule,
  type ImportedClip,
  type Transform,
} from "@k511/core";
import type { Timeline411 } from "@tmog/timeline411/core";
import type { ImportedNodePose } from "./importedAnimation";
import { createClipTimeline, sampleClip } from "./importedClip";
import { createInstanceTimeline, sampleInstanceTimeline } from "./instanceClip";
import { hasRigPose, sampleRigTimeline } from "./rigClip";
import type { RigPose } from "./rigMath";

/** One occurrence posed by a scheduled child clip. `path` are nested node IDs. */
export type NestedPose = { instanceId: string; path: string[] } & (
  | { kind: "source"; index: number; time: number }
  | { kind: "imported"; poses: ImportedNodePose[] }
  | { kind: "nodes"; poses: { id: string; transform: Transform }[] }
  | { kind: "rig"; pose: RigPose }
);
type Child = { id: string; assetId: string };
const MAX_DEPTH = 16;

/**
 * Derives the pose of scheduled child clips from the parent time. Evaluation
 * is a pure function of that time: it keeps no playback state, so a direct
 * seek and continuous playback produce the same result.
 */
export class NestedPlayback {
  private timelines = new Map<string, Timeline411>();
  private assets: Map<string, AssetDefinition>;
  constructor(assets: readonly AssetDefinition[]) {
    this.assets = new Map(assets.map((asset) => [asset.id, asset]));
  }
  private timeline<T extends AnimationClip | ImportedClip>(
    asset: AssetDefinition,
    clip: T,
    create: (clip: T) => Timeline411,
  ) {
    const key = asset.id + ":" + clip.id;
    let timeline = this.timelines.get(key);
    if (!timeline) this.timelines.set(key, (timeline = create(clip)));
    return timeline;
  }
  /**
   * `children` are the direct children of the scope that owns the schedules;
   * `locate` maps one of them to its occurrence in the render tree.
   */
  evaluate(
    schedules: readonly ClipSchedule[],
    time: number,
    children: readonly Child[],
    locate: (child: Child) => { instanceId: string; path: string[] } = (
      child,
    ) => ({ instanceId: child.id, path: [] }),
    depth = 0,
  ): NestedPose[] {
    const out: NestedPose[] = [];
    if (depth > MAX_DEPTH) return out;
    // A later schedule on the same child wins once it has started.
    const active = new Map<string, { schedule: ClipSchedule; local: number }>();
    // Children told to play nothing: they also skip their default clip.
    const stopped = new Set<string>();
    for (const schedule of schedules) {
      const child = children.find((c) => c.id === schedule.instanceId),
        asset = child && this.assets.get(child.assetId);
      if (!asset) continue;
      if (schedule.clipId === NO_CLIP) {
        if (time >= schedule.start) {
          active.delete(schedule.instanceId);
          stopped.add(schedule.instanceId);
        }
        continue;
      }
      const option = assetClipOptions(asset).find(
        (clip) => clip.id === schedule.clipId,
      );
      if (!option) continue;
      const local = scheduleLocalTime(schedule, time, option.duration);
      if (local !== null) {
        active.set(schedule.instanceId, { schedule, local });
        stopped.delete(schedule.instanceId);
      }
    }
    // A child nobody is driving loops its default clip, like an idle.
    for (const child of children) {
      if (active.has(child.id) || stopped.has(child.id)) continue;
      const asset = this.assets.get(child.assetId);
      if (asset?.kind !== "assembly" || !asset.defaultClipId) continue;
      const option = assetClipOptions(asset).find(
        (clip) => clip.id === asset.defaultClipId,
      );
      if (!option) continue;
      const schedule = {
        id: "default",
        instanceId: child.id,
        clipId: option.id,
        start: 0,
        speed: 1,
        loop: true,
      };
      active.set(child.id, {
        schedule,
        local: scheduleLocalTime(schedule, Math.max(0, time), option.duration)!,
      });
    }
    for (const child of children) {
      const asset = this.assets.get(child.assetId),
        at = locate(child),
        entry = active.get(child.id);
      if (!asset) continue;
      if (entry)
        out.push(
          ...this.clipPoses(
            asset,
            entry.schedule.clipId,
            entry.local,
            at,
            depth,
          ),
        );
      else if (asset.kind === "assembly" && !asset.importedModel)
        // Nothing drives this child, but its own children may have defaults.
        out.push(
          ...this.evaluate(
            [],
            time,
            asset.nodes.map((node) => ({ id: node.id, assetId: node.assetId })),
            (node) => ({
              instanceId: at.instanceId,
              path: [...at.path, node.id],
            }),
            depth + 1,
          ),
        );
    }
    return out;
  }
  /** The poses one clip of `asset` gives its occurrence `at` at `local` time. */
  clipPoses(
    asset: AssetDefinition,
    clipId: string,
    local: number,
    at: { instanceId: string; path: string[] },
    depth = 0,
  ): NestedPose[] {
    const out: NestedPose[] = [];
    if (asset.kind !== "assembly" || depth > MAX_DEPTH) return out;
    if (asset.importedModel) {
      const edited = asset.importedClips?.find((clip) => clip.id === clipId);
      if (edited) {
        const timeline = this.timeline(asset, edited, createClipTimeline);
        out.push({
          ...at,
          kind: "imported",
          poses: sampleClip(timeline, edited, local),
        });
      } else {
        const match = /^glb-clip-(\d+)$/.exec(clipId);
        if (match)
          out.push({
            ...at,
            kind: "source",
            index: Number(match[1]),
            time: local,
          });
      }
      return out;
    }
    const clip = asset.clips.find((item) => item.id === clipId);
    if (!clip) return out;
    const rest = (id: string) =>
      asset.nodes.find((node) => node.id === id)?.transform;
    const timeline = this.timeline(asset, clip, (value) =>
      createInstanceTimeline(value, rest),
    );
    timeline.getPlayer(clip.sheetId).seek(local);
    const nodes = sampleInstanceTimeline(timeline, clip, rest).map((pose) => ({
      id: pose.instanceId,
      transform: pose.transform,
    }));
    if (nodes.length) out.push({ ...at, kind: "nodes", poses: nodes });
    if (asset.rig) {
      const pose = sampleRigTimeline(timeline, clip, local);
      if (hasRigPose(pose)) out.push({ ...at, kind: "rig", pose });
    }
    out.push(
      ...this.evaluate(
        clipChildSchedules(clip),
        local,
        asset.nodes.map((node) => ({ id: node.id, assetId: node.assetId })),
        (node) => ({ instanceId: at.instanceId, path: [...at.path, node.id] }),
        depth + 1,
      ),
    );
    return out;
  }
  dispose() {
    for (const timeline of this.timelines.values()) timeline.dispose();
    this.timelines.clear();
  }
}
