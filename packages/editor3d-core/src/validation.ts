import { normalizeAssetScopes, sceneAnimationScope } from "./assetScopes";
import {
  projectSchema,
  targetKey,
  type AssetDefinition,
  type ProjectDocument,
  type TargetAddress,
  type Transform,
  type PropertyOverride,
} from "./model";
import { overrideIssue } from "./overrides";
import { assetClipOptions } from "./clipSchedules";

export class DocumentValidationError extends Error {
  constructor(message: string) {
    super(message);
    this.name = "DocumentValidationError";
  }
}
function check(condition: unknown, message: string): asserts condition {
  if (!condition) throw new DocumentValidationError(message);
}
const reserved = new Set(["__proto__", "prototype", "constructor"]);
/** Reject values JSON.stringify would silently discard or reinterpret. */
export function assertJson(
  value: unknown,
  ancestors = new Set<object>(),
  depth = 0,
): void {
  check(depth <= 64, "Document nesting exceeds 64 levels");
  if (value === null || typeof value === "string" || typeof value === "boolean")
    return;
  if (typeof value === "number") {
    check(Number.isFinite(value), "Non-finite JSON number");
    return;
  }
  check(
    typeof value === "object" && value !== null,
    "Value is not serializable JSON",
  );
  check(!ancestors.has(value), "Cyclic JavaScript value");
  check(
    Array.isArray(value)
      ? Object.getPrototypeOf(value) === Array.prototype
      : Object.getPrototypeOf(value) === Object.prototype ||
          Object.getPrototypeOf(value) === null,
    "Only plain JSON objects and arrays are accepted",
  );
  ancestors.add(value);
  for (const key of Reflect.ownKeys(value)) {
    if (Array.isArray(value) && key === "length") continue;
    check(typeof key === "string" && !reserved.has(key), "Unsafe JSON key");
    if (Array.isArray(value))
      check(
        /^(0|[1-9][0-9]*)$/.test(key) && Number(key) < value.length,
        "Named array properties cannot be serialized",
      );
    const descriptor = Object.getOwnPropertyDescriptor(value, key);
    check(
      descriptor && "value" in descriptor && descriptor.enumerable,
      "Accessors/non-enumerable data cannot be serialized",
    );
    assertJson(descriptor.value, ancestors, depth + 1);
  }
  if (Array.isArray(value))
    check(
      Object.keys(value).length === value.length,
      "Sparse arrays are not supported",
    );
  ancestors.delete(value);
}
function unique<T extends { id: string }>(
  items: T[],
  label: string,
): Map<string, T> {
  const map = new Map(items.map((item) => [item.id, item]));
  check(map.size === items.length, "Duplicate " + label + " ID");
  return map;
}
function acyclic(edges: Map<string, string[]>, label: string): void {
  const done = new Set<string>();
  const visiting = new Set<string>();
  function visit(id: string) {
    check(!visiting.has(id), "Cyclic " + label);
    if (done.has(id)) return;
    visiting.add(id);
    for (const next of edges.get(id) ?? []) {
      check(edges.has(next), "Missing " + label + " reference: " + next);
      visit(next);
    }
    visiting.delete(id);
    done.add(id);
  }
  for (const id of edges.keys()) visit(id);
}
function hierarchy<
  T extends { id: string; name: string; parentId: string | null },
>(items: T[], label: string) {
  const map = unique(items, label);
  const siblingNames = new Set<string>();
  for (const item of items) {
    check(
      item.parentId === null || map.has(item.parentId),
      "Missing " + label + " parent",
    );
    const key = JSON.stringify([item.parentId, item.name]);
    check(!siblingNames.has(key), "Duplicate sibling name in " + label);
    siblingNames.add(key);
  }
  acyclic(
    new Map(
      items.map((item) => [item.id, item.parentId ? [item.parentId] : []]),
    ),
    label,
  );
  return map;
}
const uniform = (t: Transform) =>
  t.scale[0] > 0 && t.scale.every((n) => Math.abs(n - t.scale[0]) < 1e-9);

function validateOverrides(
  assets: AssetDefinition[],
  assetId: string,
  values: PropertyOverride[],
) {
  const keys = new Set<string>();
  for (const override of values) {
    const issue = overrideIssue(assets, assetId, override);
    check(!issue, issue ?? "Invalid override");
    check(
      override.propertyPath.every((part) => !reserved.has(part)),
      "Unsafe override property path",
    );
    resolveTarget(assets, assetId, override.target);
    const key = JSON.stringify([
      targetKey(override.target),
      override.propertyPath,
    ]);
    check(!keys.has(key), "Duplicate property override");
    keys.add(key);
  }
}

export function resolveTarget(
  assets: readonly AssetDefinition[],
  assetId: string,
  address: TargetAddress,
) {
  const library = new Map(assets.map((asset) => [asset.id, asset]));
  let asset = library.get(assetId);
  check(asset, "Missing target asset: " + assetId);
  for (const occurrence of address.occurrenceIds) {
    check(asset.kind === "assembly", "Target path descends into a mesh");
    const node = asset.nodes.find((item) => item.id === occurrence);
    check(node, "Missing occurrence: " + occurrence);
    asset = library.get(node.assetId);
    check(asset, "Missing occurrence asset: " + node.assetId);
  }
  if (address.kind === "root") return { asset, target: asset };
  check(asset.kind === "assembly", "Target requires an assembly");
  const items =
    address.kind === "node"
      ? asset.nodes
      : address.kind === "bone"
        ? asset.rig?.bones
        : asset.rig?.controls;
  const target = items?.find((item) => item.id === address.id);
  check(target, "Missing " + address.kind + " target: " + address.id);
  return { asset, target };
}

export function parseProject(input: unknown): ProjectDocument {
  assertJson(input);
  const parsed = projectSchema.safeParse(input);
  if (!parsed.success)
    throw new DocumentValidationError(
      parsed.error.issues
        .map((issue) => issue.path.join(".") + ": " + issue.message)
        .join("; "),
    );
  const project = normalizeAssetScopes(parsed.data);
  const assets = unique(project.assets, "asset");
  if (project.library) {
    const folders = hierarchy(project.library.folders, "library folder");
    for (const [id, folder] of Object.entries(project.library.assetFolders)) {
      check(assets.has(id), "Missing library asset");
      check(folder === null || folders.has(folder), "Missing library folder");
    }
  }
  const resources = unique(project.resources, "resource");
  const instances = hierarchy(project.instances, "instance");
  acyclic(
    new Map(
      project.assets.map((asset) => [
        asset.id,
        asset.kind === "assembly"
          ? asset.nodes.map((node) => node.assetId)
          : [],
      ]),
    ),
    "asset dependencies",
  );

  const hasRigCache = new Map<string, boolean>();
  function hasRig(id: string): boolean {
    if (hasRigCache.has(id)) return hasRigCache.get(id)!;
    const asset = assets.get(id);
    check(asset, "Missing asset: " + id);
    const result =
      asset.kind === "assembly" &&
      (Boolean(asset.rig) || asset.nodes.some((node) => hasRig(node.assetId)));
    hasRigCache.set(id, result);
    return result;
  }
  for (const asset of project.assets) {
    if (asset.kind === "path") {
      unique(asset.points, "path point");
      continue;
    }
    if (asset.kind === "mesh") {
      unique(asset.elements ?? [], "mesh element");
      for (const element of asset.elements ?? []) {
        if (element.source.type === "resource")
          check(
            resources.has(element.source.resourceId),
            "Missing element resource",
          );
        if (element.material.textureResourceId)
          check(
            resources.has(element.material.textureResourceId),
            "Missing element texture",
          );
      }
      if (asset.source.type === "resource")
        check(resources.has(asset.source.resourceId), "Missing model resource");
      if (asset.material.textureResourceId)
        check(
          resources.has(asset.material.textureResourceId),
          "Missing texture resource",
        );
      continue;
    }
    unique(asset.importedClips ?? [], "imported clip");
    check(
      new Set(asset.hiddenImportedClips ?? []).size ===
        (asset.hiddenImportedClips ?? []).length,
      "Duplicate hidden source clip",
    );
    if ((asset.hiddenImportedClips?.length ?? 0) > 0)
      check(Boolean(asset.importedModel), "Hidden clips require a whole GLB");
    for (const clip of asset.importedClips ?? []) {
      check(
        clip.resourceId === asset.importedModel?.resourceId,
        "Imported clip resource mismatch",
      );
      check(
        Object.hasOwn(clip.timeline.sheetsById, clip.sheetId),
        "Missing imported clip sheet",
      );
      check(
        new Set(clip.bindings.map((b) => b.objectKey)).size ===
          clip.bindings.length,
        "Duplicate imported target",
      );
    }
    if (asset.importedModel) {
      check(
        resources.has(asset.importedModel.resourceId),
        "Missing model resource",
      );
      check(!asset.rig, "Imported and rigid rigs cannot share an asset");
    }
    const nodes = hierarchy(asset.nodes, "definition node");
    const clips = unique(asset.clips, "clip");
    unique(asset.rules, "event rule");
    for (const node of asset.nodes) {
      check(assets.has(node.assetId), "Missing child asset");
      validateOverrides(project.assets, node.assetId, node.overrides ?? []);
      if (hasRig(node.assetId)) {
        let ancestor: typeof node | undefined = node;
        while (ancestor) {
          check(
            uniform(ancestor.transform),
            "Rig ancestry requires positive uniform scale",
          );
          ancestor = ancestor.parentId
            ? nodes.get(ancestor.parentId)
            : undefined;
        }
      }
    }
    if (asset.rig) {
      const bones = hierarchy(asset.rig.bones, "bone");
      const controls = unique(asset.rig.controls, "IK control");
      unique(asset.rig.chains, "IK chain");
      const bound = new Set<string>();
      for (const bone of asset.rig.bones)
        check(
          bone.rest.scale.every((value) => Math.abs(value - 1) < 1e-9),
          "Bone rest scale must be one; scale the containing assembly instead",
        );
      for (const binding of asset.rig.bindings) {
        check(
          binding.target.kind === "node" &&
            binding.target.occurrenceIds.length === 0,
          "Rigid bindings must address a direct piece in their owning assembly",
        );
        resolveTarget(project.assets, asset.id, binding.target);
        check(bones.has(binding.boneId), "Missing binding bone");
        let parentId = nodes.get(binding.target.id)!.parentId;
        while (parentId) {
          const parent = nodes.get(parentId)!;
          check(
            uniform(parent.transform),
            "Bound piece parents require positive uniform scale",
          );
          parentId = parent.parentId;
        }
        const key = targetKey(binding.target);
        check(!bound.has(key), "Piece bound to multiple bones");
        bound.add(key);
      }
      for (const skin of asset.rig.skins ?? []) {
        check(
          skin.target.kind === "node" && skin.target.occurrenceIds.length === 0,
          "Skin bindings must address a direct piece in their owning assembly",
        );
        resolveTarget(project.assets, asset.id, skin.target);
        const key = targetKey(skin.target);
        check(!bound.has(key), "A piece is either bound to a bone or skinned");
        bound.add(key);
      }
      const writers = new Set<string>();
      for (const chain of asset.rig.chains) {
        const root = bones.get(chain.rootBoneId);
        const middle = bones.get(chain.midBoneId);
        check(
          root && middle && middle.parentId === root.id,
          "IK requires two directly connected bones",
        );
        check(
          middle.rest.position.every(
            (value, axis) =>
              Math.abs(value - (axis === 1 ? root.length : 0)) < 1e-7,
          ),
          "IK middle origin must coincide with the root endpoint",
        );
        check(
          controls.has(chain.targetControlId) &&
            controls.has(chain.poleControlId),
          "Missing IK control",
        );
        check(
          chain.targetControlId !== chain.poleControlId,
          "IK target and pole must differ",
        );
        if (chain.mode === "ik")
          for (const bone of [root, middle]) {
            check(!writers.has(bone.id), "Competing IK writers");
            writers.add(bone.id);
          }
      }
    }
    for (const clip of asset.clips) {
      check(
        Object.hasOwn(clip.timeline.sheetsById, clip.sheetId),
        "Missing clip sheet",
      );
      const keys = new Set<string>();
      for (const binding of clip.targets) {
        check(!keys.has(binding.objectKey), "Duplicate animation object key");
        keys.add(binding.objectKey);
        const resolved = resolveTarget(
          project.assets,
          asset.id,
          binding.target,
        );
        if (
          binding.target.kind === "bone" &&
          resolved.asset.kind === "assembly"
        ) {
          const id = binding.target.id;
          check(
            !resolved.asset.rig?.chains.some(
              (chain) =>
                chain.mode === "ik" &&
                (chain.rootBoneId === id || chain.midBoneId === id),
            ),
            "Animate IK controls instead of bones owned by an IK chain",
          );
        }
      }
    }
    for (const rule of asset.rules) {
      // Imported assets list their clips from the GLB, not from `clips`.
      const own = new Set(assetClipOptions(asset).map((clip) => clip.id));
      if ("clipId" in rule.source)
        check(
          clips.has(rule.source.clipId) || own.has(rule.source.clipId),
          "Missing event source clip",
        );
      const targetAsset = resolveTarget(project.assets, asset.id, {
        kind: "root",
        occurrenceIds: rule.action.occurrenceIds,
      }).asset;
      const action = rule.action;
      if (action.type === "play")
        check(
          targetAsset.kind === "assembly" &&
            assetClipOptions(targetAsset).some(
              (clip) => clip.id === action.clipId,
            ),
          "Missing event action clip",
        );
    }
  }
  for (const instance of project.instances) {
    check(assets.has(instance.assetId), "Missing instance asset");
    validateOverrides(project.assets, instance.assetId, instance.overrides);
    if (hasRig(instance.assetId)) {
      let ancestor: typeof instance | undefined = instance;
      while (ancestor) {
        check(
          uniform(ancestor.transform),
          "Rig ancestry requires positive uniform scale",
        );
        ancestor = ancestor.parentId
          ? instances.get(ancestor.parentId)
          : undefined;
      }
    }
  }
  const scene = sceneAnimationScope(project);
  unique(scene.clips, "scene clip");
  for (const clip of scene.clips) {
    check(
      Object.hasOwn(clip.timeline.sheetsById, clip.sheetId),
      "Missing scene clip sheet",
    );
    unique(
      clip.targets.map((t) => ({ id: t.objectKey })),
      "scene target",
    );
    for (const binding of clip.targets)
      resolveTarget([...project.assets, scene], scene.id, binding.target);
  }
  return project;
}
export const serializeProject = (project: ProjectDocument): string =>
  JSON.stringify(parseProject(project), null, 2);
export const deserializeProject = (text: string): ProjectDocument =>
  parseProject(JSON.parse(text));
