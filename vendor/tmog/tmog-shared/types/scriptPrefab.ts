/**
 * Script Prefab type definitions for the game editor.
 *
 * A ScriptPrefab is a reusable, tuned script blueprint stored in a library.
 * It references a shared script Asset (the code) and bundles a set of
 * variable defaults (the tuned values — e.g. "bounce speed = 8.5").
 *
 * When instantiated on a block, a Script component is added pointing to the
 * same asset, pre-filled with the prefab's variable defaults. The instance
 * can then override individual variables; non-overridden variables keep
 * tracking the master.
 *
 * NOTE: This module is storage/transport only. It must not import from
 * game-editor features so a future external script editor can reuse it.
 */

export type ScriptVariableValue = number | string | boolean;

/**
 * A script prefab entry in the library (source of truth).
 *
 * - `asset_id` points to the shared script Asset holding the code.
 * - `variable_defaults` are the tuned values that make this prefab distinctive
 *   (e.g. BallBounce = gravity -12, amplitude 0.3).
 */
export type ScriptPrefab = {
  id: string;
  name: string;
  node_id: string;
  /** @deprecated Use node_id. Kept for backward-compat with persisted store entries. */
  asset_id?: string;
  variable_defaults: Record<string, ScriptVariableValue>;
  created_at: string;
  updated_at: string;
};

/**
 * Links a Script component in the scene back to its source script prefab.
 *
 * `overrides` records which variables the instance customized. When a
 * variable is present in overrides, master updates to that variable are
 * ignored for this instance (Unity-style merge).
 */
export type ScriptInstanceLink = {
  prefab_id: string;
  component_client_id: string;
  overrides: Record<string, ScriptVariableValue>;
};

export type CreateScriptPrefabParams = {
  name: string;
  node_id: string;
  variable_defaults: Record<string, ScriptVariableValue>;
};
