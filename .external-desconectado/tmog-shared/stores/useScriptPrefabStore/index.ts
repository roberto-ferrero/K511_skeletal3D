import { create } from "zustand";
import { immer } from "zustand/middleware/immer";
import { persist } from "zustand/middleware";
import type {
  ScriptPrefab,
  ScriptInstanceLink,
  ScriptVariableValue,
} from "@shared/types/scriptPrefab";

export interface ScriptPrefabState {
  /** The script prefab library — source of truth for tuned script blueprints */
  prefabs: Record<string, ScriptPrefab>;
  /** Maps component_client_id → ScriptInstanceLink for every script prefab instance */
  instanceLinks: Record<string, ScriptInstanceLink>;
  /** Currently selected script prefab for editing in the inspector (transient) */
  selectedPrefabId: string | null;
}

const initialState: ScriptPrefabState = {
  prefabs: {},
  instanceLinks: {},
  selectedPrefabId: null,
};

export const useScriptPrefabStore = create<ScriptPrefabState>()(
  persist(
    immer<ScriptPrefabState>(() => ({ ...initialState })),
    {
      name: "tmog_script_prefab_store",
      partialize: (state) => ({
        prefabs: state.prefabs,
        instanceLinks: state.instanceLinks,
      }),
    },
  ),
);

export function selectScriptPrefab(prefabId: string) {
  useScriptPrefabStore.setState((draft) => {
    draft.selectedPrefabId = prefabId;
  });
}

export function deselectScriptPrefab() {
  useScriptPrefabStore.setState((draft) => {
    draft.selectedPrefabId = null;
  });
}

export function addScriptPrefab(
  name: string,
  nodeId: string,
  variableDefaults: Record<string, ScriptVariableValue>,
): ScriptPrefab {
  const now = new Date().toISOString();
  const prefab: ScriptPrefab = {
    id: crypto.randomUUID(),
    name,
    node_id: nodeId,
    variable_defaults: { ...variableDefaults },
    created_at: now,
    updated_at: now,
  };

  useScriptPrefabStore.setState((draft) => {
    draft.prefabs[prefab.id] = prefab;
  });

  return prefab;
}

/**
 * Removes a script prefab and unlinks all instances. Returns the component
 * client IDs that were instances, so the caller can decide what to do with
 * them (they become standalone script components — their metadata survives).
 */
export function removeScriptPrefab(prefabId: string): string[] {
  const affectedComponents: string[] = [];

  useScriptPrefabStore.setState((draft) => {
    delete draft.prefabs[prefabId];

    if (draft.selectedPrefabId === prefabId) {
      draft.selectedPrefabId = null;
    }

    for (const [componentId, link] of Object.entries(draft.instanceLinks)) {
      if (link.prefab_id === prefabId) {
        affectedComponents.push(componentId);
        delete draft.instanceLinks[componentId];
      }
    }
  });

  return affectedComponents;
}

export function renameScriptPrefab(prefabId: string, name: string) {
  useScriptPrefabStore.setState((draft) => {
    const prefab = draft.prefabs[prefabId];
    if (!prefab) return;
    prefab.name = name;
    prefab.updated_at = new Date().toISOString();
  });
}

/**
 * Updates the tuned variable defaults of a script prefab.
 * Caller is expected to propagate this change to all non-overriding instances
 * via `propagateScriptPrefabUpdate` (see actions/propagateScriptPrefabUpdate).
 */
export function updateScriptPrefabDefaults(
  prefabId: string,
  variableDefaults: Record<string, ScriptVariableValue>,
) {
  useScriptPrefabStore.setState((draft) => {
    const prefab = draft.prefabs[prefabId];
    if (!prefab) return;
    prefab.variable_defaults = { ...variableDefaults };
    prefab.updated_at = new Date().toISOString();
  });
}

export function linkScriptInstance(
  componentClientId: string,
  prefabId: string,
) {
  useScriptPrefabStore.setState((draft) => {
    draft.instanceLinks[componentClientId] = {
      prefab_id: prefabId,
      component_client_id: componentClientId,
      overrides: {},
    };
  });
}

/**
 * Disconnects an instance from its master: removes the tracking link while
 * leaving the component's current asset and variable values intact.
 *
 * After disconnect, future master edits won't propagate. Code is still shared
 * via the underlying script asset — if the user wants code independence too,
 * they should create a new script asset ("Create new script" on the component).
 */
export function unlinkScriptInstance(componentClientId: string) {
  useScriptPrefabStore.setState((draft) => {
    delete draft.instanceLinks[componentClientId];
  });
}

export function setScriptOverride(
  componentClientId: string,
  varName: string,
  value: ScriptVariableValue,
) {
  useScriptPrefabStore.setState((draft) => {
    const link = draft.instanceLinks[componentClientId];
    if (!link) return;
    link.overrides[varName] = value;
  });
}

export function clearScriptOverride(
  componentClientId: string,
  varName: string,
) {
  useScriptPrefabStore.setState((draft) => {
    const link = draft.instanceLinks[componentClientId];
    if (!link) return;
    delete link.overrides[varName];
  });
}

export function clearAllScriptOverrides(componentClientId: string) {
  useScriptPrefabStore.setState((draft) => {
    const link = draft.instanceLinks[componentClientId];
    if (!link) return;
    link.overrides = {};
  });
}

export function getScriptInstanceLink(
  componentClientId: string,
): ScriptInstanceLink | undefined {
  return useScriptPrefabStore.getState().instanceLinks[componentClientId];
}

export function getSourceScriptPrefab(
  componentClientId: string,
): ScriptPrefab | undefined {
  const link = useScriptPrefabStore.getState().instanceLinks[componentClientId];
  if (!link) return undefined;
  return useScriptPrefabStore.getState().prefabs[link.prefab_id];
}

export function getScriptPrefabList(): ScriptPrefab[] {
  return Object.values(useScriptPrefabStore.getState().prefabs);
}

export function getScriptInstancesOfPrefab(prefabId: string): string[] {
  const links = useScriptPrefabStore.getState().instanceLinks;
  return Object.entries(links)
    .filter(([, link]) => link.prefab_id === prefabId)
    .map(([componentId]) => componentId);
}
