import { describe, expect, it } from "vitest";
import { Quaternion, Vector3 } from "three";
import {
  assemblyPlacement,
  createProject,
  emptyAnimation,
  parseProject,
  serializeProject,
  type AnimationClip,
  type AssemblyAsset,
} from "@k511/core";
import {
  addRigTargetToTimeline,
  createInstanceTimeline,
  emptyRigPose,
  hasRigPose,
  instanceClipSnapshot,
  keyableRigTargets,
  keyRigTargets,
  NestedPlayback,
  rigObjectKey,
  sampleInstanceTimeline,
  sampleRigTimeline,
  SceneGraph,
} from "@k511/three";
import { mesh } from "./fixtures";
import { arm } from "./rigFixture";

const quarter = new Quaternion()
  .setFromAxisAngle(new Vector3(0, 0, 1), Math.PI / 2)
  .toArray() as [number, number, number, number];
function fkArm(): AssemblyAsset {
  const asset = arm();
  asset.rig!.chains[0]!.mode = "fk";
  return asset;
}
const empty = (asset: AssemblyAsset) =>
  emptyAnimation(asset, "bend", "Bend") as AnimationClip;

describe("authored rig animation", () => {
  it("adds a bone reference without tracks and rejects IK-owned bones", () => {
    const asset = fkArm(),
      clip = empty(asset),
      timeline = createInstanceTimeline(clip);
    const next = addRigTargetToTimeline(timeline, clip, asset.rig!, {
      kind: "bone",
      id: "mid",
    });
    expect(next.targets).toEqual([
      {
        objectKey: "bone-mid",
        target: { kind: "bone", occurrenceIds: [], id: "mid" },
        rest: expect.objectContaining({ rotation: [0, 0, 0, 1] }),
      },
    ]);
    expect(hasRigPose(sampleRigTimeline(timeline, next))).toBe(false);
    expect(
      addRigTargetToTimeline(timeline, next, asset.rig!, {
        kind: "bone",
        id: "mid",
      }),
    ).toBe(next);
    const ik = arm();
    expect(() =>
      addRigTargetToTimeline(timeline, next, ik.rig!, {
        kind: "bone",
        id: "mid",
      }),
    ).toThrow("rig.ikOwned");
    expect(keyableRigTargets(ik.rig!)).toEqual([
      { kind: "control", id: "goal" },
      { kind: "control", id: "pole" },
    ]);
    timeline.dispose();
  });

  it("keys a posed bone from rest, interpolates, updates in place and round-trips", () => {
    const asset = fkArm(),
      timeline = createInstanceTimeline(empty(asset));
    timeline.player.seek(1);
    const pose = { ...emptyRigPose(), rotations: { mid: quarter } };
    let clip = keyRigTargets(timeline, empty(asset), asset.rig!, pose, [
      { kind: "bone", id: "mid" },
    ]);
    const key = rigObjectKey(clip, { kind: "bone", id: "mid" })!;
    const track = () => {
      const object =
        timeline.document.sheetsById.clip.sequence!.tracksByObject[key];
      return object.trackData[object.trackIdByPropPath['["rotation"]']]
        .keyframes;
    };
    // The first key away from 0 also pins rest at 0.
    expect(track().map((k) => k.position)).toEqual([0, 1]);
    expect(sampleRigTimeline(timeline, clip, 0).rotations.mid).toEqual([
      0, 0, 0, 1,
    ]);
    const half = sampleRigTimeline(timeline, clip, 0.5).rotations.mid!;
    expect(2 * Math.acos(half[3])).toBeCloseTo(Math.PI / 4);
    // Re-keying the same instant replaces the value instead of stacking keys.
    clip = keyRigTargets(timeline, clip, asset.rig!, emptyRigPose(), [
      { kind: "bone", id: "mid" },
    ]);
    expect(track()).toHaveLength(2);
    expect(sampleRigTimeline(timeline, clip, 1).rotations.mid).toEqual([
      0, 0, 0, 1,
    ]);
    timeline.editor.history.undo();
    expect(sampleRigTimeline(timeline, clip, 1).rotations.mid![2]).toBeCloseTo(
      quarter[2],
    );
    // Rig targets are not instance poses.
    expect(sampleInstanceTimeline(timeline, clip)).toEqual([]);
    const saved = instanceClipSnapshot(clip, timeline);
    asset.clips = [saved];
    const restored = parseProject(
      JSON.parse(
        serializeProject({ ...createProject(), assets: [mesh(), asset] }),
      ),
    ).assets[1] as AssemblyAsset;
    const reopened = createInstanceTimeline(restored.clips[0]!);
    expect(
      sampleRigTimeline(reopened, restored.clips[0]!, 1).rotations.mid![2],
    ).toBeCloseTo(quarter[2]);
    reopened.dispose();
    timeline.dispose();
  });

  it("inserts a whole pose as one undoable step, including IK controls", () => {
    const asset = arm(),
      timeline = createInstanceTimeline(empty(asset));
    timeline.player.seek(0.5);
    const pose = { ...emptyRigPose(), controls: { goal: [1, 3, 0] } } as const;
    const clip = keyRigTargets(
      timeline,
      empty(asset),
      asset.rig!,
      pose as never,
      keyableRigTargets(asset.rig!),
    );
    expect(clip.targets.map((t) => t.target.kind)).toEqual([
      "control",
      "control",
    ]);
    const at = sampleRigTimeline(timeline, clip, 0.5);
    expect(at.controls.goal).toEqual([1, 3, 0]);
    // The untouched pole is recorded at its authored position.
    expect(at.controls.pole).toEqual([0, 0, 3]);
    expect(sampleRigTimeline(timeline, clip, 0).controls.goal).toEqual([
      2, 2, 0,
    ]);
    timeline.editor.history.undo();
    expect(hasRigPose(sampleRigTimeline(timeline, clip))).toBe(false);
    timeline.dispose();
  });

  it("plays a rig clip of a child from its parent and restores rest", () => {
    const asset = fkArm(),
      timeline = createInstanceTimeline(empty(asset));
    timeline.player.seek(1);
    const keyed = keyRigTargets(
      timeline,
      empty(asset),
      asset.rig!,
      { ...emptyRigPose(), rotations: { mid: quarter } },
      [{ kind: "bone", id: "mid" }],
    );
    asset.clips = [instanceClipSnapshot(keyed, timeline)];
    timeline.dispose();
    const project = {
      ...createProject(),
      assets: [mesh(), asset],
      instances: [assemblyPlacement(asset.id, "arm-1", "Arm 1")],
    };
    const graph = new SceneGraph(project),
      playback = new NestedPlayback(project.assets);
    const lower = graph.lookup({
      instanceId: "arm-1",
      address: { kind: "node", occurrenceIds: [], id: "lower" },
    })!;
    const rest = lower.position.clone();
    const poses = playback.evaluate(
      [
        {
          id: "s",
          instanceId: "arm-1",
          clipId: "bend",
          start: 0,
          speed: 1,
          loop: false,
        },
      ],
      1,
      project.instances,
    );
    expect(poses).toEqual([
      {
        instanceId: "arm-1",
        path: [],
        kind: "rig",
        pose: { rotations: { mid: expect.any(Array) }, controls: {} },
      },
    ]);
    graph.applyNested(poses);
    // The forearm piece swings from +Y to -X around the elbow at y = 2.
    expect(lower.position.x).toBeCloseTo(-0.75);
    expect(lower.position.y).toBeCloseTo(2);
    graph.applyNested(null);
    expect(lower.position.distanceTo(rest)).toBeLessThan(1e-9);
    playback.dispose();
    graph.dispose();
  });
});
