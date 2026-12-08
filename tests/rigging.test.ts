import { arm } from "./rigFixture";
import { describe, it, expect } from "vitest";
import { Matrix4, Quaternion, Vector3 } from "three";
import {
  createProject,
  DocumentStore,
  identityTransform,
  parseProject,
  type AssemblyAsset,
} from "@k511/core";
import {
  bindRigPiece,
  evaluateRig,
  emptyRigPose,
  rigPieceMatrices,
  rebaseRigBindings,
  reparentRigBone,
  SceneGraph,
  matrixForTransform,
} from "@k511/three";
import { mesh, node, assembly } from "./fixtures";
const project = (asset = arm()) => ({
  ...createProject(),
  assets: [mesh(), asset],
  instances: [{ ...node("arm-a", asset.id), overrides: [] }],
});
const position = (m: Matrix4) => new Vector3().setFromMatrixPosition(m);
const close = (a: Vector3, b: Vector3) =>
  expect(a.distanceTo(b)).toBeLessThan(1e-7);
describe("rig contracts and rest editing", () => {
  it("rejects cycles, disconnected IK, competing writers, lengths, nonuniform ancestry and structural dangling references atomically", () => {
    for (const mutate of [
      (a: AssemblyAsset) => (a.rig!.bones[0].parentId = "mid"),
      (a: AssemblyAsset) => (a.rig!.bones[1].rest.position = [1, 2, 0]),
      (a: AssemblyAsset) => (a.rig!.bones[0].length = 0),
      (a: AssemblyAsset) => (a.rig!.bones[0].length = 1e-9),
      (a: AssemblyAsset) => (a.rig!.bones[0].rest.scale = [2, 2, 2]),
      (a: AssemblyAsset) =>
        a.rig!.chains.push({ ...a.rig!.chains[0], id: "other" }),
      (a: AssemblyAsset) => a.rig!.bones.pop(),
      (a: AssemblyAsset) => a.rig!.controls.pop(),
      (a: AssemblyAsset) =>
        a.rig!.bindings[0].target.occurrenceIds.push("upper"),
    ]) {
      const store = new DocumentStore(project()),
        before = store.document;
      expect(() =>
        store.execute({
          label: "Invalid rest edit",
          apply(doc) {
            mutate(doc.assets[1] as AssemblyAsset);
            return doc;
          },
        }),
      ).toThrow();
      expect(store.document).toEqual(before);
      expect(store.canUndo).toBe(false);
    }
  });
  it("reparents in rest space without jumping, rejects descendants and preserves piece placement through rest edits and undo", () => {
    const a = arm();
    a.rig!.chains = [];
    const before = evaluateRig(a.rig!, emptyRigPose(), false).bones;
    const moved = reparentRigBone(a, "mid", null);
    close(
      position(before.get("mid")!),
      position(
        evaluateRig(moved.rig!, emptyRigPose(), false).bones.get("mid")!,
      ),
    );
    expect(() => reparentRigBone(a, "root", "mid")).toThrow();
    const store = new DocumentStore(project(a)),
      rest = store.document;
    const changed = structuredClone(a);
    changed.rig!.bones[0].rest.position = [3, 0, 0];
    store.execute({
      label: "Rest edit",
      apply(doc) {
        doc.assets[1] = rebaseRigBindings(changed);
        return doc;
      },
    });
    const piece = rigPieceMatrices(
      store.document.assets[1] as AssemblyAsset,
      emptyRigPose(),
      false,
    ).get("upper")!;
    close(position(piece), new Vector3(0, 1, 0));
    store.undo();
    expect(store.document).toEqual(rest);
    store.redo();
    expect(store.document).not.toEqual(rest);
  });
  it("binds, rebinds and unbinds multiple pieces without a jump or semantic reparent", () => {
    let a = arm();
    a.rig!.chains = [];
    const original = rigPieceMatrices(a, emptyRigPose(), false);
    a = bindRigPiece(a, "upper", "mid");
    a = bindRigPiece(a, "lower", "mid");
    a = bindRigPiece(a, "upper", null);
    for (const n of a.nodes)
      close(
        position(rigPieceMatrices(a, emptyRigPose(), false).get(n.id)!),
        position(original.get(n.id)!),
      );
    expect(a.nodes.every((n) => n.parentId === null)).toBe(true);
    expect(a.rig!.bindings).toHaveLength(1);
  });
});
it("rejects animation writers on IK-owned bones but allows FK bone tracks", () => {
  const a = assembly();
  a.clips[0].targets[0].target = {
    kind: "bone",
    occurrenceIds: [],
    id: "shoulder",
  };
  expect(() => parseProject(project(a))).toThrow(/Animate IK controls/);
  a.rig!.chains[0].mode = "fk";
  expect(() => parseProject(project(a))).not.toThrow();
});
it("rejects nonuniform bound-piece ancestry in definitions and instance overrides", () => {
  const a = arm();
  a.nodes.push(node("carrier"));
  a.nodes[0].parentId = "carrier";
  a.nodes[2].transform.scale = [2, 1, 1];
  expect(() => parseProject(project(a))).toThrow(/positive uniform scale/);
  a.nodes[2].transform.scale = [1, 1, 1];
  const p = parseProject(project(a));
  p.instances[0].overrides.push({
    target: { kind: "node", occurrenceIds: [], id: "carrier" },
    propertyPath: ["transform", "scale"],
    value: [2, 1, 1],
  });
  expect(() => parseProject(p)).toThrow(/positive uniform scale/);
  p.instances[0].overrides[0].value = [2, 2, 2];
  expect(() => parseProject(p)).not.toThrow();
});
describe("deterministic FK and two-bone IK", () => {
  it.each([
    [2, 2, 0],
    [0, 3.5, 0],
    [0, 100, 0],
    [0, 0, 0],
    [0, 0.5, 0],
    [-1, 1, 1],
  ])("preserves both lengths for target %j", (x, y, z) => {
    const a = arm(),
      pose = emptyRigPose();
    pose.controls.goal = [x, y, z];
    const result = evaluateRig(a.rig!, pose),
      root = result.bones.get("root")!,
      mid = result.bones.get("mid")!;
    const start = position(root),
      joint = position(mid),
      end = new Vector3(0, 1.5, 0).applyMatrix4(mid);
    close(new Vector3(0, 2, 0).applyMatrix4(root), joint);
    expect(start.distanceTo(joint)).toBeCloseTo(2, 8);
    expect(joint.distanceTo(end)).toBeCloseTo(1.5, 8);
    if (result.feedback[0].reachable) close(end, new Vector3(x, y, z));
    expect(result.feedback[0].distance).toBeCloseTo(Math.hypot(x, y, z), 8);
  });
  it("uses pole direction and deterministic folded/collinear fallbacks, without carrying previous poses", () => {
    const a = arm();
    a.rig!.bones[1].length = 2;
    const pose = emptyRigPose();
    pose.controls.goal = [0, 0, 0];
    pose.controls.pole = [0, 0, 0];
    const original = JSON.stringify(a),
      first = evaluateRig(a.rig!, pose);
    const end = new Vector3(0, 2, 0).applyMatrix4(first.bones.get("mid")!);
    close(end, new Vector3());
    evaluateRig(a.rig!, {
      ...pose,
      controls: { goal: [2, 1, 0], pole: [0, 0, -3] },
    });
    expect(evaluateRig(a.rig!, pose).bones.get("mid")!.elements).toEqual(
      first.bones.get("mid")!.elements,
    );
    pose.controls.goal = [2, 2, 0];
    pose.controls.pole = [0, 0, 3];
    expect(
      position(evaluateRig(a.rig!, pose).bones.get("mid")!).z,
    ).toBeGreaterThan(0);
    pose.controls.pole = [0, 0, -3];
    expect(
      position(evaluateRig(a.rig!, pose).bones.get("mid")!).z,
    ).toBeLessThan(0);
    expect(JSON.stringify(a)).toBe(original);
  });
  it("ignores competing FK input on IK bones but uses rotations directly in FK mode", () => {
    const a = arm(),
      pose = emptyRigPose();
    pose.rotations.root = new Quaternion()
      .setFromAxisAngle(new Vector3(0, 0, 1), Math.PI / 2)
      .toArray();
    expect(evaluateRig(a.rig!, pose).bones.get("root")!.elements).toEqual(
      evaluateRig(a.rig!).bones.get("root")!.elements,
    );
    a.rig!.chains[0].mode = "fk";
    close(
      new Vector3(0, 2, 0).applyMatrix4(
        evaluateRig(a.rig!, pose).bones.get("root")!,
      ),
      new Vector3(-2, 0, 0),
    );
  });
  it("applies nested translated/rotated/scaled placement exactly once and isolates occurrences", () => {
    const a = arm(),
      outer: AssemblyAsset = {
        version: 1,
        id: "outer",
        name: "Outer",
        revision: 1,
        kind: "assembly",
        clips: [],
        rules: [],
        nodes: [
          {
            ...node("left", a.id),
            transform: { ...identityTransform(), position: [3, 0, 0] },
          },
          {
            ...node("right", a.id),
            transform: { ...identityTransform(), position: [-3, 0, 0] },
          },
        ],
      };
    const placement = {
      ...node("robot", "outer"),
      overrides: [],
      transform: {
        position: [10, 4, 2] as [number, number, number],
        rotation: new Quaternion()
          .setFromAxisAngle(new Vector3(0, 1, 0), 0.7)
          .toArray(),
        scale: [2, 2, 2] as [number, number, number],
      },
    };
    const doc = parseProject({
        ...createProject(),
        assets: [mesh(), a, outer],
        instances: [placement],
      }),
      original = JSON.stringify(doc);
    const graph = new SceneGraph(doc);
    try {
      const address = (side: string) => ({
        instanceId: "robot",
        address: { kind: "bone" as const, occurrenceIds: [side], id: "mid" },
      });
      const right = graph.lookup(address("right"))!.matrixWorld.clone();
      const posed = graph.setRigPose("robot", ["left"], emptyRigPose());
      const expected = matrixForTransform(placement.transform)
        .multiply(matrixForTransform(outer.nodes[0].transform))
        .multiply(posed.bones.get("mid")!);
      close(
        graph.lookup(address("left"))!.getWorldPosition(new Vector3()),
        position(expected),
      );
      expect(graph.lookup(address("right"))!.matrixWorld.elements).toEqual(
        right.elements,
      );
      graph.setRigPose("robot", ["left"], null);
      expect(JSON.stringify(doc)).toBe(original);
      expect(graph.diagnostics.some((d) => d.feature === "rig")).toBe(false);
    } finally {
      graph.dispose();
    }
  });
});
