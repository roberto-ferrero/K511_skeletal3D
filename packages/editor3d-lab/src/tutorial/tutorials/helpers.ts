import type { TutorialAction, TutorialTarget, TutorialText } from "../types";

/** Small builders shared by the tutorials' step lists. */
export const click = (target: TutorialTarget): TutorialAction => ({
  kind: "click",
  target,
});
export const type = (
  target: TutorialTarget,
  value: TutorialText | number,
): TutorialAction => ({
  kind: "type",
  target,
  value: typeof value === "number" ? String(value) : value,
});
export const waitFor = (target: TutorialTarget): TutorialAction => ({
  kind: "waitFor",
  target,
});
/** One bone of the Rig panel's tree, by its name. */
export const bone = (name: string): TutorialTarget => ({
  id: "rigBones",
  item: name,
});
/** A row of the instances panel, by its name. */
export const instance = (name: TutorialText): TutorialTarget => ({
  id: "instancesTree",
  item: name,
});
/** A row of the asset library, by its name. */
export const libraryItem = (name: TutorialText): TutorialTarget => ({
  id: "libraryTree",
  item: name,
});
/**
 * A control of the timeline tree, by the label Timeline411 gives it, in
 * Spanish in every language ("Desplegar objeto tail", "Añadir keyframe a
 * position"…). `name` is appended: an object's name may follow the language.
 */
export const row = (
  label: string,
  name: TutorialText = "",
): TutorialTarget => ({
  id: "timelineRows",
  item: (t) => label + (typeof name === "string" ? name : name(t)),
});

/** Fills the bone form that Add root/child bone opens, and applies it. */
export function boneForm(
  name: string,
  origin: [number, number, number],
  length: number,
  rotationX = 0,
): TutorialAction[] {
  return [
    type({ id: "boneName" }, name),
    type({ id: "boneOriginX" }, origin[0]),
    type({ id: "boneOriginY" }, origin[1]),
    type({ id: "boneOriginZ" }, origin[2]),
    ...(rotationX ? [type({ id: "boneRotationX" }, rotationX)] : []),
    type({ id: "boneLength" }, length),
    click({ id: "boneApply" }),
  ];
}

/**
 * Moves the playhead (unless `time` is null) and applies an FK rotation of
 * the selected bone on one axis. With Auto-key on, inside an animation, that
 * records a keyframe; otherwise it is a preview.
 */
export function rotateBone(
  time: number | null,
  axis: "X" | "Z",
  angle: number,
): TutorialAction[] {
  return [
    ...(time === null ? [] : [type({ id: "timelineTime" }, time)]),
    type({ id: axis === "X" ? "poseRotationX" : "poseRotationZ" }, angle),
    click({ id: "poseApply" }),
  ];
}

/** Creates an animation with the given name and waits for its timeline. */
export function newAnimation(name: TutorialText): TutorialAction[] {
  return [
    click({ id: "animationCreate" }),
    type({ id: "animationName" }, name),
    click({ id: "animationSubmit" }),
    waitFor({ id: "timelineTime" }),
  ];
}
