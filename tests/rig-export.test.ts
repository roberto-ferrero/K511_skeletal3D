import { expect, it } from "vitest";
import {
  BoxGeometry,
  Mesh,
  MeshStandardMaterial,
  Quaternion,
  Vector3,
} from "three";
import { emptyAnimation, type AnimationClip } from "@k511/core";
import {
  buildRigExport,
  createInstanceTimeline,
  emptyRigPose,
  exportRigGlb,
  instanceClipSnapshot,
  keyRigTargets,
} from "@k511/three";
import { arm } from "./rigFixture";

function animatedArm() {
  const asset = arm();
  asset.rig!.chains[0]!.mode = "fk";
  const clip = emptyAnimation(asset, "bend", "Bend") as AnimationClip;
  const timeline = createInstanceTimeline(clip);
  timeline.player.seek(1);
  const quarter = new Quaternion()
    .setFromAxisAngle(new Vector3(0, 0, 1), Math.PI / 2)
    .toArray() as [number, number, number, number];
  const keyed = keyRigTargets(
    timeline,
    clip,
    asset.rig!,
    { ...emptyRigPose(), rotations: { mid: quarter } },
    [{ kind: "bone", id: "mid" }],
  );
  asset.clips = [instanceClipSnapshot(keyed, timeline)];
  timeline.dispose();
  return asset;
}
const piece = () => new Mesh(new BoxGeometry(), new MeshStandardMaterial());

it("exports bones as nodes with their pieces and bakes each clip", async () => {
  const asset = animatedArm();
  const { root, animations } = buildRigExport(asset, piece);
  const rootBone = root.children[0]!,
    mid = rootBone.children.find((child) => child.name === "Middle")!;
  expect(rootBone.name).toBe("Root");
  expect(mid.position.toArray()).toEqual([0, 2, 0]);
  // Each bound piece hangs from its bone.
  expect(rootBone.children.map((c) => c.name).sort()).toEqual([
    "Middle",
    "upper",
  ]);
  expect(mid.children.map((c) => c.name)).toEqual(["lower"]);
  expect(animations).toHaveLength(1);
  const clip = animations[0]!;
  expect(clip.name).toBe("Bend");
  expect(clip.duration).toBe(1);
  const track = clip.tracks.find((t) => t.name === mid.uuid + ".quaternion")!;
  expect(track.times).toHaveLength(31);
  // Rest at the first frame, a quarter turn about Z at the last.
  expect([...track.values.slice(0, 4)]).toEqual([0, 0, 0, 1]);
  const last = [...track.values.slice(-4)];
  expect(last[2]).toBeCloseTo(Math.SQRT1_2);
  expect(last[3]).toBeCloseTo(Math.SQRT1_2);

  const bytes = await exportRigGlb(asset, piece);
  expect(String.fromCharCode(...bytes.slice(0, 4))).toBe("glTF");
  const length = new DataView(bytes.buffer).getUint32(12, true);
  const json = JSON.parse(
    new TextDecoder().decode(bytes.subarray(20, 20 + length)),
  );
  expect(json.animations).toHaveLength(1);
  expect(json.animations[0].name).toBe("Bend");
  expect(json.nodes.map((n: { name: string }) => n.name)).toEqual(
    expect.arrayContaining(["Root", "Middle", "upper", "lower"]),
  );
  expect(json.meshes.length).toBeGreaterThan(0);
});
