import { getTimelineObjectPropertyCatalog } from "@tmog/timeline411/core";
import { describe, expect, it } from "vitest";
import {
  NO_CLIP,
  animationTrackSchedules,
  assemblyAsset,
  assemblyPlacement,
  clipChildSchedules,
  emptyAnimation,
  migrateClipSchedules,
  parseProject,
  createProject,
  serializeProject,
  type AnimationClip,
  type AssemblyAsset,
} from "@k511/core";
import {
  addInstanceToTimeline,
  createInstanceTimeline,
  instanceClipSnapshot,
  instanceObjectKey,
  NestedPlayback,
} from "@k511/three";

const fox = (): AssemblyAsset => ({
  ...assemblyAsset("fox", "Fox"),
  importedModel: {
    resourceId: "res",
    info: {
      boneCount: 2,
      clips: [
        { name: "idle", duration: 2 },
        { name: "run", duration: 1 },
      ],
    },
  },
});
const clipsOf = () => [
  { id: "glb-clip-0", name: "idle" },
  { id: "glb-clip-1", name: "run" },
];
const placed = assemblyPlacement("fox", "fox-1", "Fox 1");
function sceneClip() {
  const clip = emptyAnimation(
    assemblyAsset("scope", "Scope"),
    "scene",
    "Scene",
  ) as AnimationClip;
  clip.timeline.sheetsById.clip = {
    ...(clip.timeline.sheetsById.clip as object),
    sequence: {
      type: "PositionalSequence",
      length: 4,
      subUnitsPerUnit: 30,
      tracksByObject: {},
    },
  };
  return clip;
}
/** Adds the fox, activates "animation" and keys the given clips. */
function keyed(keys: [number, string][]) {
  const timeline = createInstanceTimeline(sceneClip(), undefined, clipsOf);
  const clip = addInstanceToTimeline(
    timeline,
    sceneClip(),
    placed,
    undefined,
    clipsOf,
  );
  const object = timeline
    .composition(clip.sheetId)
    .getObject(instanceObjectKey(clip, placed.id)!)!;
  const catalog = getTimelineObjectPropertyCatalog(object)!;
  const entry = catalog
    .getAvailableEntries()
    .find((item) => item.label === "animation");
  expect(entry?.category).toBe("Animation");
  catalog.activate(entry!.id);
  const property = object.getProperty(["animation"])!;
  timeline.editor.transaction((tx) => {
    for (const [position, value] of keys)
      tx.addKeyframeAt(property, { position, value });
  });
  return { timeline, clip };
}

describe("animation channel", () => {
  it("is offered next to the transform channels only for objects with clips", () => {
    const timeline = createInstanceTimeline(sceneClip());
    const clip = addInstanceToTimeline(timeline, sceneClip(), placed);
    const object = timeline
      .composition(clip.sheetId)
      .getObject(instanceObjectKey(clip, placed.id)!)!;
    expect(
      getTimelineObjectPropertyCatalog(object)!
        .getAvailableEntries()
        .map((e) => e.label),
    ).toEqual(["position", "rotation", "scale"]);
    timeline.dispose();
  });

  it("turns keyframes into clips that start at each key and loop until the next", () => {
    const { timeline, clip } = keyed([
      [1, "glb-clip-1"],
      [2.5, "glb-clip-0"],
      [3.5, NO_CLIP],
    ]);
    const saved = instanceClipSnapshot(clip, timeline);
    const schedules = animationTrackSchedules(saved);
    expect(
      schedules.map((s) => [s.instanceId, s.clipId, s.start, s.loop]),
    ).toEqual([
      ["fox-1", NO_CLIP, 0, true],
      ["fox-1", "glb-clip-1", 1, true],
      ["fox-1", "glb-clip-0", 2.5, true],
      ["fox-1", NO_CLIP, 3.5, true],
    ]);
    const playback = new NestedPlayback([fox()]);
    const at = (time: number) =>
      playback.evaluate(clipChildSchedules(saved), time, [placed]);
    expect(at(0.5)).toEqual([]);
    // run is 1 s long and repeats until idle takes over at 2.5 s.
    expect(at(1.25)).toMatchObject([{ kind: "source", index: 1, time: 0.25 }]);
    expect(at(2.25)).toMatchObject([{ index: 1, time: expect.closeTo(0.25) }]);
    expect(at(3)).toMatchObject([{ index: 0, time: 0.5 }]);
    expect(at(3.75)).toEqual([]);
    // The project keeps the channel through a JSON round trip.
    const asset = assemblyAsset("scope", "Scope");
    const restored = parseProject(
      JSON.parse(
        serializeProject({
          ...createProject(),
          resources: [
            {
              id: "res",
              name: "f.glb",
              mimeType: "model/gltf-binary",
              byteLength: 1,
            },
          ],
          assets: [fox(), asset],
          instances: [placed],
          clips: [saved],
        }),
      ),
    );
    expect(animationTrackSchedules(restored.clips![0]!)).toEqual(schedules);
    playback.dispose();
    timeline.dispose();
  });

  it("keeps the default clip off while the channel says none", () => {
    const withDefault = { ...fox(), defaultClipId: "glb-clip-0" };
    const { timeline, clip } = keyed([[1, "glb-clip-1"]]);
    const saved = instanceClipSnapshot(clip, timeline);
    const playback = new NestedPlayback([withDefault]);
    // The activation key at 0 says "none": the idle default does not play.
    expect(playback.evaluate(clipChildSchedules(saved), 0.5, [placed])).toEqual(
      [],
    );
    playback.dispose();
    timeline.dispose();
  });

  it("migrates older child-animation rows into keyframes", () => {
    const clip = sceneClip();
    clip.schedules = [
      {
        id: "a",
        instanceId: "fox-1",
        clipId: "glb-clip-1",
        start: 1,
        speed: 1,
        loop: false,
      },
      {
        id: "b",
        instanceId: "fox-1",
        clipId: "glb-clip-0",
        start: 3,
        speed: 1,
        loop: true,
      },
    ];
    const migrated = migrateClipSchedules(clip, () => 1);
    expect(migrated.schedules).toBeUndefined();
    expect(
      animationTrackSchedules(migrated).map((s) => [s.clipId, s.start]),
    ).toEqual([
      ["glb-clip-1", 1],
      [NO_CLIP, 2],
      ["glb-clip-0", 3],
    ]);
    // The migrated clip opens in the editor with the channel offered.
    const timeline = createInstanceTimeline(migrated, undefined, clipsOf);
    expect(instanceClipSnapshot(migrated, timeline).targets).toHaveLength(1);
    expect(migrateClipSchedules(migrated, () => 1)).toBe(migrated);
    timeline.dispose();
  });
});
