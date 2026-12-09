import { it, expect } from "vitest";
import { SkinnedMesh } from "three";
import {
  decodeGlb,
  importedComponents,
  applyImportedOverrides,
  cloneModel,
  disposeInstanceModel,
  importClip,
  createClipTimeline,
  keyImportedComponent,
  sampleClip,
  clipSnapshot,
} from "@k511/three";
import { skinnedGlbFixture } from "./skinnedGlbFixture";
it("exposes the true hierarchy and edits cloned base nodes without detaching skins or altering source bytes", async () => {
  const bytes = skinnedGlbFixture(),
    before = bytes.slice(),
    decoded = await decodeGlb(bytes);
  const nodes = importedComponents(decoded.scene);
  expect(nodes.filter((n) => n.kind === "mesh")).toHaveLength(1);
  expect(nodes.filter((n) => n.kind === "bone")).toHaveLength(2);
  const tip = nodes.find((n) => n.name === "Tip")!;
  const clone = cloneModel(decoded.scene);
  applyImportedOverrides(clone, [
    {
      nodePath: tip.nodePath,
      transform: { ...tip.transform, position: [0.5, 1, 0] },
    },
  ]);
  const edited = importedComponents(clone).find((n) => n.id === tip.id)!;
  expect(edited.transform.position).toEqual([0.5, 1, 0]);
  let skin: SkinnedMesh | undefined;
  clone.traverse((node) => {
    if (node instanceof SkinnedMesh) skin = node;
  });
  expect(skin!.skeleton.bones).toHaveLength(2);
  expect(skin!.skeleton.bones.some((b) => b.position.x === 0.5)).toBe(true);
  expect(
    importedComponents(decoded.scene).find((n) => n.id === tip.id)!.transform
      .position,
  ).toEqual([0, 1, 0]);
  expect(bytes).toEqual(before);
  disposeInstanceModel(clone);
  decoded.dispose();
});
it("keys one imported property at the playhead atomically, respects base values for unanimated channels, and preserves undo/redo", async () => {
  const decoded = await decodeGlb(skinnedGlbFixture()),
    tip = importedComponents(decoded.scene).find((n) => n.name === "Tip")!;
  const clip = importClip(decoded.scene, 0, "res"),
    timeline = createClipTimeline(clip);
  timeline.getPlayer(clip.sheetId).seek(0.5);
  const next = keyImportedComponent(timeline, clip, tip, "scale", {
    ...tip.transform,
    scale: [2, 2, 2],
  });
  expect(
    sampleClip(timeline, next, 0.5).find(
      (p) => JSON.stringify(p.nodePath) === JSON.stringify(tip.nodePath),
    )!.scale,
  ).toEqual([2, 2, 2]);
  const tracks =
    timeline.document.sheetsById.clip.sequence!.tracksByObject[
      clip.bindings[0].objectKey
    ].trackIdByPropPath;
  // x, y and z of the scale are one track.
  expect(Object.keys(tracks).filter((k) => k.includes("scale"))).toEqual([
    '["scale"]',
  ]);
  timeline.editor.history.undo();
  expect(
    sampleClip(timeline, next, 0.5, () => ({
      ...tip.transform,
      scale: [3, 3, 3],
    }))[0].scale,
  ).toEqual([3, 3, 3]);
  timeline.editor.history.redo();
  const saved = clipSnapshot(next, timeline),
    restored = createClipTimeline(saved);
  expect(sampleClip(restored, saved, 0.5)[0].scale).toEqual([2, 2, 2]);
  restored.dispose();
  timeline.dispose();
  decoded.dispose();
});
