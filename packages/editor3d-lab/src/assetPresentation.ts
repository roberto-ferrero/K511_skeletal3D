import "./assetPresentation.css";
import { assetType, type AssetDefinition } from "@k511/core";
import type { HierarchyNode } from "@k511/ds";

/** One visual type vocabulary for library assets and their occurrences. */
export function assetIcon(
  asset: AssetDefinition | undefined,
): HierarchyNode["icon"] {
  return !asset
    ? "box"
    : assetType(asset) === "RiggedAssembly"
      ? "bone"
      : asset.kind === "assembly"
        ? "boxes"
        : "box";
}
