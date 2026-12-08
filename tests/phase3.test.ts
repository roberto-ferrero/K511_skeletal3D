import { describe, expect, it } from "vitest";
import {
  assemblyAsset,
  assemblyPlacement,
  createProject,
  identityTransform,
  parseProject,
  serializeProject,
  type AssemblyAsset,
} from "@k511/core";
import { mirrorRigPose, NestedPlayback } from "@k511/three";
import { arm } from "./rigFixture";

const fox = (defaultClipId?: string): AssemblyAsset => ({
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
  ...(defaultClipId ? { defaultClipId } : {}),
});
const children = [{ id: "fox-1", assetId: "fox" }];

describe("default animation", () => {
  it("loops on a child nobody drives and yields to a started schedule", () => {
    const playback = new NestedPlayback([fox("glb-clip-0")]);
    expect(playback.evaluate([], 2.5, children)).toEqual([
      {
        instanceId: "fox-1",
        path: [],
        kind: "source",
        index: 0,
        time: 0.5,
      },
    ]);
    const run = {
      id: "s",
      instanceId: "fox-1",
      clipId: "glb-clip-1",
      start: 3,
      speed: 1,
      loop: false,
    };
    // Idle until the scheduled clip starts, then that clip takes over.
    expect(playback.evaluate([run], 1, children)[0]).toMatchObject({
      index: 0,
      time: 1,
    });
    expect(playback.evaluate([run], 3.25, children)[0]).toMatchObject({
      index: 1,
      time: 0.25,
    });
    playback.dispose();
    const none = new NestedPlayback([fox(), fox("missing")]);
    expect(none.evaluate([], 1, children)).toEqual([]);
    none.dispose();
  });

  it("is saved with the asset", () => {
    const project = {
      ...createProject(),
      resources: [
        {
          id: "res",
          name: "fox.glb",
          mimeType: "model/gltf-binary",
          byteLength: 1,
        },
      ],
      assets: [fox("glb-clip-1")],
      instances: [assemblyPlacement("fox", "fox-1", "Fox 1")],
    };
    const restored = parseProject(JSON.parse(serializeProject(project)));
    expect((restored.assets[0] as AssemblyAsset).defaultClipId).toBe(
      "glb-clip-1",
    );
  });
});

describe("mirrored pose", () => {
  it("swaps sides by name and reflects rotations and control positions", () => {
    const rig = arm().rig!;
    rig.bones.push(
      {
        id: "l",
        name: "arm.L",
        parentId: "root",
        length: 1,
        rest: identityTransform(),
      },
      {
        id: "r",
        name: "arm.R",
        parentId: "root",
        length: 1,
        rest: identityTransform(),
      },
    );
    const pose = {
      rotations: {
        l: [0.1, 0.2, 0.3, 0.9] as [number, number, number, number],
        mid: [0, 0, 0.5, 0.8] as [number, number, number, number],
      },
      controls: { goal: [1, 2, 3] as [number, number, number] },
    };
    const mirrored = mirrorRigPose(rig, pose);
    expect(mirrored).toEqual({
      rotations: { r: [0.1, -0.2, -0.3, 0.9], mid: [0, -0, -0.5, 0.8] },
      controls: { goal: [-1, 2, 3] },
    });
    // Mirroring twice gives the original pose back.
    expect(mirrorRigPose(rig, mirrored)).toEqual({
      rotations: { l: [0.1, 0.2, 0.3, 0.9], mid: [0, 0, 0.5, 0.8] },
      controls: { goal: [1, 2, 3] },
    });
  });
});
