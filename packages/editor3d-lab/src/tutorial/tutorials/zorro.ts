import type { TFunction } from "i18next";
import type { Tutorial, TutorialAction, TutorialStep } from "../types";
import { click, instance, libraryItem, row, type, waitFor } from "./helpers";

/**
 * "The fox chases the butterfly": the fox from scripts/generate-fox-jump.mjs
 * (the Sketchfab fox with two clips, Correr and Saltar) and the Sketchfab
 * butterfly. A closed path is drawn, and the scene's timeline makes both
 * follow it: the butterfly ahead and up in the air, the fox running and
 * jumping twice.
 *
 * Texts live in tutorialMessages.ts under tutorial.tutorials.zorro. The fox
 * faces −X; the butterfly GLB is scaled 0.01 inside, hence its scale 5.
 */
const FOX_FILE = "low_poly_fox_run_jump.glb";
const BUTTERFLY_FILE = "animated_flying_fluttering_butterfly_loop.glb";
const FOX_MODEL = "low_poly_fox_run_jump";
const BUTTERFLY_MODEL = "animated_flying_fluttering_butterfly_loop";
const text = (key: string) => (t: TFunction) =>
  t("tutorial.tutorials.zorro." + key);
const fox = text("fox");
const butterfly = text("butterfly");
const route = text("route");
const RUN = "Correr";
const JUMP = "Saltar";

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
  {
    id: "openFox",
    chapter: 0,
    target: libraryItem(FOX_MODEL),
    actions: [
      { kind: "doubleClick", target: libraryItem(FOX_MODEL) },
      waitFor({ id: "rigPose" }),
      click({
        id: "viewOrientation",
        item: (t) => t("lookAlongAxis", { axis: "Z" }),
      }),
      click({ id: "frameAll" }),
      type({ id: "assetName" }, fox),
    ],
  },
  {
    id: "saveFox",
    chapter: 0,
    target: { id: "saveAsset" },
    actions: [
      click({ id: "saveAsset" }),
      click({ id: "backToScene" }),
      waitFor(instance(FOX_MODEL)),
    ],
  },
  // 2 · The route
  {
    id: "addPath",
    chapter: 1,
    target: { id: "addPath" },
    actions: [
      click({ id: "addPath" }),
      waitFor({ id: "pathPoints" }),
      type({ id: "assetName" }, route),
    ],
  },
  {
    id: "firstPoint",
    chapter: 1,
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
    chapter: 1,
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
    chapter: 1,
    target: { id: "pathClosed" },
    actions: [click({ id: "pathClosed" }), click({ id: "pathSmooth" })],
  },
  {
    id: "savePath",
    chapter: 1,
    target: { id: "saveAsset" },
    actions: [
      click({ id: "saveAsset" }),
      click({ id: "backToScene" }),
      waitFor(instance((t) => t("path.newName"))),
    ],
  },
  // 3 · The scene
  {
    id: "foxScale",
    chapter: 2,
    target: instance(FOX_MODEL),
    actions: [click(instance(FOX_MODEL)), ...nameAndScale(fox, 0.05)],
  },
  {
    id: "butterflyScale",
    chapter: 2,
    target: instance(BUTTERFLY_MODEL),
    actions: [click(instance(BUTTERFLY_MODEL)), ...nameAndScale(butterfly, 5)],
  },
  {
    id: "routeName",
    chapter: 2,
    target: instance((t) => t("path.newName")),
    actions: [
      click(instance((t) => t("path.newName"))),
      ...nameAndScale(route),
      click({ id: "frameAll" }),
      { kind: "wheel", target: { id: "viewport" }, steps: 4 },
    ],
  },
  // 4 · The scene's timeline
  {
    id: "duration",
    chapter: 3,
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
    chapter: 3,
    target: { id: "timelineAddSelection" },
    actions: addObject(fox, ["animation", "path", "progress", "forward"]),
  },
  {
    id: "foxStart",
    chapter: 3,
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
    chapter: 3,
    target: { id: "timelineRows" },
    actions: key(10, "progress", 0.94),
  },
  {
    id: "foxJumps",
    chapter: 3,
    target: { id: "timelineRows" },
    actions: [
      ...key(3, "animation", JUMP, true),
      ...key(4, "animation", RUN, true),
      ...key(6.5, "animation", JUMP, true),
      ...key(7.5, "animation", RUN, true),
      click(row("Colapsar objeto ", fox)),
    ],
  },
  {
    id: "addButterfly",
    chapter: 3,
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
    chapter: 3,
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
    chapter: 3,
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
    id: "saveProject",
    chapter: 3,
    target: { id: "saveProject" },
    actions: [],
  },
];

export const zorro: Tutorial = {
  id: "zorro",
  files: [FOX_FILE, BUTTERFLY_FILE],
  chapters: 4,
  steps,
};
