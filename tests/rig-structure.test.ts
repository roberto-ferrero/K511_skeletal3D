import { describe, expect, it } from "vitest";
import { Vector3 } from "three";
import { identityTransform, type AssemblyAsset } from "@k511/core";
import {
  autoBindPieces,
  connectBoneToParent,
  emptyRigPose,
  evaluateRig,
  mirroredBoneName,
  mirrorRigBones,
  moveBoneEndpoint,
  rigPieceMatrices,
} from "@k511/three";
import { arm } from "./rigFixture";

/** Rig-space origin and tip of every bone at rest. */
function ends(asset: AssemblyAsset) {
  const world = evaluateRig(asset.rig!, emptyRigPose(), false).bones;
  return Object.fromEntries(
    asset.rig!.bones.map((bone) => {
      const matrix = world.get(bone.id)!;
      return [
        bone.id,
        {
          origin: new Vector3().setFromMatrixPosition(matrix).toArray(),
          tip: new Vector3(0, bone.length, 0).applyMatrix4(matrix).toArray(),
        },
      ];
    }),
  );
}
const close = (a: number[], b: number[]) =>
  a.forEach((value, i) => expect(value).toBeCloseTo(b[i]!, 6));
const pieces = (asset: AssemblyAsset) =>
  [...rigPieceMatrices(asset, emptyRigPose(), false)].map(([id, m]) => [
    id,
    m.elements.map((v) => Math.round(v * 1e6) / 1e6 + 0),
  ]);

describe("drawing a skeleton", () => {
  it("drags a tip: the connected child follows, its own tip and all pieces stay", () => {
    const asset = arm(),
      before = ends(asset);
    const next = moveBoneEndpoint(asset, "root", "tip", [1, 2, 0]);
    const after = ends(next);
    close(after.root!.origin, [0, 0, 0]);
    close(after.root!.tip, [1, 2, 0]);
    expect(next.rig!.bones[0]!.length).toBeCloseTo(Math.sqrt(5));
    // The forearm stays attached to the elbow and keeps its hand in place.
    close(after.mid!.origin, [1, 2, 0]);
    close(after.mid!.tip, before.mid!.tip);
    expect(pieces(next)).toEqual(pieces(asset));
    expect(() => moveBoneEndpoint(asset, "root", "tip", [0, 0, 0])).toThrow(
      "endpoints",
    );
  });

  it("drags an origin away and reconnects it to the parent tip", () => {
    const asset = arm(),
      before = ends(asset);
    const loose = moveBoneEndpoint(asset, "mid", "origin", [0.5, 2.2, 0]);
    close(ends(loose).mid!.origin, [0.5, 2.2, 0]);
    close(ends(loose).mid!.tip, before.mid!.tip);
    close(ends(loose).root!.tip, before.root!.tip);
    const joined = connectBoneToParent(loose, "mid");
    close(ends(joined).mid!.origin, before.root!.tip);
    close(ends(joined).mid!.tip, before.mid!.tip);
    expect(pieces(joined)).toEqual(pieces(asset));
    expect(() => connectBoneToParent(asset, "root")).toThrow("no parent");
  });

  it("mirrors a chain across the centre plane with swapped side names", () => {
    expect(mirroredBoneName("arm.L")).toBe("arm.R");
    expect(mirroredBoneName("leg_r")).toBe("leg_l");
    expect(mirroredBoneName("spine")).toBe("spine.R");
    const asset = arm();
    asset.rig!.chains = [];
    asset.rig!.bones.push({
      id: "arm-l",
      name: "arm.L",
      parentId: "root",
      length: 1,
      rest: {
        ...identityTransform(),
        position: [0.5, 1, 0.2],
        rotation: [0, 0, -Math.SQRT1_2, Math.SQRT1_2],
      },
    });
    asset.rig!.bones.push({
      id: "hand-l",
      name: "hand.L",
      parentId: "arm-l",
      length: 0.5,
      rest: { ...identityTransform(), position: [0, 1, 0] },
    });
    const { asset: next, ids } = mirrorRigBones(asset, "arm-l", (id) =>
      id.replace("-l", "-r"),
    );
    expect([...ids.values()]).toEqual(["arm-r", "hand-r"]);
    const copy = next.rig!.bones.filter((b) => b.id.endsWith("-r"));
    expect(copy.map((b) => [b.id, b.name, b.parentId])).toEqual([
      ["arm-r", "arm.R", "root"],
      ["hand-r", "hand.R", "arm-r"],
    ]);
    const all = ends(next);
    for (const side of ["arm", "hand"])
      for (const part of ["origin", "tip"] as const) {
        const [x, y, z] = all[side + "-l"]![part];
        close(all[side + "-r"]![part], [-x!, y!, z!]);
      }
    // The left arm points along +X, so the right one points along -X.
    expect(all["arm-r"]!.tip[0]).toBeCloseTo(-1.5);
    // The source side is untouched.
    for (const [id, value] of Object.entries(ends(asset))) {
      close(all[id]!.origin, value.origin);
      close(all[id]!.tip, value.tip);
    }
  });

  it("binds each loose piece to its nearest bone without moving it", () => {
    const asset = arm();
    asset.rig!.bindings = [];
    const { asset: next, bound } = autoBindPieces(asset);
    expect(bound).toEqual([
      { pieceId: "upper", boneId: "root" },
      { pieceId: "lower", boneId: "mid" },
    ]);
    expect(pieces(next)).toEqual(pieces(asset));
    expect(autoBindPieces(next).bound).toEqual([]);
  });
});
