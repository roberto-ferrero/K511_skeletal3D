import { getTimelineObjectPropertyCatalog } from "@tmog/timeline411/core";
import { describe, it, expect } from "vitest";
import {
  createProject,
  assemblyAsset,
  assemblyPlacement,
  emptyAnimation,
  parseProject,
  serializeProject,
  type AnimationClip,
} from "@k511/core";
import {
  addInstanceToTimeline,
  createInstanceTimeline,
  instanceClipSnapshot,
  instanceObjectKey,
  sampleInstanceTimeline,
  SceneGraph,
} from "@k511/three";
import { mesh } from "./fixtures";

function setup() {
  const instance = assemblyPlacement("mesh", "body", "Body");
  instance.transform.position = [1, 2, 3];
  instance.transform.scale = [2, 3, 4];
  const clip = emptyAnimation(
    assemblyAsset("scope", "Scope"),
    "clip-id",
    "Move",
  ) as AnimationClip;
  const timeline = createInstanceTimeline(clip);
  return { instance, clip, timeline };
}
function activateAll(
  timeline: ReturnType<typeof createInstanceTimeline>,
  clip: AnimationClip,
) {
  const catalog = getTimelineObjectPropertyCatalog(
    timeline.composition(clip.sheetId).getObject(clip.targets[0].objectKey),
  )!;
  for (const entry of catalog.getAvailableEntries()) catalog.activate(entry.id);
}
describe("instance timeline bindings", () => {
  it("adds the current transform once, remains bound after rename and undoes/redoes the whole addition", () => {
    const { instance, clip, timeline } = setup();
    const next = addInstanceToTimeline(timeline, clip, instance);
    activateAll(timeline, next);
    expect(next.targets).toHaveLength(1);
    expect(sampleInstanceTimeline(timeline, next)).toEqual([
      { instanceId: instance.id, transform: instance.transform },
    ]);
    const key = instanceObjectKey(next, instance.id)!;
    const tracks =
      timeline.document.sheetsById.clip.sequence!.tracksByObject[key];
    // position, rotation and scale: one track each.
    expect(Object.keys(tracks.trackData)).toHaveLength(3);
    expect(tracks.trackIdByPropPath['["position"]']).toBeTruthy();
    expect(tracks.trackIdByPropPath['["rotation"]']).toBeTruthy();
    expect(
      addInstanceToTimeline(timeline, next, { ...instance, name: "Renamed" }),
    ).toBe(next);
    timeline.editor.history.undo();
    timeline.editor.history.undo();
    timeline.editor.history.undo();
    timeline.editor.history.undo();
    expect(instanceClipSnapshot(next, timeline).targets).toEqual([]);
    expect(sampleInstanceTimeline(timeline, next)).toEqual([]);
    timeline.editor.history.redo();
    timeline.editor.history.redo();
    timeline.editor.history.redo();
    timeline.editor.history.redo();
    expect(sampleInstanceTimeline(timeline, next)[0].transform).toEqual(
      instance.transform,
    );
    expect(instanceClipSnapshot(next, timeline).targets).toEqual(next.targets);
    timeline.dispose();
  });
  it("edits and interpolates transforms, roundtrips JSON and keeps Scene and assembly clips independent", () => {
    const { instance, clip, timeline } = setup();
    const next = addInstanceToTimeline(timeline, clip, instance);
    activateAll(timeline, next);
    const object = timeline
      .composition("clip")
      .getObject(instanceObjectKey(next, instance.id)!)!;
    timeline.editor.transaction((tx) =>
      tx.addKeyframeAt(object.getProperty(["position"])!, {
        position: 1,
        value: {
          x: 9,
          y: instance.transform.position[1],
          z: instance.transform.position[2],
        },
      }),
    );
    timeline.player.seek(0.5);
    expect(
      sampleInstanceTimeline(timeline, next)[0].transform.position[0],
    ).toBeCloseTo(5);
    const saved = instanceClipSnapshot(next, timeline);
    const asset = assemblyAsset("scope", "Scope");
    asset.nodes = [instance];
    asset.clips = [saved];
    const project = {
      ...createProject(),
      assets: [mesh(), asset],
      instances: [instance],
      clips: [saved],
    };
    const restored = parseProject(JSON.parse(serializeProject(project)));
    const reopened = createInstanceTimeline(restored.clips![0]);
    reopened.player.seek(1);
    expect(
      sampleInstanceTimeline(reopened, restored.clips![0])[0].transform
        .position[0],
    ).toBe(9);
    expect(restored.instances[0].transform.position[0]).toBe(1);
    expect((restored.assets[1] as { clips?: unknown[] }).clips![0]).toEqual(
      saved,
    );
    reopened.dispose();
    timeline.dispose();
  });
  it("previews placements without mutating the document and restores authored parent/child transforms", () => {
    const parent = assemblyPlacement("mesh", "parent", "Parent");
    const child = assemblyPlacement("mesh", "child", "Child");
    child.parentId = parent.id;
    child.transform.position = [0, 2, 0];
    const project = {
      ...createProject(),
      assets: [mesh()],
      instances: [parent, child],
    };
    const original = structuredClone(project);
    const graph = new SceneGraph(project);
    graph.applyInstancePoses([
      {
        instanceId: parent.id,
        transform: { ...parent.transform, position: [4, 0, 0] },
      },
    ]);
    expect(graph.placements.get(parent.id)!.position.x).toBe(4);
    expect(graph.placements.get(child.id)!.position.y).toBe(2);
    expect(project).toEqual(original);
    // An unrelated runtime pose must not be overwritten when restoring the animated parent.
    graph.placements.get(child.id)!.position.y = 7;
    graph.applyInstancePoses(null);
    expect(graph.placements.get(child.id)!.position.y).toBe(7);
    expect(graph.placements.get(parent.id)!.position.x).toBe(0);
    graph.dispose();
  });
});

it("rejects unsupported and singular channels instead of saving an unusable clip", () => {
  const { instance, clip, timeline } = setup();
  const next = addInstanceToTimeline(timeline, clip, instance);
  activateAll(timeline, next);
  const object = timeline
    .composition("clip")
    .getObject(instanceObjectKey(next, instance.id)!)!;
  timeline.editor.transaction((tx) =>
    tx.addKeyframeAt(object.getProperty(["scale"])!, {
      position: 1,
      value: { x: 0, y: 1, z: 1 },
    }),
  );
  expect(() => instanceClipSnapshot(next, timeline)).toThrow(
    "Invalid instance animation value",
  );
  timeline.editor.history.undo();
  const orphan = instanceClipSnapshot(next, timeline);
  orphan.targets = [];
  expect(() => createInstanceTimeline(orphan)).toThrow("no instance binding");
  timeline.dispose();
});
