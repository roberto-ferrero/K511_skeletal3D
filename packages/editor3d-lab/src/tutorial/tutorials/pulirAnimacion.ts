import type { Tutorial, TutorialAction, TutorialTarget } from "../types";
import { piezasResult } from "./piezasPersonaje";

/**
 * "Polish the animation": continues "From pieces to animated character".
 * It starts from its result (rebuilt at once, without bubbles) and adds an
 * Insert Pose keyframe, CUBICSPLINE curves with a tangent, a timeline event
 * and an event rule.
 *
 * Timeline411 controls are found by its own labels, in Spanish in every
 * language: "Desplegar objeto head", "rotation: 0.500s"…
 * Texts live in tutorialMessages.ts under tutorial.tutorials.pulir.
 */
const click = (target: TutorialTarget): TutorialAction => ({
  kind: "click",
  target,
});
const type = (
  target: TutorialTarget,
  value: string,
  submit = false,
): TutorialAction => ({ kind: "type", target, value, submit });
const bone = (name: string): TutorialTarget => ({ id: "rigBones", item: name });
const row = (label: string): TutorialTarget => ({
  id: "timelineRows",
  item: label,
});
const key = (label: string): TutorialTarget => ({
  id: "timelineKeys",
  item: label,
});
/** A labelled control of the timeline (toolbar fields, rows). */
const timeline = (label: string): TutorialTarget => ({
  id: "timeline",
  item: label,
});
/**
 * The timeline tree only renders the rows in view: scroll it until a row
 * (or a key of one) is there before pointing at it.
 */
const inView = (find: TutorialTarget): TutorialAction => ({
  kind: "scrollTo",
  target: { id: "timelineScroll" },
  find,
});
const SPLINE: TutorialAction[] = [
  click({ id: "timelinePreset" }),
  click({ id: "timelinePresetMenu", item: "CUBICSPLINE" }),
];
const FIRST_ARM_KEY = "rotation: 0.000s · Inicial (tiempo fijo)";
const RAISED_ARM_KEY = "rotation: 0.500s";
const OUT_TANGENT = timeline("Tangente de salida del keyframe seleccionado");
const FAMILY = "Gestos";
const CUE_LABEL = timeline("Etiqueta del evento seleccionado");

export const pulirAnimacion: Tutorial = {
  id: "pulir",
  files: ["character-piezas.glb"],
  // The first tutorial ends playing the wave: one more click pauses it.
  setup: [...piezasResult, click({ id: "timelinePlay" })],
  chapters: 4,
  steps: [
    // 1 · Starting point
    { id: "intro", chapter: 0, target: { id: "timeline" }, actions: [] },
    // 2 · Insert Pose
    {
      id: "autoKeyOff",
      chapter: 1,
      target: { id: "autoKey" },
      actions: [click({ id: "autoKey" })],
    },
    {
      id: "poseHead",
      chapter: 1,
      target: bone("head"),
      actions: [
        click(bone("head")),
        type({ id: "timelineTime" }, "0.5"),
        type({ id: "poseRotationZ" }, "15"),
        click({ id: "poseApply" }),
      ],
    },
    {
      id: "insertPose",
      chapter: 1,
      target: { id: "insertPose" },
      actions: [
        click({ id: "insertPose" }),
        { kind: "waitFor", target: row("Desplegar objeto head") },
      ],
    },
    {
      id: "headTrack",
      chapter: 1,
      target: { id: "timelineRows" },
      actions: [
        inView(row("Desplegar objeto head")),
        click(row("Desplegar objeto head")),
      ],
    },
    // 3 · CUBICSPLINE curves
    {
      id: "armTrack",
      chapter: 2,
      target: { id: "timelineRows" },
      actions: [
        click(row("Colapsar objeto head")),
        inView(row("Desplegar objeto upper_arm.L")),
        click(row("Desplegar objeto upper_arm.L")),
        inView(key(FIRST_ARM_KEY)),
      ],
    },
    {
      id: "selectKey",
      chapter: 2,
      target: key(FIRST_ARM_KEY),
      actions: [click(key(FIRST_ARM_KEY))],
    },
    {
      id: "spline",
      chapter: 2,
      target: { id: "timelinePreset" },
      actions: SPLINE,
    },
    {
      id: "tangent",
      chapter: 2,
      target: OUT_TANGENT,
      actions: [type(OUT_TANGENT, "0, 0, 0, 0")],
    },
    {
      id: "splineDown",
      chapter: 2,
      target: key(RAISED_ARM_KEY),
      actions: [click(key(RAISED_ARM_KEY)), ...SPLINE],
    },
    {
      id: "saveAnimation",
      chapter: 2,
      target: { id: "animationSave" },
      actions: [click({ id: "animationSave" })],
    },
    {
      id: "play",
      chapter: 2,
      target: { id: "timelineRows" },
      actions: [
        type({ id: "timelineTime" }, "0"),
        click({ id: "timelinePlay" }),
      ],
    },
    // 4 · Events
    {
      id: "family",
      chapter: 3,
      target: { id: "timelineRows" },
      actions: [
        // Pause the wave first: it plays in a loop.
        click({ id: "timelinePlay" }),
        inView(row("Añadir familia de eventos")),
        click(row("Añadir familia de eventos")),
        type(timeline("Nombre de la nueva familia de eventos"), FAMILY, true),
        { kind: "waitFor", target: row("Desplegar grupo Eventos") },
      ],
    },
    {
      id: "cue",
      chapter: 3,
      target: { id: "timelineRows" },
      actions: [
        type({ id: "timelineTime" }, "0.5"),
        inView(row("Desplegar grupo Eventos")),
        click(row("Desplegar grupo Eventos")),
        inView(row("Añadir keyframe a " + FAMILY)),
        click(row("Añadir keyframe a " + FAMILY)),
      ],
    },
    {
      id: "cueLabel",
      chapter: 3,
      target: CUE_LABEL,
      actions: [type(CUE_LABEL, "pico")],
    },
    {
      id: "saveEvents",
      chapter: 3,
      target: { id: "animationSave" },
      actions: [click({ id: "animationSave" })],
    },
    {
      id: "addRule",
      chapter: 3,
      target: { id: "eventAdd" },
      actions: [click({ id: "eventAdd" })],
    },
    {
      id: "rule",
      chapter: 3,
      target: { id: "eventRules", item: (t) => t("events.source") },
      actions: [],
    },
    {
      id: "saveAsset",
      chapter: 3,
      target: { id: "saveAsset" },
      actions: [click({ id: "saveAsset" })],
    },
    { id: "end", chapter: 3, target: { id: "eventRules" }, actions: [] },
  ],
};
