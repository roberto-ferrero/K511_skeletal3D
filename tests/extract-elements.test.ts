import { expect, it } from "vitest";
import {
  createProject,
  identityTransform,
  parseProject,
  type MeshElement,
} from "@k511/core";
import {
  assemblyFromElements,
  meshFromElements,
  projectMeshElements,
  selectedMeshElements,
} from "../packages/editor3d-lab/src/meshDraft";
import { mesh } from "./fixtures";

const element = (id: string, x: number, color: string): MeshElement => ({
  id,
  name: id,
  source: { type: "primitive", shape: "box" },
  material: { color },
  transform: { ...identityTransform(), position: [x, 1, 0] },
  visible: true,
});
it("copies selected parts into a new MeshObject or Assembly3D without touching the source", () => {
  const source = {
    ...mesh(),
    id: "robot",
    name: "Robot",
    elements: [element("head", 0, "#ff0000"), element("arm", 2, "#00ff00")],
  };
  const draft = projectMeshElements(
    { ...createProject(), assets: [source] },
    source,
    source.elements,
  );
  const document = {
    ...createProject(),
    assets: draft.assets,
    instances: draft.instances,
  };
  const chosen = selectedMeshElements(document, ["arm"]);
  expect(chosen.map((e) => [e.name, e.transform.position])).toEqual([
    ["arm", [2, 1, 0]],
  ]);
  let n = 0;
  const newId = () => "new-" + ++n;
  const single = meshFromElements("only-arm", "arm", chosen, newId);
  expect(single.elements).toEqual([{ ...chosen[0], id: "new-1" }]);
  const both = selectedMeshElements(document, ["head", "arm"]);
  const { assembly, meshes } = assemblyFromElements(
    "robot-parts",
    "Robot part",
    both,
    newId,
  );
  expect(meshes.map((m) => [m.name, m.material.color])).toEqual([
    ["Robot part / head", "#ff0000"],
    ["Robot part / arm", "#00ff00"],
  ]);
  // Each child sits where its part was, so the assembly looks the same.
  expect(
    assembly.nodes.map((node) => [node.name, node.transform.position]),
  ).toEqual([
    ["head", [0, 1, 0]],
    ["arm", [2, 1, 0]],
  ]);
  const project = parseProject({
    ...createProject(),
    assets: [source, single, ...meshes, assembly],
  });
  expect(project.assets[0]).toEqual(source);
  expect(() => meshFromElements("x", "x", [], newId)).toThrow("extract.empty");
});
