import "./assetPresentation.css";
import type { AssetDefinition } from "@k511/core";
import type { HierarchyNode } from "@k511/ds";

/** One visual type vocabulary for library assets and their occurrences. */
export function assetIcon(
  asset: AssetDefinition | undefined,
): HierarchyNode["icon"] {
  return asset?.kind === "assembly" ? (asset.rig ? "bone" : "boxes") : "box";
}
