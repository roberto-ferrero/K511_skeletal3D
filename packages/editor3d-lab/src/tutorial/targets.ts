/**
 * Every place of the interface a tutorial can point at, in one registry.
 *
 * Most entries are `data-tour` markers placed in the components on purpose,
 * so that tutorials keep working when labels, languages or layout change.
 * A few belong to Timeline411, which is not ours to mark, and use its own
 * class names. When the interface changes, update the markers or this table;
 * `tests/tutorials.test.ts` fails when a marker used here disappears.
 */
export const tutorialTargets = {
  tutorials: '[data-tour="tutorials"]',
  saveProject: '[data-tour="save-project"]',
  openProject: '[data-tour="open-project"]',
  undo: '[data-tour="undo"]',
  addPrimitive: '[data-tour="add-primitive"]',
  primitiveCreate: '[data-tour="primitive-create"]',
  viewport: '[data-tour="viewport"]',
  toolMove: '[data-tour="tool-translate"]',
  toolRotate: '[data-tour="tool-rotate"]',
  frameSelection: '[data-tour="frame-selection"]',
  transform: '[data-tour="transform"]',
  animationList: '[data-tour="animation-list"]',
  timelineAddSelection: '[data-tour="timeline-add-selection"]',
  insertPose: '[data-tour="insert-pose"]',
  eventAdd: '[data-tour="event-add"]',
  eventRules: '[data-tour="event-rules"]',
  timeline: '[data-tour="timeline"]',
  importGlb: '[data-tour="import-glb"]',
  glbFile: 'input[data-tour="glb-file"]',
  libraryTree: '[data-tour="library-tree"]',
  instancesTree: '[data-tour="instances-tree"]',
  extractAssembly: '[data-tour="extract-assembly"]',
  saveAsset: '[data-tour="save-asset"]',
  frameAll: '[data-tour="frame-all"]',
  viewOrientation: '[data-tour="view-orientation"]',
  rigCreate: '[data-tour="rig-create"]',
  rigPose: '[data-tour="rig-pose"]',
  rigResetPose: '[data-tour="rig-reset-pose"]',
  rigBones: '[data-tour="rig-bones"]',
  rigAddRoot: '[data-tour="rig-add-root"]',
  rigAddChild: '[data-tour="rig-add-child"]',
  rigMirror: '[data-tour="rig-mirror"]',
  rigBindLoose: '[data-tour="rig-bind-loose"]',
  rigBindSkin: '[data-tour="rig-bind-skin"]',
  backToScene: '[data-tour="back-to-scene"]',
  placeAsset: '[data-tour="place-asset"]',
  placeInstance: '[data-tour="place-instance"]',
  deleteSelection: '[data-tour="delete-selection"]',
  assetName: 'input[data-tour="asset-name"]',
  assetType: '[data-tour="asset-type"]',
  boneName: 'input[data-tour="bone-name"]',
  boneOriginX: 'input[data-tour="bone-origin-x"]',
  boneOriginY: 'input[data-tour="bone-origin-y"]',
  boneOriginZ: 'input[data-tour="bone-origin-z"]',
  boneRotationX: 'input[data-tour="bone-rotation-x"]',
  boneLength: 'input[data-tour="bone-length"]',
  boneApply: '[data-tour="bone-apply"]',
  poseRotationX: 'input[data-tour="pose-rotation-x"]',
  poseRotationZ: 'input[data-tour="pose-rotation-z"]',
  poseApply: '[data-tour="pose-rotation-apply"]',
  animationCreate: '[data-tour="animation-create"]',
  animationName: 'input[data-tour="animation-name"]',
  animationSubmit: '[data-tour="animation-submit"]',
  animationSave: '[data-tour="animation-save"]',
  autoKey: '[data-tour="auto-key"]',
  posePositionY: 'input[data-tour="pose-position-y"]',
  posePositionApply: '[data-tour="pose-position-apply"]',
  instanceName: 'input[data-tour="instance-name"]',
  instanceRename: '[data-tour="instance-rename"]',
  addPath: '[data-tour="add-path"]',
  pathPoints: '[data-tour="path-points"]',
  pathAdd: '[data-tour="path-add"]',
  pathPositionX: 'input[data-tour="path-position-x"]',
  pathPositionY: 'input[data-tour="path-position-y"]',
  pathPositionZ: 'input[data-tour="path-position-z"]',
  pathApply: '[data-tour="path-apply"]',
  pathClosed: 'input[data-tour="path-closed"]',
  pathSmooth: '[data-tour="path-smooth"]',
  // Timeline411 controls (external view, no markers of ours).
  timelineTime: '[data-tour="timeline"] input.k411-timeline-time',
  timelineDuration: '[data-tour="timeline"] input.k411-timeline-duration-input',
  // Rows of the timeline tree; an item names a row's disclosure button by
  // its aria-label, which Timeline411 writes in Spanish in every language
  // ("Desplegar objeto <name>" while collapsed).
  timelineRows: '[data-tour="timeline"] .k411-timeline-tree__rows',
  /** The scrolling body of the timeline; the tree rows follow it. */
  timelineScroll: '[data-tour="timeline"] .k411-timeline-scroll',
  // Keyframes of the timeline (an item names one by its aria-label, e.g.
  // "rotation: 0.500s") and the interpolation picker of the selected one.
  timelineKeys: '[data-tour="timeline"] .k411-timeline-surface',
  timelinePreset: '[data-tour="timeline"] .k411-timeline-preset',
  timelinePresetMenu: '[data-tour="timeline"] .k411-timeline-preset-menu',
  /** The first row of the timeline tree: the first object's track. */
  timelineRow: '[data-tour="timeline"] .k411-timeline-tree-row',
  timelinePlay:
    '[data-tour="timeline"] .k411-timeline-toolbar__basic > button.k411-timeline-toolbar__button',
} as const;

export type TutorialTargetId = keyof typeof tutorialTargets;
