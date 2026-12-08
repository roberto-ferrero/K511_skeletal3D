import { Matrix4, Mesh, Object3D, Quaternion, Vector3 } from "three";
import {
  assemblyAsset,
  parseProject,
  reparentInstance,
  sceneSubtree,
  transformSchema,
  type AssemblyAsset,
  type AssetDefinition,
  type ProjectDocument,
  type Transform,
} from "@k511/core";

export function matrixForTransform(transform: Transform): Matrix4 {
  return new Matrix4().compose(
    new Vector3().fromArray(transform.position),
    new Quaternion().fromArray(transform.rotation),
    new Vector3().fromArray(transform.scale),
  );
}
/** Reject shear/singular transforms instead of changing the visible geometry by approximation. */
export function representableTransform(matrix: Matrix4): Transform {
  const position = new Vector3(),
    rotation = new Quaternion(),
    scale = new Vector3();
  matrix.decompose(position, rotation, scale);
  const transform = transformSchema.parse({
    position: position.toArray(),
    rotation: rotation.normalize().toArray(),
    scale: scale.toArray(),
  });
  const rebuilt = matrixForTransform(transform);
  if (
    matrix.elements.some(
      (value, index) =>
        Math.abs(value - rebuilt.elements[index]) >
        1e-7 * Math.max(1, Math.abs(value)),
    )
  )
    throw new Error(
      "This operation would require shear. Adjust the parent scale or rotation first.",
    );
  return transform;
}
export function instanceWorldMatrix(
  document: ProjectDocument,
  id: string,
): Matrix4 {
  const instance = document.instances.find((item) => item.id === id);
  if (!instance) throw new Error("Missing instance");
  const local = matrixForTransform(instance.transform);
  return instance.parentId
    ? instanceWorldMatrix(document, instance.parentId).multiply(local)
    : local;
}
export function reparentPreservingWorld(
  input: ProjectDocument,
  id: string,
  parentId: string | null,
) {
  const document = parseProject(input);
  if (parentId && sceneSubtree(document, [id]).has(parentId))
    throw new Error("A child cannot be parented to itself or its descendants.");
  const parent = parentId
    ? instanceWorldMatrix(document, parentId)
    : new Matrix4();
  return reparentInstance(
    id,
    parentId,
    representableTransform(
      parent.invert().multiply(instanceWorldMatrix(document, id)),
    ),
  );
}
export function assemblyFromSelection(
  input: ProjectDocument,
  selected: readonly string[],
  id: string,
  name: string,
) {
  const document = parseProject(input),
    included = sceneSubtree(document, selected);
  if (!included.size) throw new Error("Select at least one object");
  const assembly = assemblyAsset(id, name),
    names = new Set<string>();
  for (const instance of document.instances)
    if (included.has(instance.id)) {
      const internalParent =
        instance.parentId !== null && included.has(instance.parentId);
      let visible = instance.visible;
      if (!internalParent)
        for (let parent = instance.parentId; parent; ) {
          const ancestor = document.instances.find(
            (item) => item.id === parent,
          )!;
          visible &&= ancestor.visible;
          parent = ancestor.parentId;
        }
      let nodeName = instance.name;
      if (!internalParent) {
        for (let suffix = 2; names.has(nodeName); suffix++)
          nodeName = instance.name.slice(0, 145) + " " + suffix;
        names.add(nodeName);
      }
      assembly.nodes.push({
        ...instance,
        name: nodeName,
        parentId: internalParent ? instance.parentId : null,
        transform: internalParent
          ? instance.transform
          : representableTransform(instanceWorldMatrix(document, instance.id)),
        visible,
      });
    }
  return { assembly, replaceIds: [...included] };
}
/** A part path addresses immutable decoded topology; authored nodes/assets receive independent stable IDs. */
export function glbPartsToAssembly(
  source: Object3D,
  resourceId: string,
  id: string,
  name: string,
  nextId: () => string,
): { assembly: AssemblyAsset; partAssets: AssetDefinition[] } {
  let skinned = false;
  source.traverse((object) => {
    if ("isSkinnedMesh" in object && object.isSkinnedMesh) skinned = true;
  });
  if (skinned || source.animations.length)
    throw new Error(
      "Animated models must retain their skeleton and clips. Use Group selection to wrap the complete model in an assembly.",
    );
  const assembly = assemblyAsset(id, name),
    partAssets: AssetDefinition[] = [],
    names = new Set<string>();
  source.updateWorldMatrix(true, true);
  function visit(object: Object3D, path: number[]) {
    if (object instanceof Mesh) {
      const assetId = nextId(),
        nodeId = nextId();
      const base = (object.name.trim() || "Part").slice(0, 145);
      let label = base;
      for (let suffix = 2; names.has(label); suffix++)
        label = base + " " + suffix;
      names.add(label);
      partAssets.push({
        id: assetId,
        name: name.slice(0, 100) + " / " + label.slice(0, 55),
        kind: "mesh",
        version: 1,
        revision: 1,
        source: { type: "resource", resourceId, part: path },
        material: { color: "#ffffff" },
      });
      let visible = true;
      for (
        let ancestor: Object3D | null = object;
        ancestor;
        ancestor = ancestor.parent
      )
        visible &&= ancestor.visible;
      assembly.nodes.push({
        id: nodeId,
        name: label,
        assetId,
        parentId: null,
        transform: representableTransform(object.matrixWorld),
        visible,
      });
    }
    object.children.forEach((child, index) => visit(child, [...path, index]));
  }
  visit(source, []);
  if (!assembly.nodes.length)
    throw new Error("The model contains no editable mesh parts");
  return { assembly, partAssets };
}
export function resourcePart(source: Object3D, path: number[]): Mesh {
  let object = source;
  for (const index of path) {
    const child = object.children[index];
    if (!child) throw new Error("Missing GLB part");
    object = child;
  }
  if (
    !(object instanceof Mesh) ||
    ("isSkinnedMesh" in object && object.isSkinnedMesh)
  )
    throw new Error("GLB part must identify a static mesh");
  return object;
}
