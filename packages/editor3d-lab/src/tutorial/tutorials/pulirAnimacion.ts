import type { Tutorial, TutorialAction, TutorialTarget } from "../types";
import { piezasResult } from "./piezasPersonaje";

/**
 * "Polish the animation": continues "From pieces to animated character".
 * It starts from its result (rebuilt at once, without bubbles) and adds an
 * Insert Pose keyframe, smooth curves between keyframes and an event rule.
 *
 * Timeline411 controls are found by its own labels, in Spanish in every
 * language: "Desplegar objeto head", "rotation: 0.500s"…
 * Texts live in tutorialMessages.ts under tutorial.tutorials.pulir.
 */
const click = (target: TutorialTarget): TutorialAction => ({
  kind: "click",
  target,
});
const type = (target: TutorialTarget, value: string): TutorialAction => ({
  kind: "type",
  target,
  value,
});
const bone = (name: string): TutorialTarget => ({ id: "rigBones", item: name });
const row = (label: string): TutorialTarget => ({
  id: "timelineRows",
  item: label,
});
const key = (label: string): TutorialTarget => ({
  id: "timelineKeys",
  item: label,
});
/** Selects a keyframe and gives the segment that starts there a curve. */
function curve(keyLabel: string, preset: string): TutorialAction[] {
  return [
    click(key(keyLabel)),
    click({ id: "timelinePreset" }),
    click({ id: "timelinePresetMenu", item: preset }),
  ];
}
const FIRST_ARM_KEY = "rotation: 0.000s · Inicial (tiempo fijo)";
const RAISED_ARM_KEY = "rotation: 0.500s";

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
      actions: [click(row("Desplegar objeto head"))],
    },
    // 3 · Curves
    {
      id: "armTrack",
      chapter: 2,
      target: { id: "timelineRows" },
      actions: [
        click(row("Colapsar objeto head")),
        click(row("Desplegar objeto upper_arm.L")),
      ],
    },
    {
      id: "selectKey",
      chapter: 2,
      target: key(FIRST_ARM_KEY),
      actions: [click(key(FIRST_ARM_KEY))],
    },
    {
      id: "easeUp",
      chapter: 2,
      target: { id: "timelinePreset" },
      actions: [
        click({ id: "timelinePreset" }),
        click({ id: "timelinePresetMenu", item: "Ease In Out" }),
      ],
    },
    {
      id: "easeDown",
      chapter: 2,
      target: key(RAISED_ARM_KEY),
      actions: curve(RAISED_ARM_KEY, "Ease In Out"),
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
      id: "addRule",
      chapter: 3,
      target: { id: "eventAdd" },
      actions: [click({ id: "eventAdd" })],
    },
    { id: "rule", chapter: 3, target: { id: "eventRules" }, actions: [] },
    {
      id: "saveAsset",
      chapter: 3,
      target: { id: "saveAsset" },
      actions: [click({ id: "saveAsset" })],
    },
    { id: "end", chapter: 3, target: { id: "eventRules" }, actions: [] },
  ],
};
