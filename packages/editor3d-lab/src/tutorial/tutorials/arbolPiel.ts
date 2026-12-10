import type {
  Tutorial,
  TutorialAction,
  TutorialStep,
  TutorialTarget,
} from "../types";

/**
 * "A tree that sways (skinning)": tree.glb (one continuous mesh, no
 * skeleton; see scripts/generate-tree.mjs) becomes an Assembly3D with a
 * three-bone trunk, the mesh is bound as a skin with automatic weights and
 * the middle bone is keyed so the whole tree sways.
 *
 * Texts live in tutorialMessages.ts under tutorial.tutorials.arbol.
 * The importer names the tree's single mesh element "Tree_1"; extracting one
 * element names the new Assembly3D after it.
 */
const FILE = "tree.glb";
const MODEL = "tree";
const MESH = "Tree_1";

const click = (target: TutorialTarget): TutorialAction => ({
  kind: "click",
  target,
});
const type = (
  target: TutorialTarget,
  value: string | number,
): TutorialAction => ({ kind: "type", target, value: String(value) });
const bone = (name: string): TutorialTarget => ({ id: "rigBones", item: name });
/** Disclosure of the middle bone's timeline track (Timeline411's label). */
const TRACK: TutorialTarget = {
  id: "timelineRows",
  item: "Desplegar objeto middle",
};

/** Fills the bone form that Add root/child bone opens, and applies it. */
function boneForm(
  name: string,
  origin: [number, number, number],
  length: number,
): TutorialAction[] {
  return [
    type({ id: "boneName" }, name),
    type({ id: "boneOriginX" }, origin[0]),
    type({ id: "boneOriginY" }, origin[1]),
    type({ id: "boneOriginZ" }, origin[2]),
    type({ id: "boneLength" }, length),
    click({ id: "boneApply" }),
  ];
}

/** Moves the playhead and records the middle bone's rotation there. */
function swayKey(time: number, angle: number): TutorialAction[] {
  return [
    type({ id: "timelineTime" }, time),
    type({ id: "poseRotationZ" }, angle),
    click({ id: "poseApply" }),
  ];
}

const steps: TutorialStep[] = [
  // 1 · Import the tree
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
      { kind: "waitFor", target: { id: "instancesTree", item: MODEL } },
    ],
  },
  // 2 · New Assembly3D with the mesh
  {
    id: "openModel",
    chapter: 1,
    target: { id: "instancesTree", item: MODEL },
    actions: [
      { kind: "doubleClick", target: { id: "instancesTree", item: MODEL } },
      { kind: "waitFor", target: { id: "instancesTree", item: MESH } },
    ],
  },
  {
    id: "selectMesh",
    chapter: 1,
    target: { id: "instancesTree", item: MESH },
    actions: [click({ id: "instancesTree", item: MESH })],
  },
  {
    id: "extract",
    chapter: 1,
    target: { id: "extractAssembly" },
    actions: [click({ id: "extractAssembly" })],
  },
  {
    id: "openAssembly",
    chapter: 1,
    target: { id: "libraryTree", item: MESH },
    actions: [
      { kind: "doubleClick", target: { id: "libraryTree", item: MESH } },
      { kind: "waitFor", target: { id: "rigCreate" } },
      // The whole tree in view, so the bend can be seen later.
      click({ id: "frameAll" }),
    ],
  },
  // 3 · Skeleton
  {
    id: "createRig",
    chapter: 2,
    target: { id: "rigCreate" },
    actions: [click({ id: "rigCreate" })],
  },
  {
    id: "rootBone",
    chapter: 2,
    target: { id: "rigAddRoot" },
    actions: [click({ id: "rigAddRoot" }), ...boneForm("trunk", [0, 0, 0], 1)],
  },
  {
    id: "middleBone",
    chapter: 2,
    target: { id: "rigAddChild" },
    actions: [
      click({ id: "rigAddChild" }),
      ...boneForm("middle", [0, 1, 0], 0.7),
    ],
  },
  {
    id: "topBone",
    chapter: 2,
    target: { id: "rigAddChild" },
    actions: [
      click({ id: "rigAddChild" }),
      ...boneForm("top", [0, 0.7, 0], 0.8),
    ],
  },
  // 4 · Bind as skin
  {
    id: "selectPiece",
    chapter: 3,
    target: { id: "instancesTree", item: MESH },
    actions: [click({ id: "instancesTree", item: MESH })],
  },
  {
    id: "bindSkin",
    chapter: 3,
    target: { id: "rigBindSkin" },
    actions: [click({ id: "rigBindSkin" }), click({ id: "frameAll" })],
  },
  // 5 · Sway animation
  {
    id: "newAnimation",
    chapter: 4,
    target: { id: "animationCreate" },
    actions: [
      click({ id: "animationCreate" }),
      {
        kind: "type",
        target: { id: "animationName" },
        value: (t) => t("tutorial.tutorials.arbol.animationName"),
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
    id: "selectBone",
    chapter: 4,
    target: bone("middle"),
    actions: [click(bone("middle"))],
  },
  {
    id: "keyStart",
    chapter: 4,
    target: { id: "poseRotationZ" },
    actions: [...swayKey(0, 20), { kind: "waitFor", target: TRACK }],
  },
  {
    id: "expandTrack",
    chapter: 4,
    target: TRACK,
    actions: [click(TRACK)],
  },
  {
    id: "keySway",
    chapter: 4,
    target: { id: "timelineTime" },
    actions: swayKey(0.5, -20),
  },
  {
    id: "keyEnd",
    chapter: 4,
    target: { id: "timelineTime" },
    actions: swayKey(1, 20),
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

export const arbolPiel: Tutorial = {
  id: "arbol",
  files: [FILE],
  chapters: 5,
  steps,
};
