import { getTimelineObjectPropertyCatalog } from "@tmog/timeline411/core";
import { describe, expect, it } from "vitest";
import {
  assemblyAsset,
  assemblyPlacement,
  assetClipOptions,
  createProject,
  emptyAnimation,
  parseProject,
  scheduleLocalTime,
  serializeProject,
  type AnimationClip,
  type AssemblyAsset,
  type AssetInstance,
  type ClipSchedule,
} from "@k511/core";
import {
  addInstanceToTimeline,
  createInstanceTimeline,
  instanceClipSnapshot,
  instanceObjectKey,
  NestedPlayback,
  SceneGraph,
} from "@k511/three";
import { mesh, node } from "./fixtures";

/** A clip of `owner` that moves one of its children along X from 0 to `to`. */
function moveClip(
  owner: AssemblyAsset,
  id: string,
  child: AssetInstance,
  to: number,
): AnimationClip {
  const clip = emptyAnimation(owner, id, id) as AnimationClip;
  const timeline = createInstanceTimeline(clip);
  const bound = addInstanceToTimeline(timeline, clip, child);
  const key = instanceObjectKey(bound, child.id)!;
  const object = timeline.composition(clip.sheetId).getObject(key)!;
  getTimelineObjectPropertyCatalog(object)!.activate('["position"]');
  timeline.editor.transaction((tx) => {
    tx.addKeyframeAt(object.getProperty(["position"])!, {
      position: 0,
      value: { x: 0, y: 0, z: 0 },
    });
    tx.addKeyframeAt(object.getProperty(["position"])!, {
      position: 1,
      value: { x: to, y: 0, z: 0 },
    });
  });
  const saved = instanceClipSnapshot(bound, timeline);
  timeline.dispose();
  return saved;
}
const schedule = (patch: Partial<ClipSchedule>): ClipSchedule => ({
  id: "s",
  instanceId: "arm-1",
  clipId: "raise",
  start: 2,
  speed: 1,
  loop: false,
  ...patch,
});
function robotProject() {
  // arm: one hand that slides. robot: contains an arm and schedules its clip.
  const arm = assemblyAsset("arm", "Arm");
  arm.nodes = [node("hand")];
  arm.clips = [moveClip(arm, "raise", arm.nodes[0] as AssetInstance, 2)];
  const robot = assemblyAsset("robot", "Robot");
  robot.nodes = [node("left-arm", "arm")];
  const walk = moveClip(robot, "walk", robot.nodes[0] as AssetInstance, 4);
  walk.schedules = [
    schedule({ id: "inner", instanceId: "left-arm", start: 0, loop: true }),
  ];
  robot.clips = [walk];
  return {
    arm,
    robot,
    project: {
      ...createProject(),
      assets: [mesh(), arm, robot],
      instances: [
        assemblyPlacement("arm", "arm-1", "Arm 1"),
        assemblyPlacement("robot", "robot-1", "Robot 1"),
      ],
    },
  };
}

describe("nested clip schedules", () => {
  it("maps parent time to child time with explicit start, hold and loop boundaries", () => {
    const base = { start: 2, speed: 1, loop: false };
    expect(scheduleLocalTime(base, 1.99, 1)).toBeNull();
    expect(scheduleLocalTime(base, 2, 1)).toBe(0);
    expect(scheduleLocalTime(base, 2.5, 1)).toBe(0.5);
    expect(scheduleLocalTime(base, 9, 1)).toBe(1);
    expect(scheduleLocalTime({ ...base, speed: 2 }, 2.25, 1)).toBe(0.5);
    const loop = { ...base, loop: true };
    expect(scheduleLocalTime(loop, 3.25, 1)).toBeCloseTo(0.25);
    expect(scheduleLocalTime(loop, 2, 1)).toBe(0);
    expect(scheduleLocalTime(loop, 4, 1)).toBe(1);
    expect(scheduleLocalTime(loop, 5, 0)).toBe(0);
  });

  it("lists schedulable clips of an imported asset without decoding it", () => {
    const { arm } = robotProject();
    expect(assetClipOptions(arm)).toEqual([
      { id: "raise", name: "raise", duration: 1 },
    ]);
    const imported: AssemblyAsset = {
      ...assemblyAsset("fox", "Fox"),
      importedModel: {
        resourceId: "res",
        info: {
          boneCount: 2,
          clips: [
            { name: "run", duration: 0.8 },
            { name: "", duration: 2 },
            { name: "hidden", duration: 1 },
          ],
        },
      },
      hiddenImportedClips: [2],
    };
    expect(assetClipOptions(imported)).toEqual([
      { id: "glb-clip-0", name: "run", duration: 0.8 },
      { id: "glb-clip-1", name: "Animation 2", duration: 2 },
    ]);
    expect(assetClipOptions(mesh())).toEqual([]);
  });

  it("derives child poses from parent time, identically for seek and playback order", () => {
    const { project } = robotProject();
    const playback = new NestedPlayback(project.assets);
    const at = (time: number) =>
      playback.evaluate([schedule({})], time, project.instances);
    expect(at(1)).toEqual([]);
    const direct = at(2.5);
    expect(direct).toEqual([
      {
        instanceId: "arm-1",
        path: [],
        kind: "nodes",
        poses: [
          {
            id: "hand",
            transform: expect.objectContaining({ position: [1, 0, 0] }),
          },
        ],
      },
    ]);
    // Visiting other times first must not change the result.
    for (const time of [0, 2.1, 9, 2.4]) at(time);
    expect(at(2.5)).toEqual(direct);
    expect(at(9)[0]).toMatchObject({
      poses: [{ transform: { position: [2, 0, 0] } }],
    });
    // Unknown children or clips are ignored instead of failing the preview.
    expect(
      playback.evaluate(
        [schedule({ instanceId: "gone" }), schedule({ clipId: "gone" })],
        3,
        project.instances,
      ),
    ).toEqual([]);
    playback.dispose();
  });

  it("recurses into the schedules of a child clip and addresses nested occurrences", () => {
    const { project } = robotProject();
    const playback = new NestedPlayback(project.assets);
    const poses = playback.evaluate(
      [schedule({ instanceId: "robot-1", clipId: "walk", start: 0 })],
      0.5,
      project.instances,
    );
    expect(poses).toMatchObject([
      {
        instanceId: "robot-1",
        path: [],
        kind: "nodes",
        poses: [{ id: "left-arm", transform: { position: [2, 0, 0] } }],
      },
      {
        instanceId: "robot-1",
        path: ["left-arm"],
        kind: "nodes",
        poses: [{ id: "hand", transform: { position: [1, 0, 0] } }],
      },
    ]);
    playback.dispose();
  });

  it("schedules the source clip of an imported skeleton by index", () => {
    const fox: AssemblyAsset = {
      ...assemblyAsset("fox", "Fox"),
      importedModel: {
        resourceId: "res",
        info: { boneCount: 2, clips: [{ name: "run", duration: 0.8 }] },
      },
    };
    const playback = new NestedPlayback([fox]);
    expect(
      playback.evaluate(
        [
          schedule({
            instanceId: "fox-1",
            clipId: "glb-clip-0",
            start: 1,
            loop: true,
          }),
        ],
        2,
        [{ id: "fox-1", assetId: "fox" }],
      ),
    ).toEqual([
      {
        instanceId: "fox-1",
        path: [],
        kind: "source",
        index: 0,
        time: expect.closeTo(0.2),
      },
    ]);
    playback.dispose();
  });

  it("poses nested render objects, restores them and survives a JSON round trip", () => {
    const { project } = robotProject();
    const scene = emptyAnimation(
      assemblyAsset("scope", "Scope"),
      "scene-clip",
      "Scene",
    ) as AnimationClip;
    scene.schedules = [
      schedule({ instanceId: "robot-1", clipId: "walk", start: 0 }),
    ];
    const restored = parseProject(
      JSON.parse(serializeProject({ ...project, clips: [scene] })),
    );
    expect(restored.clips![0].schedules).toEqual(scene.schedules);
    const graph = new SceneGraph(restored);
    const playback = new NestedPlayback(restored.assets);
    const hand = graph.lookup({
      instanceId: "robot-1",
      address: { kind: "node", occurrenceIds: ["left-arm"], id: "hand" },
    })!;
    const arm = graph.lookup({
      instanceId: "robot-1",
      address: { kind: "node", occurrenceIds: [], id: "left-arm" },
    })!;
    graph.applyNested(
      playback.evaluate(restored.clips![0].schedules!, 0.5, restored.instances),
    );
    expect(arm.position.x).toBeCloseTo(2);
    expect(hand.position.x).toBeCloseTo(1);
    graph.applyNested(
      playback.evaluate(restored.clips![0].schedules!, 1, restored.instances),
    );
    expect(arm.position.x).toBeCloseTo(4);
    graph.applyNested(null);
    expect(arm.position.x).toBe(0);
    expect(hand.position.x).toBe(0);
    playback.dispose();
    graph.dispose();
  });
});
