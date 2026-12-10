import type { TFunction } from "i18next";
import type {
  Tutorial,
  TutorialAction,
  TutorialStep,
  TutorialTarget,
} from "../types";
import {
  bone,
  boneForm,
  click,
  instance,
  libraryItem,
  rotateBone,
  type,
  waitFor,
} from "./helpers";

/**
 * "Skinning rig: the fish": fish-mesh.glb (the fish of
 * scripts/generate-fish.mjs with no skeleton) becomes an Assembly3D named
 * Fish/Pez with a four-bone spine, its single mesh bound as a skin with
 * automatic weights, and a pose that bends it.
 *
 * Texts live in tutorialMessages.ts under tutorial.tutorials.piel. The fish
 * looks towards +z with its spine 0.6 m above the ground: the root bone
 * turns −90° on X so the chain runs from the head (z 0.95) to the tail fin.
 * The importer names the single mesh element "Fish_1".
 */
const FILE = "fish-mesh.glb";
const MODEL = "fish-mesh";
const MESH = "Fish_1";
/** The orientation gizmo's Y: the camera looks down on the fish. */
const TOP_VIEW: TutorialTarget = {
  id: "viewOrientation",
  item: (t) => t("lookAlongAxis", { axis: "Y" }),
};
export const fishName = (t: TFunction) => t("tutorial.tutorials.piel.asset");

const steps: TutorialStep[] = [
  // 1 · The fish as an Assembly3D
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
      waitFor(instance(MESH)),
    ],
  },
  {
    id: "extract",
    chapter: 0,
    target: { id: "extractAssembly" },
    actions: [click(instance(MESH)), click({ id: "extractAssembly" })],
  },
  {
    id: "openAssembly",
    chapter: 0,
    target: libraryItem(MESH),
    actions: [
      { kind: "doubleClick", target: libraryItem(MESH) },
      waitFor({ id: "rigCreate" }),
      click({ id: "frameAll" }),
    ],
  },
  {
    id: "rename",
    chapter: 0,
    target: { id: "assetName" },
    actions: [type({ id: "assetName" }, fishName)],
  },
  // 2 · Spine
  {
    id: "createRig",
    chapter: 1,
    target: { id: "rigCreate" },
    actions: [click({ id: "rigCreate" })],
  },
  {
    id: "headBone",
    chapter: 1,
    target: { id: "rigAddRoot" },
    actions: [
      click({ id: "rigAddRoot" }),
      ...boneForm("head", [0, 0.6, 0.95], 0.55, -90),
    ],
  },
  {
    id: "bodyBone",
    chapter: 1,
    target: { id: "rigAddChild" },
    actions: [
      click({ id: "rigAddChild" }),
      ...boneForm("body", [0, 0.55, 0], 0.55),
    ],
  },
  {
    id: "tailBone",
    chapter: 1,
    target: { id: "rigAddChild" },
    actions: [
      click({ id: "rigAddChild" }),
      ...boneForm("tail", [0, 0.55, 0], 0.55),
    ],
  },
  {
    id: "finBone",
    chapter: 1,
    target: { id: "rigAddChild" },
    actions: [
      click({ id: "rigAddChild" }),
      ...boneForm("fin", [0, 0.55, 0], 0.7),
    ],
  },
  // 3 · Skin
  {
    id: "selectMesh",
    chapter: 2,
    target: instance(MESH),
    actions: [click(instance(MESH))],
  },
  {
    id: "bindSkin",
    chapter: 2,
    target: { id: "rigBindSkin" },
    actions: [click({ id: "rigBindSkin" }), click({ id: "frameAll" })],
  },
  // 4 · Try it
  {
    id: "topView",
    chapter: 3,
    target: TOP_VIEW,
    actions: [click(TOP_VIEW)],
  },
  {
    id: "pose",
    chapter: 3,
    target: { id: "rigPose" },
    actions: [click({ id: "rigPose" })],
  },
  {
    id: "bendTail",
    chapter: 3,
    target: bone("tail"),
    actions: [click(bone("tail")), ...rotateBone(null, "Z", 30)],
  },
  {
    id: "bendFin",
    chapter: 3,
    target: bone("fin"),
    actions: [click(bone("fin")), ...rotateBone(null, "Z", 35)],
  },
  {
    id: "resetPose",
    chapter: 3,
    target: { id: "rigResetPose" },
    actions: [click({ id: "rigResetPose" })],
  },
  {
    id: "saveAsset",
    chapter: 3,
    target: { id: "saveAsset" },
    actions: [click({ id: "saveAsset" })],
  },
];

/**
 * Everything the tutorial does, in one list: the starting point of the
 * tutorial that animates the fish.
 */
export const pielResult: TutorialAction[] = steps.flatMap(
  (step) => step.actions,
);

export const piel: Tutorial = {
  id: "piel",
  files: [FILE],
  chapters: 4,
  steps,
};
