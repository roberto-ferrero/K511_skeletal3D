import type { Tutorial, TutorialStep } from "../types";
import {
  bone,
  boneForm,
  click,
  instance,
  libraryItem,
  newAnimation,
  rotateBone,
  row,
  type,
  waitFor,
} from "./helpers";

/**
 * "Rigid rig: a desk lamp": lamp.glb (scripts/generate-lamp.mjs) is four
 * solid pieces, each with its pivot at its joint. They become an Assembly3D
 * with a four-bone rig, every piece bound whole to its bone; a pose preview
 * and a short nod animation follow.
 *
 * Texts live in tutorialMessages.ts under tutorial.tutorials.rigido. Bone
 * lengths stop a little short of the next joint so that "Bind loose pieces"
 * binds each piece to its own bone, not to its parent's.
 */
const FILE = "lamp.glb";
const MODEL = "lamp";
const ASSEMBLY = (t: (key: string) => string) =>
  MODEL + " " + t("extract.part");
const HEAD_TRACK = row("Desplegar objeto ", "head");

const steps: TutorialStep[] = [
  // 1 · An asset made for rigid rigging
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
      waitFor(instance(MODEL)),
    ],
  },
  {
    id: "openModel",
    chapter: 0,
    target: instance(MODEL),
    actions: [
      { kind: "doubleClick", target: instance(MODEL) },
      waitFor(instance("head")),
    ],
  },
  {
    id: "selectPieces",
    chapter: 0,
    target: { id: "instancesTree" },
    actions: ["lower_arm", "upper_arm", "head"].map((piece) => ({
      kind: "ctrlClick" as const,
      target: instance(piece),
    })),
  },
  {
    id: "extract",
    chapter: 0,
    target: { id: "extractAssembly" },
    actions: [click({ id: "extractAssembly" })],
  },
  {
    id: "openAssembly",
    chapter: 0,
    target: libraryItem(ASSEMBLY),
    actions: [
      { kind: "doubleClick", target: libraryItem(ASSEMBLY) },
      waitFor({ id: "rigCreate" }),
      click({ id: "frameAll" }),
    ],
  },
  {
    id: "rename",
    chapter: 0,
    target: { id: "assetName" },
    actions: [
      type({ id: "assetName" }, (t) => t("tutorial.tutorials.rigido.asset")),
    ],
  },
  // 2 · Skeleton
  {
    id: "createRig",
    chapter: 1,
    target: { id: "rigCreate" },
    actions: [click({ id: "rigCreate" })],
  },
  {
    id: "baseBone",
    chapter: 1,
    target: { id: "rigAddRoot" },
    actions: [click({ id: "rigAddRoot" }), ...boneForm("base", [0, 0, 0], 0.1)],
  },
  {
    id: "lowerBone",
    chapter: 1,
    target: { id: "rigAddChild" },
    actions: [
      click({ id: "rigAddChild" }),
      ...boneForm("lower_arm", [0, 0.12, 0], 0.75),
    ],
  },
  {
    id: "upperBone",
    chapter: 1,
    target: { id: "rigAddChild" },
    actions: [
      click({ id: "rigAddChild" }),
      ...boneForm("upper_arm", [0, 0.8, 0], 0.65, 90),
    ],
  },
  {
    id: "headBone",
    chapter: 1,
    target: { id: "rigAddChild" },
    actions: [
      click({ id: "rigAddChild" }),
      ...boneForm("head", [0, 0.7, 0], 0.2, 90),
    ],
  },
  {
    id: "bind",
    chapter: 1,
    target: { id: "rigBindLoose" },
    actions: [click({ id: "rigBindLoose" })],
  },
  // 3 · Pose
  {
    id: "pose",
    chapter: 2,
    target: { id: "rigPose" },
    actions: [click({ id: "rigPose" })],
  },
  {
    id: "leanArm",
    chapter: 2,
    target: bone("lower_arm"),
    actions: [click(bone("lower_arm")), ...rotateBone(null, "X", 25)],
  },
  {
    id: "raiseArm",
    chapter: 2,
    target: bone("upper_arm"),
    actions: [click(bone("upper_arm")), ...rotateBone(null, "X", -30)],
  },
  // 4 · Animation
  {
    id: "resetPose",
    chapter: 2,
    target: { id: "rigResetPose" },
    actions: [click({ id: "rigResetPose" })],
  },
  {
    id: "newAnimation",
    chapter: 3,
    target: { id: "animationCreate" },
    actions: newAnimation((t) => t("tutorial.tutorials.rigido.animation")),
  },
  {
    id: "selectHead",
    chapter: 3,
    target: bone("head"),
    actions: [click(bone("head"))],
  },
  {
    id: "keyStart",
    chapter: 3,
    target: { id: "poseRotationX" },
    actions: [...rotateBone(0, "X", 0), waitFor(HEAD_TRACK)],
  },
  {
    id: "expandTrack",
    chapter: 3,
    target: HEAD_TRACK,
    actions: [click(HEAD_TRACK)],
  },
  {
    id: "keyNod",
    chapter: 3,
    target: { id: "timelineTime" },
    actions: rotateBone(0.5, "X", 40),
  },
  {
    id: "keyEnd",
    chapter: 3,
    target: { id: "timelineTime" },
    actions: rotateBone(1, "X", 0),
  },
  {
    id: "saveAnimation",
    chapter: 3,
    target: { id: "animationSave" },
    actions: [click({ id: "animationSave" })],
  },
  {
    id: "play",
    chapter: 3,
    target: { id: "timelinePlay" },
    actions: [type({ id: "timelineTime" }, 0), click({ id: "timelinePlay" })],
  },
  {
    id: "saveAsset",
    chapter: 3,
    target: { id: "saveAsset" },
    actions: [click({ id: "saveAsset" })],
  },
];

export const rigido: Tutorial = {
  id: "rigido",
  files: [FILE],
  chapters: 4,
  steps,
};
