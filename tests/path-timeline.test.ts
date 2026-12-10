import { getTimelineObjectPropertyCatalog } from "@tmog/timeline411/core";
import { describe, expect, it } from "vitest";
import {
  assemblyAsset,
  assemblyPlacement,
  emptyAnimation,
  pathAsset,
  smoothPathHandles,
  type AnimationClip,
  type PathAsset,
} from "@k511/core";
import {
  addInstanceToTimeline,
  createInstanceTimeline,
  followsPath,
  instanceClipSnapshot,
  instanceObjectKey,
  sampleInstanceTimeline,
} from "@k511/three";

/** A straight path 4 m along +X, placed 1 m up. */
function setup() {
  const base = pathAsset("path-asset", "Path");
  const path: PathAsset = smoothPathHandles({
    ...base,
    points: [
      base.points[0],
      { ...base.points[0], id: "point-2", position: [4, 0, 0] },
    ],
  });
  const pathInstance = assemblyPlacement(path.id, "path", "Path");
  pathInstance.transform.position = [0, 1, 0];
  const box = assemblyPlacement("mesh", "box", "Box");
  const clip = emptyAnimation(
    assemblyAsset("scope", "Scope"),
    "clip-id",
    "Move",
  ) as AnimationClip;
  const pathsOf = (id: string) =>
    id === box.id ? [{ id: pathInstance.id, name: pathInstance.name }] : [];
  const timeline = createInstanceTimeline(clip, undefined, undefined, pathsOf);
  const bound = addInstanceToTimeline(
    timeline,
    clip,
    box,
    undefined,
    undefined,
    pathsOf,
  );
  const key = instanceObjectKey(bound, box.id)!;
  const catalog = getTimelineObjectPropertyCatalog(
    timeline.composition(clip.sheetId).getObject(key),
  )!;
  return { path, pathInstance, box, timeline, bound, key, catalog };
}

describe("following a path in the timeline", () => {
  it("offers the path channels and moves the object along the curve", () => {
    const { path, pathInstance, box, timeline, bound, key, catalog } = setup();
    const ids = catalog.getAvailableEntries().map((e) => e.path[0]);
    expect(ids).toEqual(
      expect.arrayContaining(["path", "progress", "forward"]),
    );
    for (const entry of catalog.getAvailableEntries())
      if (["path", "progress"].includes(String(entry.path[0])))
        catalog.activate(entry.id);
    expect(followsPath(timeline, bound, box.id)).toBe(true);
    const sheet = bound.sheetId;
    const object =
      timeline.document.sheetsById[sheet].sequence!.tracksByObject[key];
    timeline.store.transaction("Bind", (tx) => {
      const pathTrack = object.trackIdByPropPath['["path"]'];
      const progressTrack = object.trackIdByPropPath['["progress"]'];
      const frame = (trackId: string, prop: string, value: unknown) =>
        timeline.document.sheetsById[sheet].sequence!.tracksByObject[key]
          .trackData[trackId].keyframes[0] &&
        tx.updateKeyframe(
          {
            sheetId: sheet,
            objectKey: key,
            trackId,
            keyframeId:
              timeline.document.sheetsById[sheet].sequence!.tracksByObject[key]
                .trackData[trackId].keyframes[0].id,
          },
          { value: value as never },
        );
      frame(pathTrack, "path", pathInstance.id);
      frame(progressTrack, "progress", 0.5);
    });
    const resolve = (id: string) =>
      id === pathInstance.id
        ? { asset: path, transform: pathInstance.transform }
        : undefined;
    const [pose] = sampleInstanceTimeline(timeline, bound, undefined, resolve);
    expect(pose.instanceId).toBe(box.id);
    pose.transform.position.forEach((v, i) =>
      expect(v).toBeCloseTo([2, 1, 0][i], 2),
    );
    // Facing +X: local +Z turned a quarter around Y.
    const [, y, , w] = pose.transform.rotation;
    expect(Math.abs(y)).toBeCloseTo(Math.SQRT1_2, 3);
    expect(Math.abs(w)).toBeCloseTo(Math.SQRT1_2, 3);
    // Without the path in the scene the object stays where it is.
    expect(
      sampleInstanceTimeline(timeline, bound, undefined, () => undefined)[0]
        .transform.position,
    ).toEqual(box.transform.position);
    // The bound clip saves and validates.
    expect(() => instanceClipSnapshot(bound, timeline)).not.toThrow();
  });
});
