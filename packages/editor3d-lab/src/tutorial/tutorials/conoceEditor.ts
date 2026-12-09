import type { Tutorial, TutorialAction, TutorialTarget } from "../types";

/**
 * "Get to know the editor": a short tour of the interface with no files.
 * It adds a box primitive so the viewport, the inspector and the timeline
 * have something to show.
 *
 * Texts live in tutorialMessages.ts under tutorial.tutorials.editor.
 */
const click = (target: TutorialTarget): TutorialAction => ({
  kind: "click",
  target,
});
/** The inspector's Position Y field (its label follows the language). */
const POSITION_Y: TutorialTarget = {
  id: "transform",
  item: (t) => t("position") + " Y",
};

export const conoceEditor: Tutorial = {
  id: "editor",
  files: [],
  chapters: 5,
  steps: [
    // 1 · Header
    { id: "welcome", chapter: 0, target: { id: "tutorials" }, actions: [] },
    {
      id: "saveProject",
      chapter: 0,
      target: { id: "saveProject" },
      actions: [],
    },
    {
      id: "openProject",
      chapter: 0,
      target: { id: "openProject" },
      actions: [],
    },
    { id: "undo", chapter: 0, target: { id: "undo" }, actions: [] },
    // 2 · Library and instances
    {
      id: "addPrimitive",
      chapter: 1,
      target: { id: "addPrimitive" },
      actions: [
        click({ id: "addPrimitive" }),
        click({ id: "primitiveCreate" }),
        { kind: "waitFor", target: { id: "transform" } },
      ],
    },
    { id: "library", chapter: 1, target: { id: "libraryTree" }, actions: [] },
    {
      id: "instances",
      chapter: 1,
      target: { id: "instancesTree" },
      actions: [],
    },
    // 3 · Viewport
    { id: "viewport", chapter: 2, target: { id: "viewport" }, actions: [] },
    {
      id: "rotate",
      chapter: 2,
      target: { id: "toolRotate" },
      actions: [click({ id: "toolRotate" })],
    },
    {
      id: "move",
      chapter: 2,
      target: { id: "toolMove" },
      actions: [click({ id: "toolMove" })],
    },
    {
      id: "frameSelection",
      chapter: 2,
      target: { id: "frameSelection" },
      actions: [click({ id: "frameSelection" })],
    },
    // 4 · Inspector
    {
      id: "transform",
      chapter: 3,
      target: { id: "transform" },
      actions: [{ kind: "type", target: POSITION_Y, value: "0.5" }],
    },
    {
      id: "animations",
      chapter: 3,
      target: { id: "animationList" },
      actions: [],
    },
    // 5 · Timeline
    {
      id: "addToTimeline",
      chapter: 4,
      target: { id: "timelineAddSelection" },
      actions: [
        click({ id: "timelineAddSelection" }),
        { kind: "waitFor", target: { id: "timelineRow" } },
      ],
    },
    { id: "track", chapter: 4, target: { id: "timelineRow" }, actions: [] },
    {
      id: "play",
      chapter: 4,
      target: { id: "timelinePlay" },
      actions: [click({ id: "timelinePlay" })],
    },
    { id: "end", chapter: 4, target: { id: "tutorials" }, actions: [] },
  ],
};
