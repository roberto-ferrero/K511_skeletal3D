import { describe, expect, it } from "vitest";
import {
  assemblyAsset,
  assemblyPlacement,
  createProject,
  parseProject,
  type AssemblyAsset,
  type EventRule,
} from "@k511/core";
import { ScenePlayer } from "@k511/three";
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
