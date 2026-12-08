import { create } from "zustand";
import { immer } from "zustand/middleware/immer";
import { persist } from "zustand/middleware";
import type { Prefab, PrefabInstanceLink } from "@shared/types/prefab";
import type { ElementTemplate } from "@shared/types/element";
import {
  deletePrefabAsset,
  updatePrefabAsset,
  fetchPrefabAssets,
  fetchPrefabTemplate,
  fetchSharedPrefabAssets,
} from "@shared/api/prefabs";
import { useGraphStore } from "@shared/stores/useGraphStore";

export interface PrefabState {
  /** The prefab library — source of truth for all prefab blueprints */
  prefabs: Record<string, Prefab>;
  /** Maps block_client_id → PrefabInstanceLink for every prefab instance in the scene */
  instanceLinks: Record<string, PrefabInstanceLink>;
  /** Currently selected prefab ID for editing in the inspector (transient, not persisted) */
  selectedPrefabId: string | null;
}

const initialState: PrefabState = {
  prefabs: {},
  instanceLinks: {},
  selectedPrefabId: null,
};

export const usePrefabStore = create<PrefabState>()(
  persist(
    immer<PrefabState>(() => ({ ...initialState })),
    {
      name: "tmog_prefab_store",
      partialize: (state) => ({
        prefabs: state.prefabs,
        instanceLinks: state.instanceLinks,
      }),
    },
  ),
);

function getProjectId(): string | undefined {
  return useGraphStore.getState().graph?.id;
}

export function selectPrefab(prefabId: string) {
  usePrefabStore.setState((draft) => {
    draft.selectedPrefabId = prefabId;
  });
}

export function deselectPrefab() {
  usePrefabStore.setState((draft) => {
    draft.selectedPrefabId = null;
  });
}

/**
 * Adds a new prefab to the library.
 */
export function addPrefab(name: string, template: ElementTemplate): Prefab {
  const now = new Date().toISOString();
  const prefab: Prefab = {
    id: crypto.randomUUID(),
    name,
    template,
    created_at: now,
    updated_at: now,
  };

  usePrefabStore.setState((draft) => {
    draft.prefabs[prefab.id] = prefab;
  });

  return prefab;
}

/**
 * Removes a prefab from the library and unlinks all instances.
 * Also deletes the backend asset if one exists.
 */
export function removePrefab(prefabId: string): string[] {
  const prefab = usePrefabStore.getState().prefabs[prefabId];
  const affectedBlockIds: string[] = [];

  usePrefabStore.setState((draft) => {
    delete draft.prefabs[prefabId];

    if (draft.selectedPrefabId === prefabId) {
      draft.selectedPrefabId = null;
    }

    for (const [blockId, link] of Object.entries(draft.instanceLinks)) {
      if (link.prefab_id === prefabId) {
        affectedBlockIds.push(blockId);
        delete draft.instanceLinks[blockId];
      }
    }
  });

  if (prefab?.asset_id) {
    deletePrefabAsset(prefab.asset_id).catch((err) => {
      console.error("[removePrefab] Failed to delete backend asset:", err);
    });
  }

  return affectedBlockIds;
}

/**
 * Updates a prefab's template in the library.
 * Also uploads a new version to the backend if the prefab has an asset_id.
 */
export function updatePrefabTemplate(
  prefabId: string,
  template: ElementTemplate,
) {
  usePrefabStore.setState((draft) => {
    const prefab = draft.prefabs[prefabId];
    if (!prefab) return;
    prefab.template = template;
    prefab.updated_at = new Date().toISOString();
  });

  const prefab = usePrefabStore.getState().prefabs[prefabId];
  const projectId = getProjectId();
  if (prefab?.asset_id && projectId) {
    updatePrefabAsset(projectId, prefab.asset_id, prefab.name, template).catch(
      (err) => {
        console.error("[updatePrefabTemplate] Failed to sync to backend:", err);
      },
    );
  }
}

/**
 * Renames a prefab in the library.
 * Also syncs the updated template to the backend.
 */
export function renamePrefab(prefabId: string, name: string) {
  usePrefabStore.setState((draft) => {
    const prefab = draft.prefabs[prefabId];
    if (!prefab) return;
    prefab.name = name;
    prefab.updated_at = new Date().toISOString();
  });

  const prefab = usePrefabStore.getState().prefabs[prefabId];
  const projectId = getProjectId();
  if (prefab?.asset_id && projectId) {
    updatePrefabAsset(projectId, prefab.asset_id, name, prefab.template).catch(
      (err) => {
        console.error("[renamePrefab] Failed to sync to backend:", err);
      },
    );
  }
}

/**
 * Registers a block as an instance of a prefab.
 */
export function linkInstance(blockClientId: string, prefabId: string) {
  usePrefabStore.setState((draft) => {
    draft.instanceLinks[blockClientId] = {
      prefab_id: prefabId,
      instance_block_client_id: blockClientId,
      overrides: {},
    };
  });
}

/**
 * Removes the prefab link from a block (makes it a standalone block).
 */
export function unlinkInstance(blockClientId: string) {
  usePrefabStore.setState((draft) => {
    delete draft.instanceLinks[blockClientId];
  });
}

/**
 * Records a property override for a prefab instance.
 * Uses dot-path notation: e.g. "material.color", "mesh.width"
 */
export function setOverride(
  blockClientId: string,
  path: string,
  value: unknown,
) {
  usePrefabStore.setState((draft) => {
    const link = draft.instanceLinks[blockClientId];
    if (!link) return;
    link.overrides[path] = value;
  });
}

/**
 * Clears a specific override, reverting the property to the prefab default.
 */
export function clearOverride(blockClientId: string, path: string) {
  usePrefabStore.setState((draft) => {
    const link = draft.instanceLinks[blockClientId];
    if (!link) return;
    delete link.overrides[path];
  });
}

/**
 * Clears all overrides for a prefab instance.
 */
export function clearAllOverrides(blockClientId: string) {
  usePrefabStore.setState((draft) => {
    const link = draft.instanceLinks[blockClientId];
    if (!link) return;
    link.overrides = {};
  });
}

/**
 * Returns the prefab link for a block, or undefined if it's not a prefab instance.
 */
export function getInstanceLink(
  blockClientId: string,
): PrefabInstanceLink | undefined {
  return usePrefabStore.getState().instanceLinks[blockClientId];
}

/**
 * Returns the source prefab for a given instance block.
 */
export function getSourcePrefab(blockClientId: string): Prefab | undefined {
  const link = usePrefabStore.getState().instanceLinks[blockClientId];
  if (!link) return undefined;
  return usePrefabStore.getState().prefabs[link.prefab_id];
}

/**
 * Returns all prefabs in the library as an array.
 */
export function getPrefabList(): Prefab[] {
  return Object.values(usePrefabStore.getState().prefabs);
}

/**
 * Returns all instance block IDs linked to a given prefab.
 */
export function getInstancesOfPrefab(prefabId: string): string[] {
  const links = usePrefabStore.getState().instanceLinks;
  return Object.entries(links)
    .filter(([, link]) => link.prefab_id === prefabId)
    .map(([blockId]) => blockId);
}

/**
 * Loads prefabs from the backend and merges them into the local store.
 * Backend prefabs take precedence over local-only ones with the same asset_id.
 */
export async function loadPrefabsFromBackend(projectId: string): Promise<void> {
  try {
    const assets = await fetchPrefabAssets(projectId);

    const knownAssetIds = new Set(
      Object.values(usePrefabStore.getState().prefabs)
        .map((p) => p.asset_id)
        .filter(Boolean),
    );

    for (const asset of assets) {
      if (knownAssetIds.has(asset.id)) continue;

      try {
        const template = await fetchPrefabTemplate(asset.file_url);
        const now = new Date().toISOString();
        const prefab: Prefab = {
          id: crypto.randomUUID(),
          name: template.name ?? asset.file_name.replace(/\.prefab\.json$/, ""),
          template,
          asset_id: asset.id,
          scope: "project",
          created_at: asset.inserted_at ?? now,
          updated_at: now,
        };

        usePrefabStore.setState((draft) => {
          draft.prefabs[prefab.id] = prefab;
        });
      } catch (err) {
        console.error(
          `[loadPrefabsFromBackend] Failed to load prefab from asset ${asset.id}:`,
          err,
        );
      }
    }
  } catch (err) {
    console.error(
      "[loadPrefabsFromBackend] Failed to fetch prefab assets:",
      err,
    );
  }
}

/**
 * Loads prefabs shared with any group the current user belongs to (the team
 * library). Tagged with scope: "group" so the UI can show them in a dedicated
 * section. Resolution of their referenced assets happens through the
 * project-load `shared_assets` prop, not here.
 */
export async function loadSharedPrefabsFromBackend(): Promise<void> {
  try {
    const assets = await fetchSharedPrefabAssets();

    const knownAssetIds = new Set(
      Object.values(usePrefabStore.getState().prefabs)
        .map((p) => p.asset_id)
        .filter(Boolean),
    );

    for (const asset of assets) {
      if (knownAssetIds.has(asset.id)) continue;

      try {
        const template = await fetchPrefabTemplate(asset.file_url);
        const now = new Date().toISOString();
        const prefab: Prefab = {
          id: crypto.randomUUID(),
          name: template.name ?? asset.file_name.replace(/\.prefab\.json$/, ""),
          template,
          asset_id: asset.id,
          scope: "group",
          created_at: asset.inserted_at ?? now,
          updated_at: now,
        };

        usePrefabStore.setState((draft) => {
          draft.prefabs[prefab.id] = prefab;
        });
      } catch (err) {
        console.error(
          `[loadSharedPrefabsFromBackend] Failed to load shared prefab from asset ${asset.id}:`,
          err,
        );
      }
    }
  } catch (err) {
    console.error(
      "[loadSharedPrefabsFromBackend] Failed to fetch shared prefab assets:",
      err,
    );
  }
}
