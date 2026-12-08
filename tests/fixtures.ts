import {
  createProject,
  identityTransform,
  type AssemblyAsset,
  type AssemblyNode,
  type AssetDefinition,
  type ProjectDocument,
} from "@k511/core";
export const mesh = (): Extract<AssetDefinition, { kind: "mesh" }> => ({
  version: 1,
  id: "mesh",
  name: "Cube",
  revision: 1,
  kind: "mesh",
  source: { type: "primitive", shape: "box" },
  material: { color: "#42aaff" },
});
export const node = (id: string, assetId = "mesh"): AssemblyNode => ({
  id,
  name: id,
  parentId: null,
  assetId,
  visible: true,
  transform: identityTransform(),
});
export const assembly = (): AssemblyAsset => ({
  version: 1,
  id: "arm",
  name: "Arm",
  revision: 1,
  kind: "assembly",
  nodes: [node("upper"), node("lower")],
  rig: {
    version: 1,
    bones: [
      {
        id: "shoulder",
        name: "Shoulder",
        parentId: null,
        rest: identityTransform(),
        length: 1,
      },
      {
        id: "elbow",
        name: "Elbow",
        parentId: "shoulder",
        rest: { ...identityTransform(), position: [0, 1, 0] },
        length: 1,
      },
    ],
    controls: [
      { id: "hand", name: "Hand", transform: identityTransform() },
      { id: "pole", name: "Pole", transform: identityTransform() },
    ],
    bindings: [
      {
        target: { kind: "node", occurrenceIds: [], id: "upper" },
        boneId: "shoulder",
        offset: identityTransform(),
      },
    ],
    chains: [
      {
        id: "arm-chain",
        rootBoneId: "shoulder",
        midBoneId: "elbow",
        targetControlId: "hand",
        poleControlId: "pole",
        mode: "ik",
      },
    ],
  },
  clips: [
    {
      id: "wave",
      name: "Wave",
      sheetId: "Sheet",
      timeline: {
        definitionVersion: "0.4.0",
        revisionHistory: [],
        sheetsById: { Sheet: {} },
      },
      targets: [
        {
          objectKey: "hand",
          target: { kind: "control", occurrenceIds: [], id: "hand" },
        },
      ],
    },
  ],
  rules: [
    {
      id: "click-wave",
      source: { type: "click" },
      action: {
        type: "play",
        occurrenceIds: [],
        clipId: "wave",
        policy: "replace",
      },
    },
  ],
});
export function fixture(): ProjectDocument {
  const robot: AssemblyAsset = {
    version: 1,
    id: "robot",
    name: "Robot",
    revision: 1,
    kind: "assembly",
    nodes: [node("left", "arm"), node("right", "arm")],
    clips: [],
    rules: [],
  };
  return {
    ...createProject(),
    assets: [mesh(), assembly(), robot],
    instances: [
      {
        ...node("robot-a", "robot"),
        overrides: [
          {
            target: { occurrenceIds: ["left"], kind: "node", id: "upper" },
            propertyPath: ["visible"],
            value: false,
          },
        ],
      },
      { ...node("robot-b", "robot"), overrides: [] },
    ],
  };
}
