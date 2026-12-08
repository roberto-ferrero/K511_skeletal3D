import { create } from "zustand";
import { immer } from "zustand/middleware/immer";
import { notifications } from "@mantine/notifications";
import { current } from "immer";

import type { AxisMapping, CommandMapping } from "../../types/inputMappings";
import type {
  Project,
  ProjectDimensions,
  SceneEnvironmentSettings,
} from "../../types/pageGraph";
import { getSceneEnvironment } from "../../constants/sceneEnvironmentPresets";
import type { Operation } from "../../operations/types";

import { initializeGraph } from "./initializeGraph";
import { State } from "./types";

const MAX_HISTORY_SIZE = 100;

export const useGraphStore = create(
  immer<State>(() => ({
    graph: null,
    undoStack: [],
    redoStack: [],
    canUndo: false,
    canRedo: false,
    canEdit: true,
  })),
);

/**
 * Initializes the graph store with a project.
 * Resets undo/redo history and sets the selected page.
 *
 * @param project - The project to initialize the graph with
 * @param pageParam - Optional page client ID to select. If not provided, selects the first page
 */
export function initialize(project: Project, pageParam?: string) {
  const { setState: set } = useGraphStore;
  const graph = initializeGraph({ project, pageParam });
  console.log(`[initialize] project`, project, pageParam);
  console.log(`[initialize] graph`, graph);
  set({
    graph,
    undoStack: [],
    redoStack: [],
    canUndo: false,
    canRedo: false,
    canEdit: project.permissions?.can_edit ?? false,
  });
}

/**
 * Applies an operation to the graph and adds its inverse to the undo stack.
 * Clears the redo stack when a new operation is applied.
 * Limits undo history to MAX_HISTORY_SIZE.
 *
 * @param operation - The operation to apply to the graph
 */
export function applyOperation(operation: Operation) {
  const { setState: set } = useGraphStore;

  set((draft) => {
    if (!draft.graph) {
      console.warn("Cannot apply operation: graph not initialized");
      return;
    }

    // Use Immer's current() to get an immutable snapshot, avoiding proxy revocation issues
    const snapshot = current(draft.graph);
    const inverseOperation = operation.apply(draft.graph, snapshot);
    if (!inverseOperation) {
      console.warn("[applyOperation] Operation returned null inverse");
      return;
    }

    draft.undoStack.push(inverseOperation);

    if (draft.undoStack.length > MAX_HISTORY_SIZE) {
      draft.undoStack.shift();
    }

    draft.redoStack = [];
    draft.canUndo = true;
    draft.canRedo = false;
  });
}

/**
 * Undoes the last operation by applying it in reverse.
 * Adds the redo operation to the redo stack.
 * No-op if graph is not initialized or undo stack is empty.
 */
export function undo() {
  const { setState: set } = useGraphStore;

  set((draft) => {
    if (!draft.graph || draft.undoStack.length === 0) return;

    const operationToUndo = draft.undoStack[draft.undoStack.length - 1];
    // Use Immer's current() to get an immutable snapshot, avoiding proxy revocation issues
    const snapshot = current(draft.graph);

    // Always pop from undo stack to prevent infinite loop on error
    draft.undoStack.pop();
    draft.canUndo = draft.undoStack.length > 0;

    let redoOperation;
    try {
      redoOperation = operationToUndo.apply(draft.graph, snapshot);
    } catch (err) {
      console.error(
        "[undo] Error applying undo operation - state may be inconsistent:",
        err,
      );
      notifications.show({
        title: "Error al deshacer",
        message: "Ocurrió un error al deshacer. Por favor, recarga la página.",
        color: "red",
      });
      // Clear redo stack since we can't reliably redo
      draft.redoStack = [];
      draft.canRedo = false;
      return;
    }

    if (!redoOperation) return;

    draft.redoStack.push(redoOperation);
    if (draft.redoStack.length > MAX_HISTORY_SIZE) {
      draft.redoStack.shift();
    }
    draft.canRedo = true;
  });
}

/**
 * Redoes the last undone operation.
 * Adds the undo operation back to the undo stack.
 * No-op if graph is not initialized or redo stack is empty.
 */
export function redo() {
  const { setState: set } = useGraphStore;

  set((draft) => {
    if (!draft.graph || draft.redoStack.length === 0) return;

    const operationToRedo = draft.redoStack[draft.redoStack.length - 1];
    // Use Immer's current() to get an immutable snapshot, avoiding proxy revocation issues
    const snapshot = current(draft.graph);
    const undoOperation = operationToRedo.apply(draft.graph, snapshot);

    draft.redoStack.pop();
    draft.canRedo = draft.redoStack.length > 0;

    if (!undoOperation) return;

    draft.undoStack.push(undoOperation);

    if (draft.undoStack.length > MAX_HISTORY_SIZE) {
      draft.undoStack.shift();
    }

    draft.canUndo = true;
  });
}

/**
 * Updates the currently selected page in the graph.
 * No-op if graph is not initialized.
 *
 * @param id - The client ID of the page to select
 */
export function selectPage(id: string) {
  const { setState: set } = useGraphStore;

  set((draft) => {
    if (draft.graph) {
      draft.graph.page_client_id = id;
    }
  });
}

type SelectBlockOptions = {
  additive?: boolean;
};

/**
 * Updates the currently selected block(s) in the graph.
 * No-op if graph is not initialized.
 *
 * @param id - The client ID of the block to select, or null to deselect all
 * @param options.additive - If true, toggle the block in the selection set instead of replacing
 */
export function selectBlock(id: string | null, options?: SelectBlockOptions) {
  const { setState: set } = useGraphStore;
  const additive = options?.additive ?? false;

  set((draft) => {
    if (!draft.graph) {
      return;
    }

    if (id === null) {
      draft.graph.selected_block_client_id = null;
      draft.graph.multiselected_block_client_ids.clear();
      return;
    }

    if (additive) {
      if (draft.graph.multiselected_block_client_ids.has(id)) {
        draft.graph.multiselected_block_client_ids.delete(id);
      } else {
        draft.graph.multiselected_block_client_ids.add(id);
      }
      const ids = Array.from(draft.graph.multiselected_block_client_ids);
      draft.graph.selected_block_client_id = ids.length > 0 ? ids[0] : null;
    } else {
      draft.graph.multiselected_block_client_ids.clear();
      draft.graph.multiselected_block_client_ids.add(id);
      draft.graph.selected_block_client_id = id;
    }
  });
}

export function updateProjectName(name: string) {
  const { setState: set } = useGraphStore;

  set((draft) => {
    if (draft.graph) {
      draft.graph.name = name;
    }
  });
}

export function updateProjectFactsheet(factsheetId: string | null) {
  const { setState: set } = useGraphStore;

  set((draft) => {
    if (draft.graph) {
      draft.graph.factsheet_id = factsheetId;
    }
  });
}

export function updateProjectDimensions(
  dimensions: Partial<ProjectDimensions>,
) {
  const { setState: set } = useGraphStore;

  set((draft) => {
    if (draft.graph) {
      if (dimensions.width !== undefined) {
        draft.graph.metadata.width = dimensions.width;
        // we look for camera, there should be maximum 1 camera
        for (const block of draft.graph.blocks.values()) {
          if (block.type === "camera" && !block.deleted) {
            block.metadata.left = -dimensions.width / 2;
            block.metadata.right = dimensions.width / 2;
            break;
          }
        }
      }
      if (dimensions.height !== undefined) {
        draft.graph.metadata.height = dimensions.height;
        // we look for camera, there should be maximum 1 camera
        for (const block of draft.graph.blocks.values()) {
          if (block.type === "camera" && !block.deleted) {
            block.metadata.top = -dimensions.height / 2;
            block.metadata.bottom = dimensions.height / 2;
            break;
          }
        }
      }
      if (dimensions.keepProportions !== undefined)
        draft.graph.metadata.keep_proportions = dimensions.keepProportions;
      if (dimensions.ratio !== undefined)
        draft.graph.metadata.ratio = dimensions.ratio;
    }
  });
}

export function updateInputMappings(
  commands: CommandMapping[],
  axes: AxisMapping[],
) {
  const { setState: set } = useGraphStore;

  set((draft) => {
    if (draft.graph) {
      draft.graph.metadata.command_mappings = commands;
      draft.graph.metadata.axis_mappings = axes;
    }
  });
}

export function updateLockZAxis(lockZAxis: boolean) {
  const { setState: set } = useGraphStore;

  set((draft) => {
    if (draft.graph) {
      draft.graph.metadata.lock_z_axis = lockZAxis;
    }
  });
}

/**
 * Merges a partial scene environment (ambient, IBL, fog) into the project's
 * metadata so the viewport re-renders the new atmosphere immediately; the
 * settings panel persists the same object to the API.
 */
export function updateSceneEnvironment(
  settings: Partial<SceneEnvironmentSettings>,
) {
  const { setState: set } = useGraphStore;

  set((draft) => {
    if (draft.graph) {
      draft.graph.metadata.scene_environment = {
        ...getSceneEnvironment(draft.graph.metadata.scene_environment),
        ...settings,
      };
    }
  });
}

/**
 * Syncs the graph's assets with the latest project data.
 * Called when Inertia reloads the project props (e.g. after asset upload/delete).
 *
 * @param assets - The latest assets from the project props
 */
export function syncAssets(assets: Project["assets"]) {
  const { setState: set } = useGraphStore;

  set((draft) => {
    if (draft.graph) {
      draft.graph.assets = assets;
    }
  });
}
