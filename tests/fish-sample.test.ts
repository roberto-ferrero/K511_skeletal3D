import { it, expect } from "vitest";
import { SkinnedMesh } from "three";
import { decodeGlb } from "@k511/three";
// @ts-expect-error: plain ES module script without types.
import { buildFishGlb } from "../scripts/generate-fish.mjs";

it("generates a skinned fish whose body blends between spine bones, with three clips", async () => {
  const decoded = await decodeGlb(buildFishGlb() as Uint8Array);
  expect(decoded.info!.boneCount).toBe(6);
  expect(decoded.info!.clips.map((c) => c.name)).toEqual([
    "Nadar",
    "Nadar rápido",
    "Girar",
  ]);
  let skin: SkinnedMesh | undefined;
  decoded.scene.traverse((node) => {
    if (node instanceof SkinnedMesh) skin = node;
  });
  expect(skin).toBeDefined();
  const weights = skin!.geometry.getAttribute("skinWeight");
  let blended = 0;
  for (let i = 0; i < weights.count; i++) {
    const w = [0, 1, 2, 3].map((j) => weights.getComponent(i, j));
    expect(w.reduce((s, v) => s + v, 0)).toBeCloseTo(1, 5);
    if (w.filter((v) => v > 0.05).length > 1) blended++;
  }
  // Smooth skinning: many vertices follow more than one bone.
  expect(blended).toBeGreaterThan(weights.count / 4);
  decoded.dispose();
});
