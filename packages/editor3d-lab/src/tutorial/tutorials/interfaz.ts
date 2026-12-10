import type { Tutorial, TutorialTarget } from "../types";
import { click, instance, libraryItem, type, waitFor } from "./helpers";

/**
 * "The interface and the asset types": a tour of the panels with three
 * assets of different types side by side: a primitive and lamp.glb (both
 * MeshObject) and fish.glb (a RiggedAssembly with an imported skeleton).
 *
 * Texts live in tutorialMessages.ts under tutorial.tutorials.interfaz.
 */
const position = (axis: string): TutorialTarget => ({
  id: "transform",
  item: (t) => t("position") + " " + axis,
});

export const interfaz: Tutorial = {
  id: "interfaz",
  files: ["lamp.glb", "fish.glb"],
  chapters: 5,
  steps: [
    // 1 · Header
    { id: "welcome", chapter: 0, target: { id: "tutorials" }, actions: [] },
    {
      id: "project",
      chapter: 0,
      target: { id: "saveProject" },
      actions: [],
    },
    { id: "undo", chapter: 0, target: { id: "undo" }, actions: [] },
    // 2 · Library and asset types
    {
      id: "addPrimitive",
      chapter: 1,
      target: { id: "addPrimitive" },
      actions: [
        click({ id: "addPrimitive" }),
        click({ id: "primitiveCreate" }),
        waitFor({ id: "transform" }),
      ],
    },
    {
      id: "importLamp",
      chapter: 1,
      target: { id: "importGlb" },
      actions: [click({ id: "importGlb" })],
    },
    {
      id: "chooseLamp",
      chapter: 1,
      target: { id: "glbFile" },
      actions: [
        { kind: "pickFile", target: { id: "glbFile" }, file: "lamp.glb" },
        waitFor(instance("lamp")),
      ],
    },
    {
      id: "importFish",
      chapter: 1,
      target: { id: "importGlb" },
      actions: [click({ id: "importGlb" })],
    },
    {
      id: "chooseFish",
      chapter: 1,
      target: { id: "glbFile" },
      actions: [
        { kind: "pickFile", target: { id: "glbFile" }, file: "fish.glb" },
        waitFor(instance("fish")),
      ],
    },
    {
      id: "assetTypes",
      chapter: 1,
      target: { id: "libraryTree" },
      actions: [],
    },
    // 3 · Scene: instances, inspector and viewport
    {
      id: "instances",
      chapter: 2,
      target: { id: "instancesTree" },
      actions: [],
    },
    {
      id: "inspector",
      chapter: 2,
      target: { id: "transform" },
      // The three copies start at the origin: spread them out.
      actions: [
        click(instance("lamp")),
        type(position("X"), -1.5),
        click(instance((t) => t("shapes.box"))),
        type(position("X"), 1.5),
      ],
    },
    {
      id: "viewport",
      chapter: 2,
      target: { id: "frameAll" },
      actions: [click({ id: "frameAll" })],
    },
    {
      id: "tools",
      chapter: 2,
      target: { id: "toolRotate" },
      actions: [click({ id: "toolRotate" }), click({ id: "toolMove" })],
    },
    // 4 · Inside an asset
    {
      id: "openFish",
      chapter: 3,
      target: libraryItem("fish"),
      actions: [
        { kind: "doubleClick", target: libraryItem("fish") },
        waitFor({ id: "assetType" }),
      ],
    },
    {
      id: "assetType",
      chapter: 3,
      target: { id: "assetType" },
      actions: [],
    },
    {
      id: "animations",
      chapter: 3,
      target: { id: "animationList" },
      actions: [],
    },
    {
      id: "timeline",
      chapter: 3,
      target: { id: "timelinePlay" },
      actions: [click({ id: "timelinePlay" })],
    },
    {
      id: "back",
      chapter: 3,
      target: { id: "backToScene" },
      actions: [click({ id: "backToScene" }), waitFor({ id: "timelineTime" })],
    },
    // 5 · The scene's timeline
    {
      id: "sceneTimeline",
      chapter: 4,
      target: { id: "timeline" },
      actions: [],
    },
    { id: "end", chapter: 4, target: { id: "tutorials" }, actions: [] },
  ],
};
