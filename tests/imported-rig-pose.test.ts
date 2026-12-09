import { describe, it, expect } from "vitest";
import {
  decodeGlb,
  importedComponents,
  importClip,
  createClipTimeline,
  keyImportedComponents,
  importedTrackedChannels,
  sampleClip,
  clipSnapshot,
  mirroredSideName,
  copyImportedPose,
  pastedImportedRotations,
  assetClipCues,
  type ImportedComponent,
} from "@k511/three";
import { timelineEventsObjectKey } from "@tmog/timeline411/core";
import { skinnedGlbFixture } from "./skinnedGlbFixture";

const bone = (id: string, name: string): ImportedComponent => ({
  id,
  name,
  nodePath: [Number(id.replace(/\D/g, "")) || 0],
  parentId: null,
  kind: "bone",
  transform: { position: [0, 0, 0], rotation: [0, 0, 0, 1], scale: [1, 1, 1] },
  visible: true,
});

describe("posing imported skeletons like authored rigs", () => {
  it("pairs bone names with their other side", () => {
    expect(mirroredSideName("upper_arm.L")).toBe("upper_arm.R");
    expect(mirroredSideName("upper_armL")).toBe("upper_armR");
    expect(mirroredSideName("thighR")).toBe("thighL");
    expect(mirroredSideName("mixamorig:LeftHand")).toBe("mixamorig:RightHand");
    expect(mirroredSideName("hips")).toBe("hips");
    expect(mirroredSideName("HEAD")).toBe("HEAD");
  });

  it("copies rotations by name and pastes them mirrored on the partner bones", () => {
    const left = bone("n1", "armL"),
      right = bone("n2", "armR"),
      hips = bone("n3", "hips");
    const pose = (b: ImportedComponent) => ({
      ...b.transform,
      rotation: (b === left ? [0.1, 0.2, 0.3, 0.9] : [0, 0, 0, 1]) as [
        number,
        number,
        number,
        number,
      ],
    });
    const copy = copyImportedPose([left, right, hips], pose);
    const straight = pastedImportedRotations([left, right], copy, false);
    expect(straight.get("n1")).toEqual([0.1, 0.2, 0.3, 0.9]);
    const mirrored = pastedImportedRotations([left, right, hips], copy, true);
    expect(mirrored.get("n2")).toEqual([0.1, -0.2, -0.3, 0.9]);
    expect(mirrored.get("n1")).toEqual([0, -0, -0, 1]);
    expect(mirrored.get("n3")).toEqual([0, -0, -0, 1]);
  });

  it("inserts a pose for several bones as one undoable step, keeping tracked channels", async () => {
    const decoded = await decodeGlb(skinnedGlbFixture());
    const bones = importedComponents(decoded.scene).filter(
      (n) => n.kind === "bone",
    );
    expect(bones.length).toBe(2);
    const clip = importClip(decoded.scene, 0, "res"),
      timeline = createClipTimeline(clip);
    timeline.getPlayer(clip.sheetId).seek(0.5);
    const turned = [0, 0, Math.SQRT1_2, Math.SQRT1_2] as [
      number,
      number,
      number,
      number,
    ];
    const entries = bones.map((component) => ({
      component,
      channels: [
        ...new Set([
          "rotation" as const,
          ...importedTrackedChannels(timeline, clip, component),
        ]),
      ],
      transform: { ...component.transform, rotation: turned, nodePath: [9] },
    }));
    const undoBefore = timeline.editor.history.canUndo;
    const next = keyImportedComponents(timeline, clip, entries);
    for (const b of bones)
      expect(
        sampleClip(timeline, next, 0.5)
          .find(
            (p) => JSON.stringify(p.nodePath) === JSON.stringify(b.nodePath),
          )!
          .rotation.map((v) => Math.round(v * 1e6) / 1e6),
      ).toEqual(turned.map((v) => Math.round(v * 1e6) / 1e6));
    // One undo removes every bone's key.
    timeline.editor.history.undo();
    expect(timeline.editor.history.canUndo).toBe(undoBefore);
    timeline.dispose();
    decoded.dispose();
  });

  it("keeps timeline events with an imported clip and lists them for rules", async () => {
    const decoded = await decodeGlb(skinnedGlbFixture());
    const clip = importClip(decoded.scene, 0, "res"),
      timeline = createClipTimeline(clip);
    timeline.editor.transaction((tx) => {
      const family = tx.addEventFamily(clip.sheetId, "Golpe");
      tx.addEventCue(family, { position: 0.5, label: "impacto" });
    });
    const saved = clipSnapshot(clip, timeline);
    expect(
      saved.timeline &&
        JSON.stringify(saved.timeline).includes(timelineEventsObjectKey),
    ).toBe(true);
    const cues = assetClipCues({
      kind: "assembly",
      id: "a",
      name: "character",
      clips: [],
      importedClips: [saved],
    } as never);
    expect(cues.map((c) => [c.clipId, c.label, c.position])).toEqual([
      [saved.id, "impacto", 0.5],
    ]);
    timeline.dispose();
    decoded.dispose();
  });
});
