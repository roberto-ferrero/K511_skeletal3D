import { it, expect } from "vitest";
import {
  assemblyAsset,
  assemblyPlacement,
  createProject,
  DocumentStore,
  emptyAnimation,
  type AnimationClip,
} from "@k511/core";
import {
  addInstanceToTimeline,
  createInstanceTimeline,
  instanceClipSnapshot,
  sampleInstanceTimeline,
  meshElements,
} from "@k511/three";
import { getTimelineObjectPropertyCatalog } from "@tmog/timeline411/core";
import {
  appendMeshContent,
  meshDraftCandidate,
  projectMeshElements,
} from "../packages/editor3d-lab/src/meshDraft";
import { mesh } from "./fixtures";
it("adds a reference only, activates individual channels and undoes without deleting the reference", () => {
  const instance = assemblyPlacement("mesh", "one", "One");
  instance.transform.position = [2, 3, 4];
  const clip = emptyAnimation(
    assemblyAsset("scope", "Scope"),
    "motion",
    "Motion",
  ) as AnimationClip;
  const timeline = createInstanceTimeline(clip);
  const next = addInstanceToTimeline(timeline, clip, instance);
  expect(instanceClipSnapshot(next, timeline).targets).toHaveLength(1);
  expect(sampleInstanceTimeline(timeline, next)).toEqual([]);
  const object = timeline
    .composition("clip")
    .getObject(next.targets[0].objectKey)!;
  const catalog = getTimelineObjectPropertyCatalog(object)!;
  expect(catalog.getAvailableEntries()).toHaveLength(3);
  catalog.activate('["position"]');
  expect(sampleInstanceTimeline(timeline, next)[0].transform.position).toEqual([
    2, 3, 4,
  ]);
  expect(
    Object.keys(
      timeline.document.sheetsById.clip.sequence!.tracksByObject[object.id]
        .trackData,
    ),
  ).toHaveLength(1);
  expect(catalog.getAvailableEntries().map((e) => e.label)).toEqual([
    "rotation",
    "scale",
  ]);
  timeline.editor.history.undo();
  expect(sampleInstanceTimeline(timeline, next)).toEqual([]);
  expect(instanceClipSnapshot(next, timeline).targets).toHaveLength(1);
  timeline.dispose();
});
it("copies MeshObject elements privately with independent geometry settings and origin-relative placement", () => {
  const owner = mesh(),
    source = { ...mesh(), id: "source", name: "Source" };
  const elements = meshElements(owner);
  const project = { ...createProject(), assets: [owner, source] };
  const projection = projectMeshElements(project, owner, elements);
  const draft = { ...project, ...projection };
  const incoming = meshElements(source);
  incoming[0].transform.position = [1, 0, 0];
  const result = appendMeshContent(draft, owner, incoming, [2, 0, 0], []);
  const candidate = meshDraftCandidate(owner, result.document, elements);
  expect(candidate.elements).toHaveLength(2);
  expect(candidate.elements![1].transform.position).toEqual([3, 0, 0]);
  expect(candidate.elements![1]).not.toHaveProperty("assetId");
  incoming[0].material.color = "#ff0000";
  expect(candidate.elements![1].material.color).toBe("#42aaff");
  expect(source).not.toHaveProperty("elements");
  appendMeshContent(draft, owner, incoming, [0, 0, 0], []);
  expect(new Set(draft.instances.map((instance) => instance.name)).size).toBe(
    3,
  );
  expect(() => new DocumentStore(draft)).not.toThrow();
});
