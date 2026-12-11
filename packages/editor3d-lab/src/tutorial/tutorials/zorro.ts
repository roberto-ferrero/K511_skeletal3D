import type { TFunction } from "i18next";
import type { Tutorial, TutorialAction, TutorialStep } from "../types";
import {
  bone,
  click,
  instance,
  libraryItem,
  newAnimation,
  row,
  type,
  waitFor,
} from "./helpers";

/**
 * "The fox chases the butterfly": both Sketchfab models from the Object
 * library. The fox gets a looping Jump clip keyed on six bones and its root,
 * a closed path is drawn, and the scene's timeline makes both follow it: the
 * butterfly ahead and up in the air, the fox running and jumping twice.
 *
 * Texts live in tutorialMessages.ts under tutorial.tutorials.zorro. The fox
 * faces −X; its bones pitch on Z (+Z turns a leg backward and the body
 * nose-down). The butterfly GLB is scaled 0.01 inside, hence its scale 5.
 */
const FOX_FILE = "low_poly_fox_running_animation.glb";
const BUTTERFLY_FILE = "animated_flying_fluttering_butterfly_loop.glb";
const FOX_MODEL = "low_poly_fox_running_animation";
const BUTTERFLY_MODEL = "animated_flying_fluttering_butterfly_loop";
const text = (key: string) => (t: TFunction) =>
  t("tutorial.tutorials.zorro." + key);
const fox = text("fox");
const butterfly = text("butterfly");
const route = text("route");
const jump = text("jump");
const RUN = "Take 001";

/** Z rotations (degrees) of the Jump poses, and the root's height. */
type Pose = Record<string, number> & { y: number };
const crouch: Pose = {
  Body_01: -3.2,
  Tail1_03: -20.3,
  Frontleg_L_017: -83,
  Frontleg_R_021: 80.6,
  Hindleg_L_07: -35.6,
  Hindleg_R_012: -211.6,
  y: 0.01,
};
const takeOff: Pose = {
  Body_01: -17.2,
  Tail1_03: -30.3,
  Frontleg_L_017: -135,
  Frontleg_R_021: 37.6,
  Hindleg_L_07: 21.4,
  Hindleg_R_012: -156.6,
  y: 5,
};
const apex: Pose = {
  Body_01: -3.2,
  Tail1_03: -45.3,
  Frontleg_L_017: -123,
  Frontleg_R_021: 49.6,
  Hindleg_L_07: 9.4,
  Hindleg_R_012: -168.6,
  y: 7,
};
const landing: Pose = {
  Body_01: 8.8,
  Tail1_03: -32.3,
  Frontleg_L_017: -105,
  Frontleg_R_021: 59.6,
  Hindleg_L_07: -5.6,
  Hindleg_R_012: -183.6,
  y: 4,
};

/** Moves the playhead and keys every bone of a pose (Auto-key is on). */
function pose(time: number, values: Pose): TutorialAction[] {
  const actions: TutorialAction[] = [type({ id: "timelineTime" }, time)];
  for (const [name, angle] of Object.entries(values)) {
    if (name === "y") continue;
    actions.push(
      click(bone(name)),
      type({ id: "poseRotationZ" }, angle),
      click({ id: "poseApply" }),
    );
  }
  actions.push(
    click(bone("_rootJoint")),
    type({ id: "posePositionY" }, values.y),
    click({ id: "posePositionApply" }),
  );
  return actions;
}

/** Types a path point's position and applies it. */
const point = (x: number, z: number): TutorialAction[] => [
  type({ id: "pathPositionX" }, x),
  type({ id: "pathPositionY" }, 0),
  type({ id: "pathPositionZ" }, z),
  click({ id: "pathApply" }),
];

/** Renames the selected instance and gives it a uniform scale. */
const nameAndScale = (
  name: (t: TFunction) => string,
  scale?: number,
): TutorialAction[] => [
  type({ id: "instanceName" }, name),
  click({ id: "instanceRename" }),
  ...(scale === undefined
    ? []
    : ["X", "Y", "Z"].map(
        (axis): TutorialAction => ({
          kind: "type",
          target: { id: "transform", item: (t) => t("scale") + " " + axis },
          value: String(scale),
          submit: true,
        }),
      )),
];

/** One keyframe in the scene's timeline: playhead, key, value. */
function key(
  time: number,
  property: string,
  value: string | number | ((t: TFunction) => string),
  choice = false,
): TutorialAction[] {
  return [
    type({ id: "timelineTime" }, time),
    ...(time > 0 ? [click(row("Añadir keyframe a " + property))] : []),
    choice
      ? {
          kind: "select" as const,
          target: row("Editar valor de " + property),
          value: typeof value === "number" ? String(value) : value,
        }
      : {
          kind: "type" as const,
          target: row("Editar valor de " + property),
          value: typeof value === "number" ? String(value) : value,
          submit: true,
        },
  ];
}

/** Adds the selected object to the timeline with these properties. */
const addObject = (
  name: (t: TFunction) => string,
  properties: string[],
): TutorialAction[] => [
  click(instance(name)),
  click({ id: "timelineAddSelection" }),
  waitFor(row("Añadir propiedad a ", name)),
  ...properties.flatMap((property) => [
    click(row("Añadir propiedad a ", name)),
    {
      kind: "select" as const,
      target: row("Seleccionar propiedad para ", name),
      value: JSON.stringify([property]),
    },
  ]),
  click(row("Desplegar objeto ", name)),
];

const steps: TutorialStep[] = [
  // 1 · The models
  {
    id: "importFox",
    chapter: 0,
    target: { id: "importGlb" },
    actions: [
      click({ id: "importGlb" }),
      { kind: "pickFile", target: { id: "glbFile" }, file: FOX_FILE },
      waitFor(instance(FOX_MODEL)),
    ],
  },
  {
    id: "importButterfly",
    chapter: 0,
    target: { id: "importGlb" },
    actions: [
      click({ id: "importGlb" }),
      { kind: "pickFile", target: { id: "glbFile" }, file: BUTTERFLY_FILE },
      waitFor(instance(BUTTERFLY_MODEL)),
    ],
  },
  {
    id: "nameButterfly",
    chapter: 0,
    target: libraryItem(BUTTERFLY_MODEL),
    actions: [
      { kind: "doubleClick", target: libraryItem(BUTTERFLY_MODEL) },
      waitFor({ id: "saveAsset" }),
      type({ id: "assetName" }, butterfly),
      click({ id: "saveAsset" }),
      click({ id: "backToScene" }),
      waitFor(instance(BUTTERFLY_MODEL)),
    ],
  },
  // 2 · Jump
  {
    id: "openFox",
    chapter: 1,
    target: libraryItem(FOX_MODEL),
    actions: [
      { kind: "doubleClick", target: libraryItem(FOX_MODEL) },
      waitFor({ id: "rigPose" }),
      type({ id: "assetName" }, fox),
      click({
        id: "viewOrientation",
        item: (t) => t("lookAlongAxis", { axis: "Z" }),
      }),
      click({ id: "frameAll" }),
    ],
  },
  {
    id: "newJump",
    chapter: 1,
    target: { id: "animationCreate" },
    actions: [...newAnimation(jump), click({ id: "rigPose" })],
  },
  {
    id: "crouch",
    chapter: 1,
    target: { id: "rigBones" },
    actions: pose(0, crouch),
  },
  {
    id: "takeOff",
    chapter: 1,
    target: { id: "rigBones" },
    actions: pose(0.25, takeOff),
  },
  {
    id: "apex",
    chapter: 1,
    target: { id: "rigBones" },
    actions: pose(0.5, apex),
  },
  {
    id: "landing",
    chapter: 1,
    target: { id: "rigBones" },
    actions: pose(0.75, landing),
  },
  {
    id: "loop",
    chapter: 1,
    target: { id: "rigBones" },
    actions: pose(1, crouch),
  },
  {
    id: "saveJump",
    chapter: 1,
    target: { id: "animationSave" },
    actions: [click({ id: "animationSave" })],
  },
  {
    id: "saveFox",
    chapter: 1,
    target: { id: "saveAsset" },
    actions: [
      click({ id: "saveAsset" }),
      click({ id: "backToScene" }),
      waitFor(instance(FOX_MODEL)),
    ],
  },
  // 3 · The route
  {
    id: "addPath",
    chapter: 2,
    target: { id: "addPath" },
    actions: [
      click({ id: "addPath" }),
      waitFor({ id: "pathPoints" }),
      type({ id: "assetName" }, route),
    ],
  },
  {
    id: "firstPoint",
    chapter: 2,
    target: { id: "pathPoints" },
    actions: [
      click({
        id: "pathPoints",
        item: (t) => t("path.point", { n: 1 }),
      }),
      ...point(6, 0),
    ],
  },
  {
    id: "morePoints",
    chapter: 2,
    target: { id: "pathAdd" },
    actions: (
      [
        [0, -4],
        [-6, 0],
        [0, 4],
      ] as const
    ).flatMap(([x, z]) => [click({ id: "pathAdd" }), ...point(x, z)]),
  },
  {
    id: "close",
    chapter: 2,
    target: { id: "pathClosed" },
    actions: [click({ id: "pathClosed" }), click({ id: "pathSmooth" })],
  },
  {
    id: "savePath",
    chapter: 2,
    target: { id: "saveAsset" },
    actions: [
      click({ id: "saveAsset" }),
      click({ id: "backToScene" }),
      waitFor(instance((t) => t("path.newName"))),
    ],
  },
  // 4 · The scene
  {
    id: "foxScale",
    chapter: 3,
    target: instance(FOX_MODEL),
    actions: [click(instance(FOX_MODEL)), ...nameAndScale(fox, 0.05)],
  },
  {
    id: "butterflyScale",
    chapter: 3,
    target: instance(BUTTERFLY_MODEL),
    actions: [click(instance(BUTTERFLY_MODEL)), ...nameAndScale(butterfly, 5)],
  },
  {
    id: "routeName",
    chapter: 3,
    target: instance((t) => t("path.newName")),
    actions: [
      click(instance((t) => t("path.newName"))),
      ...nameAndScale(route),
      click({ id: "frameAll" }),
      { kind: "wheel", target: { id: "viewport" }, steps: 4 },
    ],
  },
  // 5 · The scene's timeline
  {
    id: "duration",
    chapter: 4,
    target: { id: "timelineDuration" },
    actions: [
      {
        kind: "type",
        target: { id: "timelineDuration" },
        value: "10",
        submit: true,
      },
    ],
  },
  {
    id: "addFox",
    chapter: 4,
    target: { id: "timelineAddSelection" },
    actions: addObject(fox, ["animation", "path", "progress", "forward"]),
  },
  {
    id: "foxStart",
    chapter: 4,
    target: { id: "timelineRows" },
    actions: [
      ...key(0, "path", route, true),
      ...key(0, "forward", "-X", true),
      ...key(0, "animation", RUN, true),
      ...key(0, "progress", 0),
    ],
  },
  {
    id: "foxEnd",
    chapter: 4,
    target: { id: "timelineRows" },
    actions: key(10, "progress", 0.94),
  },
  {
    id: "foxJumps",
    chapter: 4,
    target: { id: "timelineRows" },
    actions: [
      ...key(3, "animation", jump, true),
      ...key(4, "animation", RUN, true),
      ...key(6.5, "animation", jump, true),
      ...key(7.5, "animation", RUN, true),
      click(row("Colapsar objeto ", fox)),
    ],
  },
  {
    id: "addButterfly",
    chapter: 4,
    target: { id: "timelineAddSelection" },
    actions: addObject(butterfly, [
      "animation",
      "path",
      "progress",
      "forward",
      "position",
    ]),
  },
  {
    id: "butterflyStart",
    chapter: 4,
    target: { id: "timelineRows" },
    actions: [
      ...key(0, "path", route, true),
      ...key(0, "forward", "+Z", true),
      ...key(0, "animation", "Animation", true),
      ...key(0, "progress", 0.06),
      ...key(0, "position", "0, 1, 0"),
    ],
  },
  {
    id: "butterflyFlight",
    chapter: 4,
    target: { id: "timelineRows" },
    actions: [
      ...key(2.5, "position", "0, 1.5, 0"),
      ...key(5, "position", "0, 0.9, 0"),
      ...key(7.5, "position", "0, 1.4, 0"),
      ...key(10, "position", "0, 1, 0"),
      ...key(10, "progress", 1),
    ],
  },
  {
    id: "saveScene",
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
    id: "saveProject",
    chapter: 4,
    target: { id: "saveProject" },
    actions: [],
  },
];

export const zorro: Tutorial = {
  id: "zorro",
  files: [FOX_FILE, BUTTERFLY_FILE],
  chapters: 5,
  steps,
};
