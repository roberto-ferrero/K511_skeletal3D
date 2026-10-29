import type { EditorCommand } from "./history";
import {
  identityTransform,
  type AssemblyAsset,
  type AssetDefinition,
  type AssetInstance,
  type ProjectDocument,
  type Transform,
} from "./model";
import { parseProject } from "./validation";

export function assemblyAsset(id: string, name: string): AssemblyAsset {
  return {
    id,
    name,
    kind: "assembly",
    version: 1,
    revision: 1,
    nodes: [],
    clips: [],
    rules: [],
  };
}
/** Also usable by a future draft editor: validate replacement against the complete dependency graph. */
export function validateAssembly(
  document: ProjectDocument,
  assembly: AssemblyAsset,
): AssemblyAsset {
  const candidate = parseProject({
    ...document,
    assets: [
      ...document.assets.filter((asset) => asset.id !== assembly.id),
      assembly,
    ],
  });
  return candidate.assets.find(
    (asset) => asset.id === assembly.id,
  ) as AssemblyAsset;
}
export function sceneSubtree(
  document: ProjectDocument,
  ids: readonly string[],
): Set<string> {
  const result = new Set(ids);
  if (
    ids.some((id) => !document.instances.some((instance) => instance.id === id))
  )
    throw new Error("Missing scene selection");
  let changed = true;
  while (changed) {
    changed = false;
    for (const instance of document.instances)
      if (
        instance.parentId &&
        result.has(instance.parentId) &&
        !result.has(instance.id)
      ) {
        result.add(instance.id);
        changed = true;
      }
  }
  return result;
}
export function reorderInstance(id: string, direction: -1 | 1): EditorCommand {
  return {
    label: "Reorder child",
    apply(document) {
      const current = document.instances.find((instance) => instance.id === id);
      if (!current) throw new Error("Missing child");
      const siblings = document.instances.filter(
        (instance) => instance.parentId === current.parentId,
      );
      const neighbor = siblings[siblings.indexOf(current) + direction];
      if (!neighbor) return document;
      const a = document.instances.indexOf(current),
        b = document.instances.indexOf(neighbor);
      [document.instances[a], document.instances[b]] = [
        document.instances[b],
        document.instances[a],
      ];
      return document;
    },
  };
}
/** Matrix calculation belongs to an adapter; validation/atomic history remain in the core. */
export function reparentInstance(
  id: string,
  parentId: string | null,
  local: Transform,
): EditorCommand {
  return {
    label: "Reparent child",
    apply(document) {
      const instance = document.instances.find((item) => item.id === id);
      if (!instance) throw new Error("Missing child");
      instance.parentId = parentId;
      instance.transform = local;
      return document;
    },
  };
}
export interface AssemblyCreation {
  assembly: AssemblyAsset;
  placement: AssetInstance;
  replaceIds: string[];
  partAssets?: AssetDefinition[];
  baseline: ProjectDocument;
}
/** Initial creation only. Editing/publishing revisions of existing assets is a separate draft workflow. */
export function createAssembly(command: AssemblyCreation): EditorCommand {
  // Freeze caller-owned authoring buffers at command creation, so later edits cannot alter history.
  const snapshot = JSON.parse(JSON.stringify(command)) as AssemblyCreation;
  return {
    label: "Create assembly",
    apply(document) {
      if (JSON.stringify(document) !== JSON.stringify(snapshot.baseline))
        throw new Error(
          "The project changed while composing. Reopen the composer.",
        );
      if (document.assets.some((asset) => asset.id === snapshot.assembly.id))
        throw new Error("Assembly ID already exists");
      for (const id of snapshot.replaceIds)
        if (!document.instances.some((instance) => instance.id === id))
          throw new Error("Missing replaced instance");
      document.assets.push(...(snapshot.partAssets ?? []), snapshot.assembly);
      document.instances = document.instances.filter(
        (instance) => !snapshot.replaceIds.includes(instance.id),
      );
      const names = new Set(
        document.instances
          .filter(
            (instance) => instance.parentId === snapshot.placement.parentId,
          )
          .map((instance) => instance.name),
      );
      const placement = {
        ...snapshot.placement,
        assetId: snapshot.assembly.id,
      };
      const name = placement.name;
      for (let suffix = 2; names.has(placement.name); suffix++)
        placement.name = name.slice(0, 145) + " " + suffix;
      document.instances.push(placement);
      return document;
    },
  };
}
export function assemblyPlacement(
  assetId: string,
  instanceId: string,
  name: string,
): AssetInstance {
  return {
    id: instanceId,
    assetId,
    name,
    parentId: null,
    transform: identityTransform(),
    visible: true,
    overrides: [],
  };
}
