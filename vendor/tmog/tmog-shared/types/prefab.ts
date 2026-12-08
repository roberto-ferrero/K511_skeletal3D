/**
 * Prefab type definitions for the game editor.
 *
 * A Prefab is a reusable blueprint stored in a library. When instantiated
 * into a scene, each instance maintains a link back to the source prefab
 * and can override specific properties. Non-overridden properties stay in
 * sync with the source prefab.
 */

import type { ElementTemplate } from "./element";

export type PrefabScope = "project" | "group";

/**
 * A prefab entry in the library (source of truth).
 */
export type Prefab = {
  id: string;
  name: string;
  template: ElementTemplate;
  asset_id?: string;
  /** Where this prefab lives: "project" (default) or "group" (team library). */
  scope?: PrefabScope;
  /** Set when scope === "group" — the group this prefab is shared with. */
  group_id?: string;
  created_at: string;
  updated_at: string;
};

/**
 * Links a scene block instance back to its source prefab.
 * `overrides` stores property-level overrides using dot-path keys
 * (e.g. "material.color", "mesh.width"). When a property path is present
 * in overrides, the instance value takes priority over the prefab default.
 */
export type PrefabInstanceLink = {
  prefab_id: string;
  instance_block_client_id: string;
  overrides: Record<string, unknown>;
};

export type CreatePrefabParams = {
  name: string;
  template: ElementTemplate;
};
