import type {
  Tutorial,
  TutorialAction,
  TutorialStep,
  TutorialTarget,
} from "../types";

/**
 * "From pieces to animated character": character-piezas.glb (the character
 * cut into 11 pieces, each with its pivot at the joint) becomes an Assembly3D
 * with an 11-bone rig and a short wave animation.
 *
 * Texts live in tutorialMessages.ts under tutorial.tutorials.piezas.
 * Bone lengths are a little shorter than the distance to the next joint so
 * that "Bind loose pieces" binds each piece to its own bone, not the parent's.
 */
const FILE = "character-piezas.glb";
const PIECES = [
  "hips",
  "chest",
  "upper_armL",
  "upper_armR",
  "head",
  "forearmL",
  "forearmR",
  "thighL",
  "shinL",
  "thighR",
  "shinR",
];

const click = (target: TutorialTarget): TutorialAction => ({
  kind: "click",
  target,
});
const type = (
  target: TutorialTarget,
  value: string | number,
): TutorialAction => ({ kind: "type", target, value: String(value) });
const bone = (name: string): TutorialTarget => ({ id: "rigBones", item: name });
/** Disclosure of the arm's timeline track (Timeline411's own label). */
const ARM_TRACK: TutorialTarget = {
  id: "timelineRows",
  item: "Desplegar objeto upper_arm.L",
};

/** Fills the bone form that Add root/child bone opens, and applies it. */
function boneForm(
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

/** Moves the playhead and records the arm's rotation there. */
function armKey(time: number, angle: number): TutorialAction[] {
  return [
    type({ id: "timelineTime" }, time),
    type({ id: "poseRotationZ" }, angle),
    click({ id: "poseApply" }),
  ];
}

const steps: TutorialStep[] = [
  // 1 · Import GLB
  {
    id: "import",
    chapter: 0,
    target: { id: "importGlb" },
    actions: [click({ id: "importGlb" })],
  },
  {
    id: "chooseFile",
    chapter: 0,
    target: { id: "glbFile" },
    actions: [
      { kind: "pickFile", target: { id: "glbFile" }, file: FILE },
      {
        kind: "waitFor",
        target: { id: "instancesTree", item: "character-piezas" },
      },
    ],
  },
  // 2 · Select the pieces
  {
    id: "openModel",
    chapter: 1,
    target: { id: "instancesTree", item: "character-piezas" },
    actions: [
      {
        kind: "doubleClick",
        target: { id: "instancesTree", item: "character-piezas" },
      },
      { kind: "waitFor", target: { id: "instancesTree", item: "shinR" } },
    ],
  },
  {
    id: "selectPieces",
    chapter: 1,
    target: { id: "instancesTree" },
    actions: PIECES.slice(1).map((piece) => ({
      kind: "ctrlClick" as const,
      target: { id: "instancesTree" as const, item: piece },
    })),
  },
  // 3 · New Assembly3D from selection
  {
    id: "extract",
    chapter: 2,
    target: { id: "extractAssembly" },
    actions: [click({ id: "extractAssembly" })],
  },
  // 4 · Rig
  {
    id: "openAssembly",
    chapter: 3,
    target: {
      id: "libraryTree",
      item: (t) => "character-piezas " + t("extract.part"),
    },
    actions: [
      {
        kind: "doubleClick",
        target: {
          id: "libraryTree",
          item: (t) => "character-piezas " + t("extract.part"),
        },
      },
      { kind: "waitFor", target: { id: "rigCreate" } },
    ],
  },
  {
    id: "createRig",
    chapter: 3,
    target: { id: "rigCreate" },
    actions: [click({ id: "rigCreate" })],
  },
  {
    id: "rootBone",
    chapter: 3,
    target: { id: "rigAddRoot" },
    actions: [
      click({ id: "rigAddRoot" }),
      ...boneForm("hips", [0, 0.9, 0], 0.18),
    ],
  },
  {
    id: "chest",
    chapter: 3,
    target: { id: "rigAddChild" },
    actions: [
      click({ id: "rigAddChild" }),
      ...boneForm("chest", [0, 0.2, 0], 0.38),
    ],
  },
  {
    id: "head",
    chapter: 3,
    target: { id: "rigAddChild" },
    actions: [
      click({ id: "rigAddChild" }),
      ...boneForm("head", [0, 0.4, 0], 0.3),
    ],
  },
  {
    id: "upperArm",
    chapter: 3,
    target: bone("chest"),
    actions: [
      click(bone("chest")),
      click({ id: "rigAddChild" }),
      ...boneForm("upper_arm.L", [0.3, 0.35, 0], 0.3, 180),
    ],
  },
  {
    id: "forearm",
    chapter: 3,
    target: { id: "rigAddChild" },
    actions: [
      click({ id: "rigAddChild" }),
      ...boneForm("forearm.L", [0, 0.33, 0], 0.3),
    ],
  },
  {
    id: "mirrorArm",
    chapter: 3,
    target: bone("upper_arm.L"),
    actions: [click(bone("upper_arm.L")), click({ id: "rigMirror" })],
  },
  {
    id: "thigh",
    chapter: 3,
    target: bone("hips"),
    actions: [
      click(bone("hips")),
      click({ id: "rigAddChild" }),
      ...boneForm("thigh.L", [0.11, 0, 0], 0.38, 180),
    ],
  },
  {
    id: "shin",
    chapter: 3,
    target: { id: "rigAddChild" },
    actions: [
      click({ id: "rigAddChild" }),
      ...boneForm("shin.L", [0, 0.42, 0], 0.4),
    ],
  },
  {
    id: "mirrorLeg",
    chapter: 3,
    target: bone("thigh.L"),
    actions: [click(bone("thigh.L")), click({ id: "rigMirror" })],
  },
  {
    id: "bind",
    chapter: 3,
    target: { id: "rigBindLoose" },
    actions: [click({ id: "rigBindLoose" })],
  },
  // 5 · Animation in Pose with Auto-key
  {
    id: "newAnimation",
    chapter: 4,
    target: { id: "animationCreate" },
    actions: [
      click({ id: "animationCreate" }),
      {
        kind: "type",
        target: { id: "animationName" },
        value: (t) => t("tutorial.tutorials.piezas.animationName"),
      },
      click({ id: "animationSubmit" }),
      { kind: "waitFor", target: { id: "timelineTime" } },
    ],
  },
  {
    id: "pose",
    chapter: 4,
    target: { id: "rigPose" },
    actions: [click({ id: "rigPose" })],
  },
  {
    id: "autoKey",
    chapter: 4,
    target: { id: "autoKey" },
    actions: [],
  },
  {
    id: "selectArm",
    chapter: 4,
    target: bone("upper_arm.L"),
    actions: [click(bone("upper_arm.L"))],
  },
  {
    id: "keyStart",
    chapter: 4,
    target: { id: "poseRotationZ" },
    actions: [
      ...armKey(0, 0),
      // The first keyframe creates the bone's track, collapsed.
      { kind: "waitFor", target: ARM_TRACK },
    ],
  },
  {
    id: "expandTrack",
    chapter: 4,
    target: ARM_TRACK,
    actions: [click(ARM_TRACK)],
  },
  {
    id: "keyRaise",
    chapter: 4,
    target: { id: "timelineTime" },
    actions: armKey(0.5, -120),
  },
  {
    id: "keyEnd",
    chapter: 4,
    target: { id: "timelineTime" },
    actions: armKey(1, 0),
  },
  {
    id: "saveAnimation",
    chapter: 4,
    target: { id: "animationSave" },
    actions: [click({ id: "animationSave" })],
  },
  {
    id: "play",
    chapter: 4,
    target: { id: "timelinePlay" },
    actions: [type({ id: "timelineTime" }, 0), click({ id: "timelinePlay" })],
  },
  {
    id: "saveAsset",
    chapter: 4,
    target: { id: "saveAsset" },
    actions: [click({ id: "saveAsset" })],
  },
];

/**
 * Everything the tutorial does, in one list: the starting point of tutorials
 * that continue it (the rigged character with its saved wave).
 */
export const piezasResult: TutorialAction[] = steps.flatMap(
  (step) => step.actions,
);

export const piezasPersonaje: Tutorial = {
  id: "piezas",
  files: [FILE],
  chapters: 5,
  steps,
};
