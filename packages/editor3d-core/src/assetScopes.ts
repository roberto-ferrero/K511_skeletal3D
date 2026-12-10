import {
  identityTransform,
  type ProjectDocument,
  type AssetDefinition,
  type AssemblyAsset,
} from "./model";

/** Canonical documents never give a MeshObject an internal animation collection. */
export function normalizeAssetScopes(
  project: ProjectDocument,
): ProjectDocument {
  const assets: AssetDefinition[] = [];
  const promoted = new Set<string>();
  const ids = new Set(project.assets.map((a) => a.id));
  for (const asset of project.assets) {
    if (asset.kind !== "mesh") {
      assets.push(asset);
      continue;
    }
    if (
      (asset.importedClips?.length || asset.hiddenImportedClips?.length) &&
      (asset.source.type !== "resource" || asset.source.part)
    )
      throw new Error("Imported clips require a whole GLB");
    const imported =
      asset.source.type === "resource" &&
      !asset.source.part &&
      (Boolean(asset.source.info?.boneCount) ||
        Boolean(asset.source.info?.clips.length) ||
        Boolean(asset.importedClips?.length) ||
        Boolean(asset.hiddenImportedClips?.length));
    if (!imported && !asset.clips?.length) {
      const staticAsset = { ...asset };
      delete staticAsset.clips;
      delete staticAsset.importedClips;
      delete staticAsset.hiddenImportedClips;
      assets.push(staticAsset);
      continue;
    }
    const assembly: AssemblyAsset = {
      version: asset.version,
      id: asset.id,
      name: asset.name,
      revision: asset.revision,
      kind: "assembly",
      nodes: [],
      clips: asset.clips ?? [],
      rules: [],
    };
    if (imported && asset.source.type === "resource") {
      assembly.importedModel = {
        resourceId: asset.source.resourceId,
        info: asset.source.info ?? { boneCount: 0, clips: [] },
      };
      assembly.importedClips = asset.importedClips ?? [];
      assembly.hiddenImportedClips = asset.hiddenImportedClips ?? [];
    } else {
      promoted.add(asset.id);
      let childId = asset.id + "-geometry";
      for (let n = 2; ids.has(childId); n++)
        childId = asset.id + "-geometry-" + n;
      ids.add(childId);
      const content = { ...asset };
      delete content.clips;
      delete content.importedClips;
      delete content.hiddenImportedClips;
      assets.push({
        ...content,
        id: childId,
        name: asset.name.slice(0, 150) + " geometry",
      });
      assembly.nodes.push({
        id: "geometry",
        name: "Geometry",
        parentId: null,
        assetId: childId,
        transform: identityTransform(),
        visible: true,
      });
    }
    assets.push(assembly);
  }
  const byId = new Map(assets.map((a) => [a.id, a]));
  function overrides(
    owner: string,
    values: import("./model").PropertyOverride[],
  ) {
    return values.map((value) => {
      if (value.target.kind !== "root") return value;
      let current = byId.get(owner);
      for (const id of value.target.occurrenceIds) {
        if (current?.kind !== "assembly") return value;
        const node = current.nodes.find((n) => n.id === id);
        current = node && byId.get(node.assetId);
      }
      return current && promoted.has(current.id)
        ? {
            ...value,
            target: {
              ...value.target,
              occurrenceIds: [...value.target.occurrenceIds, "geometry"],
            },
          }
        : value;
    });
  }
  return {
    ...project,
    assets: assets.map((a) =>
      a.kind === "assembly"
        ? {
            ...a,
            nodes: a.nodes.map((n) =>
              n.overrides
                ? { ...n, overrides: overrides(n.assetId, n.overrides) }
                : n,
            ),
          }
        : a,
    ),
    instances: project.instances.map((i) => ({
      ...i,
      overrides: overrides(i.assetId, i.overrides),
    })),
  };
}

export function assetType(
  asset: AssetDefinition,
): "MeshObject" | "Assembly3D" | "RiggedAssembly" | "Path" {
  return asset.kind === "mesh"
    ? "MeshObject"
    : asset.kind === "path"
      ? "Path"
      : asset.rig || asset.importedModel?.info.boneCount
        ? "RiggedAssembly"
        : "Assembly3D";
}

/**
 * The two kinds of RiggedAssembly. Rigid: a rig built in the editor, each
 * piece attached whole to a bone. Skinned: a skeleton that deforms a mesh by
 * vertex weights, imported in a GLB or built in the editor with a piece bound
 * as a skin. Null for assets without bones.
 */
export function rigKind(asset: AssetDefinition): "rigid" | "skinned" | null {
  if (asset.kind !== "assembly") return null;
  if (asset.importedModel?.info.boneCount) return "skinned";
  if (!asset.rig) return null;
  return asset.rig.skins?.length ? "skinned" : "rigid";
}

/** Projection only: Scene's collection is serialized on the project, never in the library. */
export function sceneAnimationScope(
  project: ProjectDocument,
  name = "Scene",
): AssemblyAsset {
  let id = "scene-animation-scope";
  while (project.assets.some((a) => a.id === id)) id += "-scene";
  return {
    version: 1,
    revision: 1,
    id,
    kind: "assembly",
    name,
    nodes: project.instances,
    clips: project.clips ?? [],
    rules: [],
  };
}
