import {
  identityTransform,
  type AssetInstance,
  type ProjectDocument,
  type PropertyOverride,
} from "./model";
import type { EditorCommand } from "./history";

function findInstance(document: ProjectDocument, id: string): AssetInstance {
  const instance = document.instances.find((item) => item.id === id);
  if (!instance) throw new Error("Missing scene instance: " + id);
  return instance;
}
export function suggestInstanceName(
  document: ProjectDocument,
  assetId: string,
) {
  const asset = document.assets.find((item) => item.id === assetId);
  if (!asset) throw new Error("Missing asset: " + assetId);
  const names = new Set(
    document.instances
      .filter((item) => item.parentId === null)
      .map((item) => item.name),
  );
  let name = asset.name;
  for (let suffix = 2; names.has(name); suffix++)
    name = asset.name.slice(0, 145) + " " + suffix;
  return name;
}
export function placeAsset(
  assetId: string,
  instanceId: string,
  name?: string,
): EditorCommand {
  return {
    label: "Place asset",
    apply(document) {
      const defaultName = suggestInstanceName(document, assetId);
      document.instances.push({
        id: instanceId,
        name: name ?? defaultName,
        assetId,
        parentId: null,
        transform: identityTransform(),
        visible: true,
        overrides: [],
      });
      return document;
    },
  };
}
export function renameInstance(id: string, name: string): EditorCommand {
  return {
    label: "Rename instance",
    apply(document) {
      findInstance(document, id).name = name;
      return document;
    },
  };
}
/** Remove a scene subtree, retaining reusable definitions and original resource bytes. */
export function removeInstance(id: string): EditorCommand {
  return {
    label: "Remove instance",
    apply(document) {
      findInstance(document, id);
      const removed = new Set([id]);
      let changed = true;
      while (changed) {
        changed = false;
        for (const instance of document.instances)
          if (
            instance.parentId &&
            removed.has(instance.parentId) &&
            !removed.has(instance.id)
          ) {
            removed.add(instance.id);
            changed = true;
          }
      }
      document.instances = document.instances.filter(
        (item) => !removed.has(item.id),
      );
      return document;
    },
  };
}
/** Remove several scene subtrees in one undo step; ids inside a removed subtree are skipped. */
export function removeInstances(ids: string[]): EditorCommand {
  return {
    label: ids.length > 1 ? "Remove instances" : "Remove instance",
    apply(document) {
      for (const id of ids)
        if (document.instances.some((instance) => instance.id === id))
          document = removeInstance(id).apply(document);
      return document;
    },
  };
}
export function isRootMaterialColorOverride(
  override: PropertyOverride,
): boolean {
  return (
    override.target.kind === "root" &&
    override.target.occurrenceIds.length === 0 &&
    override.propertyPath.length === 2 &&
    override.propertyPath[0] === "material" &&
    override.propertyPath[1] === "color"
  );
}
export function instanceMaterialColor(
  instance: AssetInstance,
): string | undefined {
  return instance.overrides.find(isRootMaterialColorOverride)?.value as
    | string
    | undefined;
}
/** Narrow mesh-root color override; general nested draft reconciliation is phase 3. */
export function setInstanceMaterialColor(
  id: string,
  color: string | null,
): EditorCommand {
  return {
    label: color === null ? "Reset instance color" : "Set instance color",
    apply(document) {
      const instance = findInstance(document, id);
      if (
        document.assets.find((asset) => asset.id === instance.assetId)?.kind !==
        "mesh"
      )
        throw new Error("Color editing requires a mesh asset");
      if (color !== null && !/^#[0-9a-fA-F]{6}$/.test(color))
        throw new Error("Invalid material color");
      instance.overrides = instance.overrides.filter(
        (override) => !isRootMaterialColorOverride(override),
      );
      if (color !== null)
        instance.overrides.push({
          target: { kind: "root", occurrenceIds: [] },
          propertyPath: ["material", "color"],
          value: color,
        });
      return document;
    },
  };
}
