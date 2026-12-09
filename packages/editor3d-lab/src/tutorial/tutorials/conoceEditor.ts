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
/** A Scale field of the inspector (its label follows the language). */
const scale = (axis: string): TutorialTarget => ({
  id: "transform",
  item: (t) => t("scale") + " " + axis,
});
const type = (target: TutorialTarget, value: string): TutorialAction => ({
  kind: "type",
  target,
  value,
});
/**
 * A control of the timeline tree, by the label Timeline411 gives it (in
 * Spanish in every language). `named` appends the box's name, which follows
 * the language: "Desplegar objeto Caja" / "Desplegar objeto Box".
 */
function row(label: string, named = false): TutorialTarget {
  return {
    id: "timelineRows",
    item: (t) => label + (named ? t("shapes.box") : ""),
  };
}
/** Opens the box's property picker and chooses a property to animate. */
function addProperty(property: string): TutorialAction[] {
  return [
    click(row("Añadir propiedad a ", true)),
    {
      kind: "select",
      target: row("Seleccionar propiedad para ", true),
      value: JSON.stringify([property]),
    },
  ];
}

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
      // Only explained: framing brings the camera so close that the box
      // would leave the view when the animation moves it.
      actions: [],
    },
    // 4 · Inspector
    {
      id: "transform",
      chapter: 3,
      target: { id: "transform" },
      // Half size: the box then stays in view while the animation moves it.
      actions: ["X", "Y", "Z"].map((axis) => type(scale(axis), "0.5")),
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
    {
      id: "addPosition",
      chapter: 4,
      target: row("Añadir propiedad a ", true),
      actions: addProperty("position"),
    },
    {
      id: "addRotation",
      chapter: 4,
      target: row("Añadir propiedad a ", true),
      actions: addProperty("rotation"),
    },
    {
      id: "expandTracks",
      chapter: 4,
      target: row("Desplegar objeto ", true),
      actions: [
        click(row("Desplegar objeto ", true)),
        click(row("Desplegar grupo position")),
      ],
    },
    {
      id: "keyEnd",
      chapter: 4,
      // The whole track list, so the bubble goes above it and every keyframe
      // can be seen as it is added.
      target: { id: "timelineRows" },
      actions: [
        type({ id: "timelineTime" }, "1"),
        click(row("Añadir keyframe a x")),
        type(row("Editar valor de x"), "1"),
        click(row("Añadir keyframe a rotation")),
        // 90° around Y, as the quaternion x, y, z, w.
        type(row("Editar valor de rotation"), "0, 0.7071, 0, 0.7071"),
      ],
    },
    {
      id: "play",
      chapter: 4,
      target: { id: "timelineRows" },
      actions: [
        type({ id: "timelineTime" }, "0"),
        click({ id: "timelinePlay" }),
      ],
    },
    { id: "end", chapter: 4, target: { id: "tutorials" }, actions: [] },
  ],
};
