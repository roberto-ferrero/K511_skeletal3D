import {
  assetSchema,
  type AssetDefinition,
  type ProjectDocument,
} from "./model";
import { parseProject } from "./validation";
import type { EditorCommand } from "./history";
import {
  stagePublication,
  resolveAssetPublication,
  AssetPublicationConflictError,
} from "./publicationConflicts";

const copy = <T>(value: T): T => JSON.parse(JSON.stringify(value)) as T;
export interface AssetDraft {
  base: AssetDefinition;
  candidate: AssetDefinition;
}
export interface AssetPublication {
  assetId: string;
  fromRevision: number;
  toRevision: number;
  dependentAssetIds: string[];
  instanceIds: string[];
  reconciledAssetIds?: string[];
}
export function openAssetDraft(
  input: ProjectDocument,
  assetId: string,
): AssetDraft {
  const asset = parseProject(input).assets.find((item) => item.id === assetId);
  if (!asset) throw new Error("Asset no longer exists");
  return { base: copy(asset), candidate: copy(asset) };
}
export function assetDependents(document: ProjectDocument, assetId: string) {
  const affected = new Set([assetId]);
  let changed = true;
  while (changed) {
    changed = false;
    for (const asset of document.assets)
      if (
        asset.kind === "assembly" &&
        !affected.has(asset.id) &&
        asset.nodes.some((node) => affected.has(node.assetId))
      ) {
        affected.add(asset.id);
        changed = true;
      }
  }
  return {
    dependentAssetIds: [...affected].filter((id) => id !== assetId),
    instanceIds: document.instances
      .filter((instance) => affected.has(instance.assetId))
      .map((instance) => instance.id),
  };
}
export function assetDraftChanged(
  base: AssetDefinition,
  candidate: AssetDefinition,
): boolean {
  const normalise = (asset: AssetDefinition) =>
    asset.kind === "assembly"
      ? {
          ...asset,
          nodes: asset.nodes.map((node) => ({
            ...node,
            overrides: node.overrides ?? [],
          })),
        }
      : asset;
  return (
    JSON.stringify(normalise(base)) !== JSON.stringify(normalise(candidate))
  );
}
/** Prepare against the latest live project, then reject any race before execution. */
export function prepareAssetPublication(
  input: ProjectDocument,
  draft: AssetDraft,
): EditorCommand {
  const document = parseProject(input),
    base = assetSchema.parse(draft.base),
    candidate = assetSchema.parse(draft.candidate);
  const current = document.assets.find((asset) => asset.id === base.id);
  if (!current || JSON.stringify(current) !== JSON.stringify(base))
    throw new Error(
      "The published asset changed. Discard this draft to reload the current revision.",
    );
  if (
    candidate.id !== base.id ||
    candidate.kind !== base.kind ||
    candidate.version !== base.version ||
    candidate.revision !== base.revision
  )
    throw new Error("Draft identity, kind and revision must stay unchanged");
  if (!assetDraftChanged(base, candidate))
    throw new Error("No draft changes to save");
  const published = { ...candidate, revision: base.revision + 1 };
  const after: ProjectDocument = {
    ...document,
    assets: document.assets.map((asset) =>
      asset.id === base.id ? published : asset,
    ),
  };
  const publication: AssetPublication = {
    assetId: base.id,
    fromRevision: base.revision,
    toRevision: published.revision,
    ...assetDependents(document, base.id),
  };
  const stage = stagePublication(document, after, publication);
  if (stage.conflicts.length) throw new AssetPublicationConflictError(stage);
  return resolveAssetPublication(stage, []);
}
