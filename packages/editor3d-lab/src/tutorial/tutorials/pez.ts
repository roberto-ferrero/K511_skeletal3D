import type { TFunction } from "i18next";
import type { Tutorial, TutorialAction, TutorialStep } from "../types";
import {
  bone,
  click,
  instance,
  libraryItem,
  newAnimation,
  rotateBone,
  row,
  type,
  waitFor,
} from "./helpers";
import { fishName, pielResult } from "./piel";

/**
 * "Swim and jump": continues "Skinning rig: the fish". Its setup replays
 * that tutorial at once, so it starts inside the skinned fish. Two clips are
 * keyed on the spine (Swim: the tail and fin sway on Z; Jump: the body and
 * tail arch on X), then the fish is placed in the scene and the scene's
 * timeline moves it, plays Swim, switches to Jump while it leaps and back to
 * Swim, through the instance's "animation" channel.
 *
 * Texts live in tutorialMessages.ts under tutorial.tutorials.pez.
 */
const swim = (t: TFunction) => t("tutorial.tutorials.pez.swim");
const jump = (t: TFunction) => t("tutorial.tutorials.pez.jump");
const track = (name: string) => row("Desplegar objeto ", name);

/** A scene keyframe: the playhead, then each row's key and value. */
function sceneKey(
  time: number,
  position: string,
  clip?: (t: TFunction) => string,
): TutorialAction[] {
  return [
    type({ id: "timelineTime" }, time),
    ...(time > 0 ? [click(row("Añadir keyframe a position"))] : []),
    type(row("Editar valor de position"), position),
    ...(clip
      ? [
          ...(time > 0 ? [click(row("Añadir keyframe a animation"))] : []),
          {
            kind: "select" as const,
            target: row("Editar valor de animation"),
            value: clip,
          },
        ]
      : []),
  ];
}

const steps: TutorialStep[] = [
  // 1 · Swim
  { id: "intro", chapter: 0, target: { id: "rigBones" }, actions: [] },
  {
    id: "newSwim",
    chapter: 0,
    target: { id: "animationCreate" },
    actions: [...newAnimation(swim), click({ id: "rigPose" })],
  },
  {
    id: "swimTail",
    chapter: 0,
    target: bone("tail"),
    actions: [
      click(bone("tail")),
      ...rotateBone(0, "Z", 20),
      ...rotateBone(0.5, "Z", -20),
      ...rotateBone(1, "Z", 20),
      waitFor(track("tail")),
    ],
  },
  {
    id: "swimFin",
    chapter: 0,
    target: bone("fin"),
    actions: [
      click(bone("fin")),
      ...rotateBone(0, "Z", -25),
      ...rotateBone(0.5, "Z", 25),
      ...rotateBone(1, "Z", -25),
    ],
  },
  {
    id: "swimTrack",
    chapter: 0,
    target: track("fin"),
    actions: [click(track("fin"))],
  },
  {
    id: "saveSwim",
    chapter: 0,
    target: { id: "animationSave" },
    actions: [click({ id: "animationSave" })],
  },
  // 2 · Jump
  {
    id: "newJump",
    chapter: 1,
    target: { id: "animationCreate" },
    actions: newAnimation(jump),
  },
  {
    id: "jumpBody",
    chapter: 1,
    target: bone("body"),
    actions: [
      click(bone("body")),
      ...rotateBone(0, "X", 0),
      ...rotateBone(0.5, "X", -20),
      ...rotateBone(1, "X", 0),
    ],
  },
  {
    id: "jumpTail",
    chapter: 1,
    target: bone("tail"),
    actions: [
      click(bone("tail")),
      ...rotateBone(0, "X", 0),
      ...rotateBone(0.5, "X", -30),
      ...rotateBone(1, "X", 0),
    ],
  },
  {
    id: "saveJump",
    chapter: 1,
    target: { id: "animationSave" },
    actions: [click({ id: "animationSave" })],
  },
  {
    id: "saveAsset",
    chapter: 1,
    target: { id: "saveAsset" },
    actions: [click({ id: "saveAsset" })],
  },
  // 3 · Into the scene
  {
    id: "back",
    chapter: 2,
    target: { id: "backToScene" },
    actions: [click({ id: "backToScene" }), waitFor(instance("fish-mesh"))],
  },
  {
    id: "removeModel",
    chapter: 2,
    target: instance("fish-mesh"),
    actions: [click(instance("fish-mesh")), click({ id: "deleteSelection" })],
  },
  {
    id: "place",
    chapter: 2,
    target: libraryItem(fishName),
    actions: [
      click(libraryItem(fishName)),
      click({ id: "placeAsset" }),
      click({ id: "placeInstance" }),
      waitFor(instance(fishName)),
      // The whole swim in view: frame the fish, then step back.
      // From the side (X) the leap can be seen.
      click({
        id: "viewOrientation",
        item: (t) => t("lookAlongAxis", { axis: "X" }),
      }),
      click({ id: "frameAll" }),
      { kind: "wheel", target: { id: "viewport" }, steps: 6 },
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
        value: "4",
        submit: true,
      },
    ],
  },
  {
    id: "addToTimeline",
    chapter: 3,
    target: { id: "timelineAddSelection" },
    actions: [
      click(instance(fishName)),
      click({ id: "timelineAddSelection" }),
      waitFor({ id: "timelineRow" }),
    ],
  },
  {
    id: "addChannels",
    chapter: 3,
    target: row("Añadir propiedad a ", fishName),
    actions: ["animation", "position"].flatMap((property) => [
      click(row("Añadir propiedad a ", fishName)),
      {
        kind: "select" as const,
        target: row("Seleccionar propiedad para ", fishName),
        value: JSON.stringify([property]),
      },
    ]),
  },
  {
    id: "expand",
    chapter: 3,
    target: row("Desplegar objeto ", fishName),
    actions: [click(row("Desplegar objeto ", fishName))],
  },
  {
    id: "keyStart",
    chapter: 3,
    target: { id: "timelineRows" },
    actions: sceneKey(0, "0, 0, -2", swim),
  },
  {
    id: "keyTakeOff",
    chapter: 3,
    target: { id: "timelineRows" },
    actions: sceneKey(1.5, "0, 0, 0", jump),
  },
  {
    id: "keyPeak",
    chapter: 3,
    target: { id: "timelineRows" },
    actions: sceneKey(2, "0, 1.2, 0.6"),
  },
  {
    id: "keyLand",
    chapter: 3,
    target: { id: "timelineRows" },
    actions: sceneKey(2.5, "0, 0, 1.2", swim),
  },
  {
    id: "keyEnd",
    chapter: 3,
    target: { id: "timelineRows" },
    actions: sceneKey(4, "0, 0, 3"),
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
];

export const pez: Tutorial = {
  id: "pez",
  files: ["fish-mesh.glb"],
  setup: pielResult,
  chapters: 4,
  steps,
};
