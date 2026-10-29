import {
  identityTransform,
  type ProjectDocument,
  type AssetDefinition,
  type AssemblyNode,
} from "@k511/core";
export function sampleScene(project: ProjectDocument): ProjectDocument {
  if (project.instances.length || project.assets.length)
    throw new Error("The example can only be loaded into an empty project");
  const mesh = (
    id: string,
    name: string,
    shape: "box" | "sphere",
    color: string,
  ): AssetDefinition => ({
    id,
    name,
    version: 1,
    revision: 1,
    kind: "mesh",
    source: { type: "primitive", shape },
    material: { color },
  });
  const node = (
    id: string,
    assetId: string,
    position: [number, number, number],
    scale: [number, number, number],
  ): AssemblyNode => ({
    id,
    name: id,
    assetId,
    parentId: null,
    visible: true,
    transform: { ...identityTransform(), position, scale },
  });
  return {
    ...project,
    assets: [
      mesh("sample-block", "Blue block", "box", "#55aafa"),
      mesh("sample-cap", "Orange sphere", "sphere", "#f5a24b"),
      {
        id: "sample-tower",
        name: "Sample tower",
        version: 1,
        revision: 1,
        kind: "assembly",
        clips: [],
        rules: [],
        nodes: [
          node("base", "sample-block", [0, 0.1, 0], [1.4, 0.2, 1.4]),
          node("body", "sample-block", [0, 0.9, 0], [0.8, 1.4, 0.8]),
          node("cap", "sample-cap", [0, 2, 0], [0.85, 0.85, 0.85]),
        ],
      },
    ],
    instances: [
      {
        ...node("tower-a", "sample-tower", [-1.6, 0, 0], [1, 1, 1]),
        name: "Tower A",
        overrides: [],
      },
      {
        ...node("tower-b", "sample-tower", [1.6, 0, 0], [1, 1, 1]),
        name: "Tower B",
        overrides: [],
      },
    ],
  };
}
