import {
  identityTransform,
  targetKey,
  transformSchema,
  type AssetDefinition,
  type AssemblyNode,
  type JsonValue,
  type PropertyOverride,
  type TargetAddress,
} from "./model";
import { resolveTarget } from "./validation";
import type { EditorCommand } from "./history";

export const overrideKey = (
  value: Pick<PropertyOverride, "target" | "propertyPath">,
) => JSON.stringify([targetKey(value.target), value.propertyPath]);
export const propertyPaths = {
  position: ["transform", "position"],
  rotation: ["transform", "rotation"],
  scale: ["transform", "scale"],
  visible: ["visible"],
  color: ["material", "color"],
  roughness: ["material", "roughness"],
  metalness: ["material", "metalness"],
} as const;
export type EditableProperty = keyof typeof propertyPaths;
export function editableProperty(
  assets: readonly AssetDefinition[],
  assetId: string,
  value: Pick<PropertyOverride, "target" | "propertyPath">,
): EditableProperty | undefined {
  const { asset } = resolveTarget(assets, assetId, value.target);
  const property = (Object.keys(propertyPaths) as EditableProperty[]).find(
    (key) =>
      JSON.stringify(propertyPaths[key]) === JSON.stringify(value.propertyPath),
  );
  if (!property) return undefined;
  if (
    value.target.kind === "node" &&
    ["position", "rotation", "scale", "visible"].includes(property)
  )
    return property;
  if (
    value.target.kind === "root" &&
    (asset.kind === "mesh" ||
      (asset.kind === "assembly" && Boolean(asset.importedModel))) &&
    ["color", "roughness", "metalness"].includes(property)
  )
    return property;
  return undefined;
}
/** Reserved paths have a defined type even when their target becomes incompatible. Future paths remain opaque. */
export function overrideIssue(
  assets: readonly AssetDefinition[],
  assetId: string,
  value: PropertyOverride,
): string | null {
  try {
    resolveTarget(assets, assetId, value.target);
    const property = editableProperty(assets, assetId, value);
    const known = value.target.kind === "root" || value.target.kind === "node";
    if (!property) {
      if (
        known &&
        Object.values(propertyPaths).some(
          (path) => JSON.stringify(path) === JSON.stringify(value.propertyPath),
        )
      )
        return "Property is incompatible with this target";
      return null;
    }
    if (
      property === "color" &&
      !(
        typeof value.value === "string" && /^#[0-9a-fA-F]{6}$/.test(value.value)
      )
    )
      return "Invalid material color override";
    if (
      ["roughness", "metalness"].includes(property) &&
      !(typeof value.value === "number" && value.value >= 0 && value.value <= 1)
    )
      return "Material value must be between 0 and 1";
    if (property === "visible" && typeof value.value !== "boolean")
      return "Visibility must be a boolean";
    if (["position", "rotation", "scale"].includes(property)) {
      const checked = transformSchema.safeParse({
        ...identityTransform(),
        [property]: value.value,
      });
      if (!checked.success) return "Invalid transform override";
      if (property === "scale" && value.target.kind === "node") {
        const scope = resolveTarget(assets, assetId, value.target).asset;
        const containsRig = (id: string): boolean => {
          const asset = assets.find((a) => a.id === id)!;
          return (
            asset.kind === "assembly" &&
            (Boolean(asset.rig) ||
              asset.nodes.some((n) => containsRig(n.assetId)))
          );
        };
        if (scope.kind === "assembly") {
          const id = value.target.id;
          const carriesRig = scope.nodes.some((n) => {
            if (!containsRig(n.assetId)) return false;
            let cursor: AssemblyNode | undefined = n;
            while (cursor) {
              if (cursor.id === id) return true;
              cursor = scope.nodes.find(
                (parent) => parent.id === cursor!.parentId,
              );
            }
            return false;
          });
          const boundAncestor = scope.rig?.bindings.some((binding) => {
            if (binding.target.kind !== "node") return false;
            const pieceId = binding.target.id;
            let parentId = scope.nodes.find((n) => n.id === pieceId)?.parentId;
            while (parentId) {
              if (parentId === id) return true;
              parentId = scope.nodes.find((n) => n.id === parentId)?.parentId;
            }
            return false;
          });
          if (
            (carriesRig || boundAncestor) &&
            (checked.data.scale[0] <= 0 ||
              checked.data.scale.some(
                (n) => Math.abs(n - checked.data.scale[0]) > 1e-9,
              ))
          )
            return "Rig ancestry requires positive uniform scale";
        }
      }
    }
    return null;
  } catch (error) {
    return String(error);
  }
}
export interface OverrideTarget {
  target: TargetAddress;
  label: string;
  properties: EditableProperty[];
}
export function listOverrideTargets(
  assets: readonly AssetDefinition[],
  assetId: string,
): OverrideTarget[] {
  const result: OverrideTarget[] = [];
  function visit(id: string, path: string[], names: string[]) {
    const asset = assets.find((a) => a.id === id)!;
    if (asset.kind === "path") return;
    if (asset.kind === "mesh" || asset.importedModel)
      result.push({
        target: { kind: "root", occurrenceIds: path },
        label: names.join(" / ") || asset.name,
        properties: ["color", "roughness", "metalness"],
      });
    else
      for (const node of asset.nodes) {
        const label = [...names, node.name];
        result.push({
          target: { kind: "node", occurrenceIds: path, id: node.id },
          label: label.join(" / "),
          properties: ["position", "rotation", "scale", "visible"],
        });
        visit(node.assetId, [...path, node.id], label);
      }
  }
  visit(assetId, [], []);
  return result;
}
/** Defaults followed by inner-to-outer definition occurrence overrides; scene placement is excluded. */
export function inheritedOverrideValue(
  assets: readonly AssetDefinition[],
  assetId: string,
  target: TargetAddress,
  property: EditableProperty,
): JsonValue {
  const resolved = resolveTarget(assets, assetId, target);
  let value: JsonValue = null;
  if (target.kind === "node") {
    const node = resolved.target as AssemblyNode;
    if (property === "visible") value = node.visible;
    else if (
      property === "position" ||
      property === "rotation" ||
      property === "scale"
    )
      value = [...node.transform[property]];
  } else if (target.kind === "root" && resolved.asset.kind === "mesh") {
    if (resolved.asset.source.type === "primitive") {
      if (property === "color") value = resolved.asset.material.color;
      if (property === "roughness")
        value = resolved.asset.material.roughness ?? 0.65;
      if (property === "metalness")
        value = resolved.asset.material.metalness ?? 0.05;
    }
  }
  const layers: { node: AssemblyNode; depth: number }[] = [];
  let asset = assets.find((a) => a.id === assetId)!;
  target.occurrenceIds.forEach((id, index) => {
    if (asset.kind !== "assembly") return;
    const node = asset.nodes.find((n) => n.id === id)!;
    layers.push({ node, depth: index + 1 });
    asset = assets.find((a) => a.id === node.assetId)!;
  });
  for (const { node, depth } of layers.reverse()) {
    const key = overrideKey({
      target: { ...target, occurrenceIds: target.occurrenceIds.slice(depth) },
      propertyPath: [...propertyPaths[property]],
    });
    const override = node.overrides?.find((item) => overrideKey(item) === key);
    if (override) value = override.value;
  }
  return JSON.parse(JSON.stringify(value)) as JsonValue;
}
export function setInstanceOverride(
  instanceId: string,
  target: TargetAddress,
  propertyPath: string[],
  value: JsonValue | undefined,
): EditorCommand {
  const entry = JSON.parse(
    JSON.stringify({
      target,
      propertyPath,
      ...(value === undefined ? {} : { value }),
    }),
  ) as PropertyOverride;
  return {
    label: value === undefined ? "Reset to asset" : "Set local override",
    apply(document) {
      const instance = document.instances.find((i) => i.id === instanceId);
      if (!instance) throw new Error("Instance no longer exists");
      if (value !== undefined) {
        if (!editableProperty(document.assets, instance.assetId, entry))
          throw new Error("Unsupported editable property");
        const issue = overrideIssue(document.assets, instance.assetId, entry);
        if (issue) throw new Error(issue);
      }
      instance.overrides = instance.overrides.filter(
        (item) => overrideKey(item) !== overrideKey(entry),
      );
      if (value !== undefined) instance.overrides.push(entry);
      return document;
    },
  };
}
