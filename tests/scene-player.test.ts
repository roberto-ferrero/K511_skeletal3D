import { describe, expect, it } from "vitest";
import {
  assemblyAsset,
  assemblyPlacement,
  createProject,
  parseProject,
  type AssemblyAsset,
  type EventRule,
} from "@k511/core";
import { ScenePlayer, assetClipCues } from "@k511/three";
import { node } from "./fixtures";

const play = (
  id: string,
  source: EventRule["source"],
  clipId: string,
  policy: "replace" | "ignore" = "replace",
): EventRule => ({
  id,
  source,
  action: { type: "play", occurrenceIds: [], clipId, policy },
});
function fox(rules: EventRule[], defaultClipId?: string): AssemblyAsset {
  return {
    ...assemblyAsset("fox", "Fox"),
    importedModel: {
      resourceId: "res",
      info: {
        boneCount: 2,
        clips: [
          { name: "idle", duration: 2 },
          { name: "jump", duration: 1 },
          { name: "land", duration: 0.5 },
        ],
      },
    },
    rules,
    ...(defaultClipId ? { defaultClipId } : {}),
  };
}
const instances = [
  { id: "a", assetId: "fox" },
  { id: "b", assetId: "fox" },
];
const at = (id: string) => ({ instanceId: id, path: [] });
const clipOf = (player: ScenePlayer, time: number, id: string) =>
  player
    .poses(time)
    .filter((pose) => pose.instanceId === id)
    .map((pose) => pose.kind === "source" && [pose.index, pose.time])
    .at(-1);

describe("scene test player", () => {
  it("plays a clip on the clicked copy only, then returns to its default", () => {
    const player = new ScenePlayer(
      [fox([play("r", { type: "click" }, "glb-clip-1")], "glb-clip-0")],
      instances,
    );
    expect(clipOf(player, 0.5, "a")).toEqual([0, 0.5]);
    expect(player.click(at("a"), 1)).toBe(true);
    player.advance(1.25);
    expect(clipOf(player, 1.25, "a")).toEqual([1, 0.25]);
    // The other copy keeps idling.
    expect(clipOf(player, 1.25, "b")).toEqual([0, 1.25]);
    expect(player.isPlaying(at("b"))).toBe(false);
    player.advance(2.1);
    expect(player.isPlaying(at("a"))).toBe(false);
    expect(clipOf(player, 2.1, "a")).toEqual([0, expect.closeTo(0.1)]);
    expect(player.log).toEqual(["play · Fox · jump"]);
    player.dispose();
  });

  it("chains clips when one ends, starting exactly at the end", () => {
    const player = new ScenePlayer(
      [
        fox([
          play("r1", { type: "click" }, "glb-clip-1"),
          play("r2", { type: "complete", clipId: "glb-clip-1" }, "glb-clip-2"),
        ]),
      ],
      instances,
    );
    player.click(at("a"), 0);
    // A late frame still starts "land" at 1 s, not at 1.2 s.
    player.advance(1.2);
    expect(clipOf(player, 1.2, "a")).toEqual([2, expect.closeTo(0.2)]);
    player.advance(5);
    expect(player.poses(5)).toEqual([]);
    expect(player.log).toEqual(["play · Fox · jump", "play · Fox · land"]);
    player.dispose();
  });

  it("honours ignore and stop, and reports clicks nobody handles", () => {
    const stop: EventRule = {
      id: "s",
      source: { type: "complete", clipId: "glb-clip-2" },
      action: { type: "stop", occurrenceIds: [] },
    };
    const player = new ScenePlayer(
      [fox([play("r", { type: "click" }, "glb-clip-1", "ignore"), stop])],
      instances,
    );
    player.click(at("a"), 0);
    player.click(at("a"), 0.5);
    // The second click was ignored: the clip did not restart.
    expect(clipOf(player, 0.75, "a")).toEqual([1, 0.75]);
    expect(player.log).toHaveLength(1);
    const silent = new ScenePlayer([fox([])], instances);
    expect(silent.click(at("a"), 0)).toBe(false);
    silent.dispose();
    player.dispose();
  });

  it("lets a nested part answer a click before its container", () => {
    const robot = assemblyAsset("robot", "Robot");
    robot.nodes = [node("pet", "fox")];
    const assets = [fox([play("r", { type: "click" }, "glb-clip-1")]), robot];
    const player = new ScenePlayer(assets, [{ id: "r1", assetId: "robot" }]);
    expect(player.click({ instanceId: "r1", path: ["pet"] }, 0)).toBe(true);
    expect(player.poses(0.5)).toEqual([
      { instanceId: "r1", path: ["pet"], kind: "source", index: 1, time: 0.5 },
    ]);
    player.dispose();
  });

  it("accepts rules that name clips of an imported model", () => {
    const project = {
      ...createProject(),
      resources: [
        {
          id: "res",
          name: "f.glb",
          mimeType: "model/gltf-binary",
          byteLength: 1,
        },
      ],
      assets: [
        fox([
          play("r1", { type: "click" }, "glb-clip-1"),
          play("r2", { type: "complete", clipId: "glb-clip-1" }, "glb-clip-0"),
        ]),
      ],
      instances: [assemblyPlacement("fox", "a", "A")],
    };
    expect(() => parseProject(project)).not.toThrow();
    const broken = structuredClone(project);
    (broken.assets[0] as AssemblyAsset).rules[0]!.action = {
      type: "play",
      occurrenceIds: [],
      clipId: "glb-clip-9",
      policy: "replace",
    };
    expect(() => parseProject(broken)).toThrow(/Missing event action clip/);
  });
});

/** An authored one-second clip with timeline events at the given times. */
function cued(id: string, cues: [string, number][]): AssemblyAsset["clips"][number] {
  const track = {
    type: "BasicKeyframedTrack",
    keyframes: cues.map(([label, position]) => ({
      id: "cue-" + label,
      position,
      value: '__timeline411_event__:{"label":"' + label + '"}',
      handles: [0.5, 1, 0.5, 0],
      connectedRight: true,
    })),
  };
  return {
    id,
    name: id,
    sheetId: "sheet",
    targets: [],
    timeline: {
      definitionVersion: "0.4.0",
      revisionHistory: [],
      sheetsById: {
        sheet: {
          staticOverrides: {
            byObject: {
              __Timeline411_Events__: {
                __timeline411: { eventFamilies: { f: { label: "Gestos" } } },
              },
            },
          },
          sequence: {
            type: "PositionalSequence",
            length: 1,
            subUnitsPerUnit: 30,
            tracksByObject: {
              __Timeline411_Events__: {
                trackIdByPropPath: { '["events","f"]': "t" },
                trackData: { t: track },
              },
            },
          },
        },
      },
    },
  };
}

describe("timeline events in a scene test", () => {
  const robot = (rules: EventRule[]): AssemblyAsset => ({
    ...assemblyAsset("robot", "Robot"),
    clips: [cued("wave", [["start", 0], ["peak", 0.5]]), cued("bow", [])],
    rules,
  });
  const marker = (markerId: string): EventRule["source"] => ({
    type: "marker",
    clipId: "wave",
    markerId,
  });

  it("lists the cues of authored clips with their labels", () => {
    expect(
      assetClipCues(robot([])).map((cue) => [cue.clipId, cue.label, cue.position]),
    ).toEqual([
      ["wave", "start", 0],
      ["wave", "peak", 0.5],
    ]);
  });

  it("fires each crossed cue once, even in one large step", () => {
    const player = new ScenePlayer(
      [
        robot([
          play("r1", { type: "click" }, "wave"),
          play("r2", marker("cue-peak"), "bow"),
        ]),
      ],
      [{ id: "a", assetId: "robot" }],
    );
    player.click(at("a"), 0);
    player.advance(0.2);
    // The event track does not get in the way of evaluating the clip.
    expect(() => player.poses(0.2)).not.toThrow();
    expect(player.log.filter((line) => line.startsWith("event"))).toEqual([
      "event · Robot · start",
    ]);
    // One step past the peak: the cue fires once and its rule replaces the
    // wave with the bow, which started at the cue's own time.
    player.advance(0.9);
    player.advance(0.95);
    expect(player.log.slice(-2)).toEqual([
      "event · Robot · peak",
      "play · Robot · bow",
    ]);
    expect(player.isPlaying(at("a"))).toBe(true);
    player.advance(1.6);
    expect(player.isPlaying(at("a"))).toBe(false);
  });
});
