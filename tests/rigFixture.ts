import { identityTransform, type AssemblyAsset } from "@k511/core";
import { bindRigPiece } from "@k511/three";
import { node } from "./fixtures";
export function arm(): AssemblyAsset {
  const a: AssemblyAsset = {
    version: 1,
    id: "arm-test",
    name: "Arm",
    revision: 1,
    kind: "assembly",
    clips: [],
    rules: [],
    nodes: [
      {
        ...node("upper"),
        transform: {
          ...identityTransform(),
          position: [0, 1, 0],
          scale: [0.3, 2, 0.3],
        },
      },
      {
        ...node("lower"),
        transform: {
          ...identityTransform(),
          position: [0, 2.75, 0],
          scale: [0.25, 1.5, 0.25],
        },
      },
    ],
    rig: {
      version: 1,
      bones: [
        {
          id: "root",
          name: "Root",
          parentId: null,
          length: 2,
          rest: identityTransform(),
        },
        {
          id: "mid",
          name: "Middle",
          parentId: "root",
          length: 1.5,
          rest: { ...identityTransform(), position: [0, 2, 0] },
        },
      ],
      controls: [
        {
          id: "goal",
          name: "Goal",
          transform: { ...identityTransform(), position: [2, 2, 0] },
        },
        {
          id: "pole",
          name: "Pole",
          transform: { ...identityTransform(), position: [0, 0, 3] },
        },
      ],
      bindings: [],
      chains: [
        {
          id: "chain",
          rootBoneId: "root",
          midBoneId: "mid",
          targetControlId: "goal",
          poleControlId: "pole",
          mode: "ik",
        },
      ],
    },
  };
  return bindRigPiece(bindRigPiece(a, "upper", "root"), "lower", "mid");
}
