import { describe, it, expect } from "vitest";
import {
  AnimationClip,
  Group,
  Bone,
  QuaternionKeyframeTrack,
  VectorKeyframeTrack,
  Quaternion,
  InterpolateDiscrete,
} from "three";
import {
  createProject,
  DocumentStore,
  prepareAssetPublication,
  parseProject,
  serializeProject,
  type AssetDefinition,
} from "@k511/core";
import {
  importClip,
  createClipTimeline,
  sampleClip,
  clipSnapshot,
  decodeGlb,
  cloneModel,
  ImportedAnimation,
  disposeInstanceModel,
} from "@k511/three";
import { timelineTypes } from "@tmog/timeline411/core";
import { skinnedGlbFixture } from "./skinnedGlbFixture";

describe("editable imported timelines", () => {
  it("preserves LINEAR quaternion shortest-arc interpolation, STEP and source key times", () => {
    const root = new Group(),
      bone = new Bone();
    bone.name = "Joint";
    root.add(bone);
    const angle = (2 * Math.PI) / 3,
      q = new Quaternion().setFromAxisAngle(
        { x: 0, y: 1, z: 0 } as never,
        angle,
      );
    const rotation = new QuaternionKeyframeTrack(
      "Joint.quaternion",
      [0, 0.83],
      [0, 0, 0, 1, q.x, q.y, q.z, q.w],
    );
    const pos = new VectorKeyframeTrack(
      "Joint.position",
      [0, 0.83],
      [0, 0, 0, 4, 0, 0],
    );
    pos.setInterpolation(InterpolateDiscrete);
    root.animations = [new AnimationClip("Turn", 1, [rotation, pos])];
    const clip = importClip(root, 0, "resource"),
      timeline = createClipTimeline(clip);
    const mid = sampleClip(timeline, clip, 0.415)[0];
    const expected = new Quaternion().slerp(q, 0.5);
    expect(
      new Quaternion().fromArray(mid.rotation).angleTo(expected),
    ).toBeLessThan(1e-7);
    expect(mid.position).toEqual([0, 0, 0]);
    expect(sampleClip(timeline, clip, 0.83)[0].position).toEqual([4, 0, 0]);
    expect(JSON.stringify(clip.timeline)).toContain("0.829999");
    const config = timelineTypes.quaternion();
    expect(
      config.interpolate(
        { x: 0, y: 0, z: 0, w: 1 },
        { x: 0, y: 0, z: 0, w: -1 },
        0.5,
      ),
    ).toEqual({ x: 0, y: 0, z: 0, w: 1 });
    expect(config.sanitize({ x: 0, y: 0, z: 0, w: 0 })).toBeUndefined();
    expect(config.sanitize({ x: 0, y: 2, z: 0, w: 2 })!.y).toBeCloseTo(
      Math.SQRT1_2,
    );
    timeline.dispose();
  });
  it("edits/inserts/moves/deletes keys with undo and publishes a serializable clip without changing GLB bytes", async () => {
    const bytes = skinnedGlbFixture(),
      copy = bytes.slice(),
      model = await decodeGlb(bytes);
    const clip = importClip(model.scene, 0, "res"),
      timeline = createClipTimeline(clip);
    const object = timeline
      .composition("clip")
      .getObject(clip.bindings[0].objectKey)!;
    const property = object.getProperty(["position"])!;
    const at = (x: number) => ({ x, y: 0, z: 0 });
    const original = structuredClone(timeline.document.sheetsById);
    const added = timeline.editor.transaction((tx) =>
      tx.addKeyframeAt(property, { position: 0.5, value: at(5) }),
    );
    expect(sampleClip(timeline, clip, 0.5)[0].position[0]).toBeCloseTo(5, 6);
    timeline.editor.transaction((tx) =>
      tx.updateKeyframe(added, { position: 0.6, value: at(6) }),
    );
    expect(sampleClip(timeline, clip, 0.6)[0].position[0]).toBeCloseTo(6, 6);
    timeline.editor.transaction((tx) => tx.removeKeyframe(added));
    timeline.editor.history.undo();
    expect(sampleClip(timeline, clip, 0.6)[0].position[0]).toBeCloseTo(6, 6);
    timeline.editor.history.undo();
    timeline.editor.history.undo();
    expect(timeline.document.sheetsById).toEqual(original);
    timeline.editor.history.redo();
    const saved = clipSnapshot(clip, timeline);
    const asset: AssetDefinition = {
      version: 1,
      id: "mesh",
      name: "Mesh",
      revision: 1,
      kind: "mesh",
      source: { type: "resource", resourceId: "res" },
      material: { color: "#ffffff" },
    };
    const store = new DocumentStore({
      ...createProject(),
      assets: [asset],
      resources: [
        {
          id: "res",
          name: "rig.glb",
          mimeType: "model/gltf-binary",
          byteLength: bytes.length,
        },
      ],
    });
    store.execute(
      prepareAssetPublication(store.document, {
        base: asset,
        candidate: { ...asset, importedClips: [saved] },
      }),
    );
    expect(parseProject(JSON.parse(serializeProject(store.document)))).toEqual(
      store.document,
    );
    expect(store.document.assets[0].revision).toBe(2);
    store.undo();
    expect(store.document.assets[0]).toEqual(asset);
    store.redo();
    const restored = createClipTimeline(
      (store.document.assets[0] as typeof asset).importedClips![0],
    );
    expect(sampleClip(restored, saved, 0.5)[0].position[0]).toBeCloseTo(5, 6);
    expect(bytes).toEqual(copy);
    restored.dispose();
    timeline.dispose();
    model.dispose();
  });
  it("applies authored poses only to the addressed clone and restores the original rest pose", async () => {
    const model = await decodeGlb(skinnedGlbFixture(true)),
      clip = importClip(model.scene, 0, "res"),
      timeline = createClipTimeline(clip);
    const a = cloneModel(model.scene),
      b = cloneModel(model.scene),
      preview = new ImportedAnimation(a);
    const sourceNode = clip.bindings[0].nodePath.reduce(
      (n, i) => n.children[i],
      model.scene,
    );
    const an = clip.bindings[0].nodePath.reduce((n, i) => n.children[i], a);
    const bn = clip.bindings[0].nodePath.reduce((n, i) => n.children[i], b);
    const before = sourceNode.position.clone();
    preview.applyPose(sampleClip(timeline, clip, 1));
    expect(an.position.x).toBe(2);
    expect(bn.position).toEqual(before);
    expect(sourceNode.position).toEqual(before);
    preview.applyPose(null);
    expect(an.position).toEqual(before);
    timeline.dispose();
    preview.dispose();
    disposeInstanceModel(a);
    disposeInstanceModel(b);
    model.dispose();
  });
  it("keeps cubic tracks as spline keys with their tangents and leaves the source untouched", () => {
    const root = new Group(),
      node = new Group();
    node.name = "node";
    root.add(node);
    // glTF CUBICSPLINE: in-tangent, value, out-tangent for each key.
    const values = [0, 0, 0, 0, 0, 0, 3, 0, 0, 3, 0, 0, 2, 4, 6, 0, 0, 0];
    const track = new VectorKeyframeTrack("node.position", [0, 1], values);
    const hermite = (
      t: number,
      p0: number,
      m0: number,
      p1: number,
      m1: number,
    ) =>
      (2 * t ** 3 - 3 * t ** 2 + 1) * p0 +
      (t ** 3 - 2 * t ** 2 + t) * m0 +
      (-2 * t ** 3 + 3 * t ** 2) * p1 +
      (t ** 3 - t ** 2) * m1;
    const factory = () => ({
      evaluate: (time: number) => [
        hermite(time, 0, 3, 2, 3),
        hermite(time, 0, 0, 4, 0),
        hermite(time, 0, 0, 6, 0),
      ],
    });
    (track as unknown as { createInterpolant: unknown }).createInterpolant =
      Object.assign(factory, {
        isInterpolantFactoryMethodGLTFCubicSpline: true,
      });
    root.animations = [new AnimationClip("Cubic", 1, [track])];
    const clip = importClip(root, 0, "res");
    expect(root.animations[0].tracks[0]).toBe(track);
    expect(Array.from(track.values)).toEqual(values);
    const timeline = createClipTimeline(clip);
    const at = (time: number) => sampleClip(timeline, clip, time)[0].position;
    expect(at(0)).toEqual([0, 0, 0]);
    expect(at(1)).toEqual([2, 4, 6]);
    // The two original keys stay, as CUBICSPLINE with the GLB's tangents.
    const sheet = clip.timeline.sheetsById[clip.sheetId] as {
      sequence: {
        tracksByObject: Record<
          string,
          { trackData: Record<string, { keyframes: Record<string, unknown>[] }> }
        >;
      };
    };
    // One position track: x, y, z share the keys and their tangents.
    const tracks = Object.values(
      Object.values(sheet.sequence.tracksByObject)[0]!.trackData,
    );
    expect(tracks).toHaveLength(1);
    const keys = tracks[0]!.keyframes;
    expect(
      keys.map((k) => [k.position, k.type, k.inTangent, k.outTangent]),
    ).toEqual([
      [0, "spline", { x: 0, y: 0, z: 0 }, { x: 3, y: 0, z: 0 }],
      [1, "spline", { x: 3, y: 0, z: 0 }, { x: 0, y: 0, z: 0 }],
    ]);
    // So the curve is exact everywhere, not only on a frame grid.
    expect(at(0.5)[0]).toBeCloseTo(hermite(0.5, 0, 3, 2, 3), 9);
    expect(at(0.4)[1]).toBeCloseTo(hermite(0.4, 0, 0, 4, 0), 9);
    expect(at(0.37)[2]).toBeCloseTo(hermite(0.37, 0, 0, 6, 0), 9);
    // A straight line between the ends would give 1.6, not the curve's value.
    expect(Math.abs(at(0.4)[1] - 1.6)).toBeGreaterThan(0.15);
    timeline.dispose();
  });
});
