import { describe, expect, it } from "vitest";
import {
  BoxGeometry,
  Group,
  Mesh,
  MeshStandardMaterial,
  Quaternion,
  SkinnedMesh,
  Vector3,
} from "three";
import { createProject, DocumentStore, parseProject } from "@k511/core";
import {
  bindRigPiece,
  bindRigSkin,
  buildRigExport,
  computeSkinWeights,
  emptyRigPose,
  exportRigGlb,
  RigSkins,
  SceneGraph,
  skinnedPieceIds,
} from "@k511/three";
import { arm } from "./rigFixture";
import { mesh, node } from "./fixtures";

/** The arm with its upper piece deformed by both bones instead of one. */
function skinnedArm() {
  const asset = bindRigSkin(arm(), "upper", true);
  asset.rig!.chains[0]!.mode = "fk";
  return asset;
}
const bend = {
  ...emptyRigPose(),
  rotations: {
    mid: new Quaternion()
      .setFromAxisAngle(new Vector3(0, 0, 1), Math.PI / 2)
      .toArray() as [number, number, number, number],
  },
};

describe("skin bindings with automatic weights", () => {
  it("binds a piece as a skin, replacing its rigid binding, and back", () => {
    const asset = skinnedArm();
    expect(skinnedPieceIds(asset)).toEqual(new Set(["upper"]));
    expect(
      asset.rig!.bindings.some(
        (b) => b.target.kind === "node" && b.target.id === "upper",
      ),
    ).toBe(false);
    // Binding it to a bone again removes the skin.
    const rigid = bindRigPiece(asset, "upper", "root");
    expect(rigid.rig!.skins).toBeUndefined();
    expect(bindRigSkin(asset, "upper", false).rig!.skins).toBeUndefined();
    // The project with a skin binding is valid and survives a round trip.
    const project = {
      ...createProject(),
      assets: [mesh(), asset],
      instances: [],
    };
    expect(parseProject(project).assets[1]).toEqual(asset);
    expect(() => new DocumentStore(project)).not.toThrow();
  });

  it("weights follow the nearest bone and blend half and half at a joint", () => {
    const rig = arm().rig!;
    const { joints, weights } = computeSkinWeights(
      [0.1, 1, 0, 0.1, 2, 0, 0.1, 3, 0],
      rig,
    );
    // Middle of the root bone: almost only the root.
    expect(joints[0]).toBe(0);
    expect(weights[0]).toBeGreaterThan(0.95);
    // At the joint both bones share the vertex.
    expect(weights[4]).toBeCloseTo(0.5, 2);
    expect(weights[5]).toBeCloseTo(0.5, 2);
    expect(new Set([joints[4], joints[5]])).toEqual(new Set([0, 1]));
    // Middle of the second bone: almost only the second.
    expect(joints[8]).toBe(1);
    expect(weights[8]).toBeGreaterThan(0.95);
    for (let v = 0; v < 3; v++) {
      const sum = [0, 1, 2, 3].reduce((s, k) => s + weights[v * 4 + k], 0);
      expect(sum).toBeCloseTo(1, 6);
    }
  });

  it("deforms the skinned piece in the scene with the pose and restores the rest", () => {
    const asset = skinnedArm();
    const graph = new SceneGraph({
      ...createProject(),
      assets: [mesh(), asset],
      instances: [{ ...node("arm-a", asset.id), overrides: [] }],
    });
    const upper = graph.lookup({
      instanceId: "arm-a",
      address: { kind: "node", occurrenceIds: [], id: "upper" },
    })!;
    let box: Mesh | undefined;
    upper.traverse((o) => {
      if (o instanceof Mesh) box = o;
    });
    const positions = () =>
      Array.from(box!.geometry.getAttribute("position").array);
    const rest = positions();
    graph.setRigPose("arm-a", [], bend);
    const posed = positions();
    const moved = (a: number[], b: number[], v: number) =>
      Math.hypot(a[v * 3] - b[v * 3], a[v * 3 + 1] - b[v * 3 + 1]);
    const count = rest.length / 3;
    let top = 0,
      bottom = 0;
    for (let v = 0; v < count; v++) {
      // The box spans local y -0.5 … 0.5: its top is at the joint.
      if (rest[v * 3 + 1] > 0) top = Math.max(top, moved(rest, posed, v));
      else bottom = Math.max(bottom, moved(rest, posed, v));
    }
    expect(top).toBeGreaterThan(0.01);
    expect(bottom).toBeLessThan(1e-6);
    graph.setRigPose("arm-a", [], null);
    expect(positions()).toEqual(rest);
    graph.dispose();
  });

  it("exports the skinned piece as a glTF skin over the bone nodes", async () => {
    const asset = skinnedArm();
    const pieces = new Map(
      asset.nodes.map((n) => {
        const group = new Group();
        group.position.fromArray(n.transform.position);
        group.scale.fromArray(n.transform.scale);
        group.add(new Mesh(new BoxGeometry(), new MeshStandardMaterial()));
        return [n.id, group];
      }),
    );
    const skins = new RigSkins();
    skins.sync(asset, (id) => pieces.get(id));
    expect(skins.size).toBe(1);
    const { root } = buildRigExport(asset, (id) => pieces.get(id));
    const skinned: SkinnedMesh[] = [];
    root.traverse((o) => {
      if (o instanceof SkinnedMesh) skinned.push(o);
    });
    expect(skinned).toHaveLength(1);
    expect(skinned[0]!.skeleton.bones.map((b) => b.name)).toEqual([
      "Root",
      "Middle",
    ]);
    expect(skinned[0]!.geometry.getAttribute("skinWeight").count).toBe(
      skinned[0]!.geometry.getAttribute("position").count,
    );
    const bytes = await exportRigGlb(asset, (id) => pieces.get(id));
    const length = new DataView(bytes.buffer).getUint32(12, true);
    const json = JSON.parse(
      new TextDecoder().decode(bytes.subarray(20, 20 + length)),
    );
    expect(json.skins).toHaveLength(1);
    expect(json.skins[0].joints).toHaveLength(2);
    skins.dispose();
  });
});
