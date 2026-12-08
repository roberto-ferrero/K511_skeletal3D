import {
  assemblyAsset,
  assemblyPlacement,
  type AssemblyAsset,
  type MeshAsset,
  type MeshElement,
  type ProjectDocument,
} from "@k511/core";

export function projectMeshElements(
  project: ProjectDocument,
  asset: MeshAsset,
  elements: MeshElement[],
) {
  const used = new Set(project.assets.map((a) => a.id));
  const assets = [...project.assets];
  const instances = elements.map((element) => {
    let id = asset.id + "-private-" + element.id;
    while (used.has(id)) id += "-private";
    used.add(id);
    assets.push({
      version: 1,
      revision: 1,
      id,
      name: element.name,
      kind: "mesh",
      source: element.source,
      material: element.material,
      ...(element.overrideMaterial === undefined
        ? {}
        : { overrideMaterial: element.overrideMaterial }),
    });
    return {
      ...assemblyPlacement(id, element.id, element.name),
      transform: element.transform,
      visible: element.visible,
    };
  });
  return { assets, instances };
}
export function meshDraftCandidate(
  asset: MeshAsset,
  document: ProjectDocument,
  initial: MeshElement[],
): MeshAsset {
  const elements = document.instances.map((instance) => {
    const part = document.assets.find(
      (a) => a.id === instance.assetId,
    )! as MeshAsset;
    return {
      id: instance.id,
      name: instance.name,
      source: part.source,
      material: part.material,
      transform: instance.transform,
      visible: instance.visible,
      ...(part.overrideMaterial === undefined
        ? {}
        : { overrideMaterial: part.overrideMaterial }),
    };
  });
  if (JSON.stringify(elements) === JSON.stringify(initial)) return asset;
  return {
    ...asset,
    elements,
    ...(elements.length === 1 && asset.source.type === "primitive"
      ? { source: elements[0].source, material: elements[0].material }
      : {}),
  };
}

/** Copy static content into the private draft; no source asset IDs survive publication. */
export function appendMeshContent(
  document: ProjectDocument,
  owner: MeshAsset,
  elements: MeshElement[],
  position: [number, number, number],
  resources: ProjectDocument["resources"],
) {
  const copied = structuredClone(elements).map((element) => ({
    ...element,
    id: "element-" + crypto.randomUUID(),
    transform: {
      ...element.transform,
      position: element.transform.position.map((v, i) => v + position[i]) as [
        number,
        number,
        number,
      ],
    },
  }));
  const names = new Set(document.instances.map((instance) => instance.name));
  for (const element of copied) {
    const base = element.name;
    let suffix = 2;
    while (names.has(element.name)) {
      const ending = " " + suffix++;
      element.name = base.slice(0, 160 - ending.length) + ending;
    }
    names.add(element.name);
  }
  const projection = projectMeshElements(document, owner, copied);
  document.assets = projection.assets;
  document.instances.push(...projection.instances);
  document.resources = structuredClone(resources);
  return { document, selectedId: copied[0]?.id };
}

/** The elements of a MeshObject draft that the given instances stand for. */
export function selectedMeshElements(
  document: ProjectDocument,
  ids: readonly string[],
): MeshElement[] {
  return document.instances
    .filter((instance) => ids.includes(instance.id))
    .map((instance) => {
      const part = document.assets.find(
        (a) => a.id === instance.assetId,
      ) as MeshAsset;
      return {
        id: instance.id,
        name: instance.name,
        source: part.source,
        material: part.material,
        transform: instance.transform,
        visible: instance.visible,
        ...(part.overrideMaterial === undefined
          ? {}
          : { overrideMaterial: part.overrideMaterial }),
      };
    });
}
const plainMesh = (
  id: string,
  element: MeshElement,
  name = element.name,
): MeshAsset => ({
  version: 1,
  revision: 1,
  id,
  name,
  kind: "mesh",
  source: structuredClone(element.source),
  material: structuredClone(element.material),
  ...(element.overrideMaterial === undefined
    ? {}
    : { overrideMaterial: element.overrideMaterial }),
});
/**
 * A new MeshObject holding copies of the chosen elements where they are now,
 * relative to the same origin. The source asset is left untouched.
 */
export function meshFromElements(
  id: string,
  name: string,
  elements: readonly MeshElement[],
  newId: () => string,
): MeshAsset {
  if (!elements.length) throw new Error("extract.empty");
  return {
    ...plainMesh(id, elements[0]!, name),
    elements: elements.map((element) => ({
      ...structuredClone(element),
      id: newId(),
    })),
  };
}
/**
 * A new Assembly3D with one child per chosen element. Each child is a new
 * MeshObject placed where the element was, ready to be rigged.
 */
export function assemblyFromElements(
  id: string,
  name: string,
  elements: readonly MeshElement[],
  newId: () => string,
): { assembly: AssemblyAsset; meshes: MeshAsset[] } {
  if (!elements.length) throw new Error("extract.empty");
  const meshes = elements.map((element) =>
    plainMesh(newId(), element, name + " / " + element.name),
  );
  const assembly = assemblyAsset(id, name);
  assembly.nodes = elements.map((element, index) => ({
    ...assemblyPlacement(meshes[index]!.id, newId(), element.name),
    transform: structuredClone(element.transform),
    visible: element.visible,
  }));
  return { assembly, meshes };
}
