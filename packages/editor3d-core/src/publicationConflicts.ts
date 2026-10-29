import {
  type AssetDefinition,
  type AssemblyNode,
  type ProjectDocument,
  type PropertyOverride,
  type TargetAddress,
  targetKey,
} from "./model";
import { parseProject, resolveTarget } from "./validation";
import {
  overrideIssue,
  overrideKey,
  editableProperty,
  inheritedOverrideValue,
  listOverrideTargets,
} from "./overrides";
import { assetDependents, type AssetPublication } from "./assetDraft";
import type { EditorCommand } from "./history";
const copy = <T>(value: T): T => JSON.parse(JSON.stringify(value)) as T;
export type OverrideOwner =
  | { kind: "instance"; id: string }
  | { kind: "asset-node"; assetId: string; nodeId: string };
export interface PublicationConflict {
  id: string;
  owner: OverrideOwner;
  ownerLabel: string;
  assetId: string;
  override: PropertyOverride;
  reason: string;
  previousValue: unknown;
  nextValue: unknown;
  compatibleTargets: { target: TargetAddress; label: string }[];
}
export interface StagedAssetPublication {
  before: ProjectDocument;
  proposed: ProjectDocument;
  publication: AssetPublication;
  conflicts: PublicationConflict[];
}
export type ConflictResolution =
  | { conflictId: string; action: "discard" }
  | { conflictId: string; action: "remap"; target: TargetAddress };
export class AssetPublicationConflictError extends Error {
  constructor(readonly stage: StagedAssetPublication) {
    super("Asset publication requires explicit override conflict resolution");
    this.name = "AssetPublicationConflictError";
  }
}
function owners(document: ProjectDocument) {
  const result = document.instances.map((node) => ({
    owner: { kind: "instance", id: node.id } as OverrideOwner,
    node,
    label: node.name,
  }));
  for (const asset of document.assets)
    if (asset.kind === "assembly")
      for (const node of asset.nodes)
        result.push({
          owner: { kind: "asset-node", assetId: asset.id, nodeId: node.id },
          node: { ...node, overrides: node.overrides ?? [] },
          label: asset.name + " / " + node.name,
        });
  return result;
}
function ownerNode(
  document: ProjectDocument,
  owner: OverrideOwner,
): AssemblyNode | undefined {
  if (owner.kind === "instance")
    return document.instances.find((i) => i.id === owner.id);
  const asset = document.assets.find((a) => a.id === owner.assetId);
  return asset?.kind === "assembly"
    ? asset.nodes.find((n) => n.id === owner.nodeId)
    : undefined;
}
function defaultValue(
  assets: AssetDefinition[],
  assetId: string,
  override: PropertyOverride,
): unknown {
  try {
    const property = editableProperty(assets, assetId, override);
    return property
      ? inheritedOverrideValue(assets, assetId, override.target, property)
      : null;
  } catch {
    return null;
  }
}
export function stagePublication(
  before: ProjectDocument,
  proposed: ProjectDocument,
  publication: AssetPublication,
): StagedAssetPublication {
  // Validate all structural references without allowing dangling overrides to erase local values.
  const structure = copy(proposed);
  structure.instances.forEach((i) => (i.overrides = []));
  for (const asset of structure.assets)
    if (asset.kind === "assembly")
      asset.nodes.forEach((n) => (n.overrides = []));
  parseProject(structure);
  const conflicts: PublicationConflict[] = [];
  for (const { owner, node, label } of owners(proposed))
    for (const override of node.overrides) {
      let reason = overrideIssue(proposed.assets, node.assetId, override);
      const previous = ownerNode(before, owner);
      // Opaque future properties still retain target-kind compatibility across revisions.
      if (
        !reason &&
        previous &&
        !editableProperty(proposed.assets, node.assetId, override)
      ) {
        try {
          const a = resolveTarget(
            before.assets,
            previous.assetId,
            override.target,
          );
          const b = resolveTarget(
            proposed.assets,
            node.assetId,
            override.target,
          );
          if (a.asset.kind !== b.asset.kind) reason = "Target kind changed";
        } catch {
          /* Newly authored valid overrides have no previous target. */
        }
      }
      if (!reason) continue;
      conflicts.push({
        id: JSON.stringify([owner, overrideKey(override)]),
        owner,
        ownerLabel: label,
        assetId: node.assetId,
        override: copy(override),
        reason,
        previousValue: previous
          ? defaultValue(before.assets, previous.assetId, override)
          : null,
        nextValue: defaultValue(proposed.assets, node.assetId, override),
        compatibleTargets: listOverrideTargets(proposed.assets, node.assetId)
          .filter(
            (item) =>
              editableProperty(proposed.assets, node.assetId, {
                ...override,
                target: item.target,
              }) &&
              !overrideIssue(proposed.assets, node.assetId, {
                ...override,
                target: item.target,
              }),
          )
          .map((item) => ({
            target: item.target,
            label: item.label + " (" + item.target.kind + ")",
          })),
      });
    }
  return copy({ before, proposed, publication, conflicts });
}
export function resolveAssetPublication(
  stage: StagedAssetPublication,
  resolutions: ConflictResolution[],
): EditorCommand {
  const choices = new Map(resolutions.map((r) => [r.conflictId, r]));
  if (
    choices.size !== resolutions.length ||
    choices.size !== stage.conflicts.length ||
    stage.conflicts.some((c) => !choices.has(c.id))
  )
    throw new Error("Resolve every conflict exactly once");
  const after = copy(stage.proposed);
  const reconciled = new Set<string>();
  for (const conflict of stage.conflicts) {
    const node = ownerNode(after, conflict.owner);
    if (!node) throw new Error("Conflict owner no longer exists");
    const choice = choices.get(conflict.id)!;
    const index =
      node.overrides?.findIndex(
        (item) => overrideKey(item) === overrideKey(conflict.override),
      ) ?? -1;
    if (index < 0) throw new Error("Conflict override no longer exists");
    if (choice.action === "discard") node.overrides!.splice(index, 1);
    else {
      if (
        !conflict.compatibleTargets.some(
          (item) => targetKey(item.target) === targetKey(choice.target),
        )
      )
        throw new Error("Incompatible remap target");
      node.overrides![index] = {
        ...node.overrides![index],
        target: copy(choice.target),
      };
    }
    if (
      conflict.owner.kind === "asset-node" &&
      conflict.owner.assetId !== stage.publication.assetId
    )
      reconciled.add(conflict.owner.assetId);
  }
  for (const asset of after.assets)
    if (reconciled.has(asset.id)) asset.revision += 1;
  const checked = parseProject(after); // Also rejects remap collisions; never overwrite another local record.
  const dependentAssetIds = new Set(stage.publication.dependentAssetIds),
    instanceIds = new Set(stage.publication.instanceIds);
  for (const id of [stage.publication.assetId, ...reconciled])
    for (const doc of [stage.before, checked]) {
      const impact = assetDependents(doc, id);
      impact.dependentAssetIds.forEach((id) => dependentAssetIds.add(id));
      impact.instanceIds.forEach((id) => instanceIds.add(id));
    }
  dependentAssetIds.delete(stage.publication.assetId);
  const publication: AssetPublication = {
    ...stage.publication,
    dependentAssetIds: [...dependentAssetIds],
    instanceIds: [...instanceIds],
    ...(reconciled.size ? { reconciledAssetIds: [...reconciled] } : {}),
  };
  const expected = JSON.stringify(stage.before);
  return {
    label: "Save asset",
    publication,
    apply(latest) {
      if (JSON.stringify(latest) !== expected)
        throw new Error(
          "The project changed before publication. Cancel and retry Save Asset.",
        );
      return copy(checked);
    },
  };
}
