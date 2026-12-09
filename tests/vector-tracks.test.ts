import { expect, it } from "vitest";
import {
  assemblyAsset,
  assemblyPlacement,
  emptyAnimation,
  type AnimationClip,
} from "@k511/core";
import {
  addInstanceToTimeline,
  createInstanceTimeline,
  instanceClipSnapshot,
  sampleInstanceTimeline,
} from "@k511/three";

type Legacy = {
  sheetsById: Record<
    string,
    {
      sequence: {
        tracksByObject: Record<
          string,
          { trackIdByPropPath: Record<string, string>; trackData: unknown }
        >;
      };
    }
  >;
};
const key = (id: string, position: number, value: number) => ({
  id,
  position,
  value,
  handles: [0.5, 1, 0.5, 0] as [number, number, number, number],
  connectedRight: true,
  type: "bezier" as const,
});

it("merges timelines saved with one track per axis into one vector track", () => {
  const instance = assemblyPlacement("mesh", "body", "Body");
  const empty = emptyAnimation(
    assemblyAsset("scope", "Scope"),
    "clip-id",
    "Move",
  ) as AnimationClip;
  const timeline = createInstanceTimeline(empty);
  const clip = instanceClipSnapshot(
    addInstanceToTimeline(timeline, empty, instance),
    timeline,
  );
  timeline.dispose();
  // The older form: position x keyed at 0 and 1, position y only at 0.5,
  // z never; scale x and y at 0.
  const objectKey = clip.targets[0]!.objectKey;
  const sheet = (clip.timeline as unknown as Legacy).sheetsById[clip.sheetId];
  sheet.sequence.tracksByObject[objectKey] = {
    trackIdByPropPath: {
      '["position","x"]': "px",
      '["position","y"]': "py",
      '["scale","x"]': "sx",
      '["scale","y"]': "sy",
    },
    trackData: {
      px: {
        type: "BasicKeyframedTrack",
        keyframes: [key("a", 0, 0), key("b", 1, 10)],
      },
      py: { type: "BasicKeyframedTrack", keyframes: [key("c", 0.5, 4)] },
      sx: { type: "BasicKeyframedTrack", keyframes: [key("d", 0, 2)] },
      sy: { type: "BasicKeyframedTrack", keyframes: [key("e", 0, 3)] },
    },
  };
  const reopened = createInstanceTimeline(clip);
  const tracks =
    reopened.document.sheetsById[clip.sheetId].sequence!.tracksByObject[
      objectKey
    ];
  expect(Object.keys(tracks.trackIdByPropPath).sort()).toEqual([
    '["position"]',
    '["scale"]',
  ]);
  const position = tracks.trackData[tracks.trackIdByPropPath['["position"]']];
  expect(position.keyframes.map((k) => [k.position, k.value])).toEqual([
    [0, { x: 0, y: 4, z: 0 }],
    [0.5, { x: 5, y: 4, z: 0 }],
    [1, { x: 10, y: 4, z: 0 }],
  ]);
  expect(position.keyframes[0]!.handles).toEqual([0.5, 1, 0.5, 0]);
  const scale = tracks.trackData[tracks.trackIdByPropPath['["scale"]']];
  expect(scale.keyframes.map((k) => k.value)).toEqual([{ x: 2, y: 3, z: 1 }]);
  reopened.player.seek(1);
  expect(sampleInstanceTimeline(reopened, clip)[0]!.transform).toMatchObject({
    position: [10, 4, 0],
    scale: [2, 3, 1],
  });
  // Saving keeps the new form.
  const saved = instanceClipSnapshot(clip, reopened);
  expect(
    Object.keys(
      (saved.timeline as unknown as Legacy).sheetsById[clip.sheetId].sequence
        .tracksByObject[objectKey].trackIdByPropPath,
    ).sort(),
  ).toEqual(['["position"]', '["scale"]']);
  reopened.dispose();
});
