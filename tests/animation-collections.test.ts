import { describe, it, expect } from "vitest";
import {
  assetAnimations,
  editAnimationCollection,
  emptyAnimation,
  putAnimation,
  animationName,
  importedResource,
  sceneAnimationScope,
  createProject,
  DocumentStore,
  prepareAssetPublication,
  parseProject,
  serializeProject,
  assemblyAsset,
  type AssetDefinition,
  type ImportedClip,
  type AssetClipEntry,
} from "@k511/core";
import { mesh } from "./fixtures";

const model = (): AssetDefinition => ({
  ...assemblyAsset("model", "Model"),
  importedModel: { resourceId: "res", info: { boneCount: 2, clips: [] } },
});
function source(
  asset: AssetDefinition,
  index: number,
  name: string,
): AssetClipEntry {
  const clip = {
    ...emptyAnimation(asset, "glb-clip-" + index, name),
    sourceIndex: index,
  } as ImportedClip;
  return { id: clip.id, name, clip, sourceIndex: index };
}
const project = (asset: AssetDefinition) => ({
  ...createProject(),
  assets: [asset],
  resources: [
    {
      id: "res",
      name: "model.glb",
      mimeType: "model/gltf-binary",
      byteLength: 4,
    },
  ],
});

describe("asset animation collections", () => {
  it("keeps legacy source IDs and overlays while giving duplicates independent data and selection IDs", () => {
    const asset = model(),
      sources = [source(asset, 0, "Walk"), source(asset, 1, "Idle")];
    const renamed = editAnimationCollection(asset, sources, {
      type: "rename",
      id: "glb-clip-0",
      name: "Walking",
    });
    expect(
      assetAnimations(renamed, sources).map((e) => [e.id, e.name]),
    ).toEqual([
      ["glb-clip-0", "Walking"],
      ["glb-clip-1", "Idle"],
    ]);
    const duplicate = editAnimationCollection(
      renamed,
      assetAnimations(renamed, sources),
      { type: "duplicate", id: "glb-clip-0", newId: "copy", name: "Fast walk" },
    );
    const clips = assetAnimations(duplicate, sources);
    expect(clips).toHaveLength(3);
    expect(clips[2].clip?.timeline).toEqual(clips[0].clip?.timeline);
    (
      clips[2].clip!.timeline.sheetsById.clip as {
        sequence: { length: number };
      }
    ).sequence.length = 3;
    expect(
      (
        clips[0].clip!.timeline.sheetsById.clip as {
          sequence: { length: number };
        }
      ).sequence.length,
    ).toBe(1);
    expect(sources[0].name).toBe("Walk");
    expect(clips[2].clip).toMatchObject({ id: "copy", sourceIndex: 0 });
  });
  it("suppresses a deleted source across serialization/reselection and restores it with publication undo", () => {
    const asset = model(),
      sources = [source(asset, 0, "Walk"), source(asset, 1, "Idle")];
    const store = new DocumentStore(project(asset));
    const removed = editAnimationCollection(asset, sources, {
      type: "delete",
      id: "glb-clip-0",
    });
    store.execute(
      prepareAssetPublication(store.document, {
        base: asset,
        candidate: removed,
      }),
    );
    const restored = parseProject(JSON.parse(serializeProject(store.document)));
    expect(
      assetAnimations(restored.assets[0], sources).map((c) => c.name),
    ).toEqual(["Idle"]);
    store.undo();
    expect(assetAnimations(store.document.assets[0], sources)).toHaveLength(2);
    store.redo();
    expect(assetAnimations(store.document.assets[0], sources)).toHaveLength(1);
    const last = editAnimationCollection(
      store.document.assets[0],
      assetAnimations(store.document.assets[0], sources),
      { type: "delete", id: "glb-clip-1" },
    );
    expect(assetAnimations(last, sources)).toEqual([]);
  });
  it("removes an imported duplicate without suppressing its original source", () => {
    const asset = model(),
      sources = [source(asset, 0, "Walk")];
    const copy = editAnimationCollection(asset, sources, {
      type: "duplicate",
      id: "glb-clip-0",
      newId: "copy",
      name: "Copy",
    });
    const result = editAnimationCollection(
      copy,
      assetAnimations(copy, sources),
      { type: "delete", id: "copy" },
    );
    expect(assetAnimations(result, sources).map((c) => c.id)).toEqual([
      "glb-clip-0",
    ]);
    expect(result.kind === "assembly" && result.hiddenImportedClips).toEqual(
      [],
    );
  });
  it("creates empty clips for Scene and assemblies, validates names and preserves IDs when renamed", () => {
    for (const asset of [
      sceneAnimationScope(createProject()),
      assemblyAsset("assembly", "Assembly"),
      model(),
    ]) {
      const next = editAnimationCollection(asset, [], {
        type: "create",
        id: "fresh",
        name: "  Wave  ",
      });
      const entries = assetAnimations(next);
      expect(entries[0]).toMatchObject({ id: "fresh", name: "Wave" });
      expect(entries[0].clip!.timeline.sheetsById.clip).toMatchObject({
        sequence: { length: 1, subUnitsPerUnit: 30, tracksByObject: {} },
      });
      expect(() => animationName(entries, "wave")).toThrow(
        "animation.invalidName",
      );
      for (const name of ["  ", "a".repeat(161)])
        expect(() => animationName(entries, name)).toThrow();
      const renamed = editAnimationCollection(next, entries, {
        type: "rename",
        id: "fresh",
        name: "Idle",
      });
      expect(assetAnimations(renamed)[0]).toMatchObject({
        id: "fresh",
        name: "Idle",
      });
      expect(parseProject(project(renamed)).assets[0]).toEqual(renamed);
    }
    expect(importedResource(mesh())).toBeNull();
    expect(assetAnimations(mesh())).toEqual([]);
    expect(() => emptyAnimation(mesh(), "no", "No")).toThrow(
      "animation.meshScope",
    );
  });
  it("blocks deletion of a referenced clip atomically and preserves references on rename", () => {
    let asset = assemblyAsset("assembly", "Assembly");
    asset = putAnimation(
      asset,
      emptyAnimation(asset, "idle", "Idle"),
    ) as typeof asset;
    asset.rules = [
      {
        id: "rule",
        source: { type: "complete", clipId: "idle" },
        action: { type: "stop", occurrenceIds: [] },
      },
    ];
    const store = new DocumentStore({ ...createProject(), assets: [asset] });
    const before = store.document;
    const removed = editAnimationCollection(asset, assetAnimations(asset), {
      type: "delete",
      id: "idle",
    });
    expect(() =>
      store.execute(
        prepareAssetPublication(store.document, {
          base: asset,
          candidate: removed,
        }),
      ),
    ).toThrow(/Missing event source clip/);
    expect(store.document).toEqual(before);
    expect(store.canUndo).toBe(false);
    const renamed = editAnimationCollection(asset, assetAnimations(asset), {
      type: "rename",
      id: "idle",
      name: "Rest",
    });
    store.execute(
      prepareAssetPublication(store.document, {
        base: asset,
        candidate: renamed,
      }),
    );
    expect(store.document.assets[0]).toMatchObject({
      rules: asset.rules,
      clips: [{ id: "idle", name: "Rest" }],
    });
  });
  it("allows deleting an unsupported source without discarding other clips or pretending to decode it", () => {
    const asset = model(),
      sources: AssetClipEntry[] = [
        {
          id: "glb-clip-0",
          name: "Unsupported",
          sourceIndex: 0,
          error: "CUBICSPLINE",
        },
      ];
    expect(() =>
      editAnimationCollection(asset, sources, {
        type: "duplicate",
        id: "glb-clip-0",
        newId: "copy",
        name: "Copy",
      }),
    ).toThrow("animation.unsupported");
    const removed = editAnimationCollection(asset, sources, {
      type: "delete",
      id: "glb-clip-0",
    });
    expect(assetAnimations(removed, sources)).toEqual([]);
  });
});
