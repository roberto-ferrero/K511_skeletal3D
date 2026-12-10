import "./assetPresentation.css";
import { rigKind, type AssetDefinition } from "@k511/core";
import type { HierarchyNode } from "@k511/ds";

/** One visual type vocabulary for library assets and their occurrences. */
export function assetIcon(
  asset: AssetDefinition | undefined,
): HierarchyNode["icon"] {
  // Rigid rigs (built here) show a bone; skinned ones (imported) a bone in
  // its skin.
  const rig = asset ? rigKind(asset) : null;
  return !asset
    ? "box"
    : rig === "skinned"
      ? "bone-skin"
      : rig === "rigid"
        ? "bone"
        : asset.kind === "assembly"
          ? "boxes"
          : asset.kind === "path"
            ? "spline"
            : "box";
}
