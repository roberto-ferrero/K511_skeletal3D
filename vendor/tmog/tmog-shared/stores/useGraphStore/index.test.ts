import { enableMapSet } from "immer";
import "zustand/middleware/immer";

import { act, renderHook } from "@testing-library/react";
import type { Project } from "@/types/pageGraph";

import {
  useGraphStore,
  initialize,
  applyOperation,
  undo,
  redo,
  selectPage,
  selectBlock,
} from ".";
import AddPage from "../../operations/AddPage";
import type { Operation } from "../../operations/types";

enableMapSet();

const createMockProject = (): Project => ({
  id: "project-1",
  name: "Test Project",
  description: "Test Description",
  project_type: "game",
  status: "active",
  favorite: false,
  metadata: {
    keep_proportions: true,
    width: 1920,
    height: 1080,
    ratio: "16:9",
    tags: [],
    command_mappings: [],
    axis_mappings: [],
  },
  pages: [
    {
      id: "page-1",
      client_id: "page-client-1",
      name: "Page 1",
      metadata: {},
      index: 0,
    },
    {
      id: "page-2",
      client_id: "page-client-2",
      name: "Page 2",
      metadata: {},
      index: 1,
    },
  ],
});

const createMockOperation = (
  applyResult: Operation | null = null,
): Operation => ({
  apply: vi.fn().mockReturnValue(applyResult),
  encode: vi.fn(),
  payload: {},
});

describe("useGraphStore", () => {
  beforeEach(() => {
    act(() => {
      initialize(createMockProject());
    });
  });

  describe("initialize", () => {
    it("should initialize the graph with project data", () => {
      const { result } = renderHook(() => useGraphStore());
      const mockProject = createMockProject();

      act(() => {
        initialize(mockProject);
      });

      expect(result.current.graph).not.toBeNull();
      expect(result.current.graph?.id).toBe("project-1");
      expect(result.current.graph?.name).toBe("Test Project");
      expect(result.current.graph?.pages.size).toBe(2);
      expect(result.current.graph?.page_ids).toHaveLength(2);
      expect(result.current.undoStack).toHaveLength(0);
      expect(result.current.redoStack).toHaveLength(0);
      expect(result.current.canUndo).toBe(false);
      expect(result.current.canRedo).toBe(false);
    });

    it("should set the first page as selected when no pageParam is provided", () => {
      const { result } = renderHook(() => useGraphStore());
      const mockProject = createMockProject();

      act(() => {
        initialize(mockProject);
      });

      expect(result.current.graph?.page_client_id).toBe("page-client-1");
    });

    it("should set the specified page as selected when pageParam is provided", () => {
      const { result } = renderHook(() => useGraphStore());
      const mockProject = createMockProject();

      act(() => {
        initialize(mockProject, "page-client-2");
      });

      expect(result.current.graph?.page_client_id).toBe("page-client-2");
    });
  });

  describe("applyOperation", () => {
    it("should apply operation and add inverse to undo stack", () => {
      const { result } = renderHook(() => useGraphStore());
      const mockInverseOperation = createMockOperation();
      const mockOperation = createMockOperation(mockInverseOperation);

      act(() => {
        applyOperation(mockOperation);
      });

      expect(mockOperation.apply).toHaveBeenCalled();
      expect(result.current.undoStack).toHaveLength(1);
      expect(result.current.undoStack[0]).toBe(mockInverseOperation);
      expect(result.current.canUndo).toBe(true);
    });

    it("should clear redo stack when applying new operation", () => {
      const { result } = renderHook(() => useGraphStore());
      const mockOperation1 = createMockOperation(createMockOperation());
      const mockOperation2 = createMockOperation(createMockOperation());

      act(() => {
        applyOperation(mockOperation1);
        undo();
        applyOperation(mockOperation2);
      });

      expect(result.current.redoStack).toHaveLength(0);
      expect(result.current.canRedo).toBe(false);
    });

    it("should not add to undo stack when operation returns null", () => {
      const { result } = renderHook(() => useGraphStore());
      const mockOperation = createMockOperation(null);

      act(() => {
        applyOperation(mockOperation);
      });

      expect(result.current.undoStack).toHaveLength(0);
      expect(result.current.canUndo).toBe(false);
    });

    it("should warn and return early when graph is not initialized", () => {
      renderHook(() => useGraphStore());
      const consoleSpy = vi.spyOn(console, "warn").mockImplementation();
      const mockOperation = createMockOperation();

      act(() => {
        useGraphStore.setState({ graph: null });
      });

      act(() => {
        applyOperation(mockOperation);
      });

      expect(consoleSpy).toHaveBeenCalledWith(
        "Cannot apply operation: graph not initialized",
      );
      expect(mockOperation.apply).not.toHaveBeenCalled();

      consoleSpy.mockRestore();
    });

    it("should limit undo stack to MAX_HISTORY_SIZE", () => {
      const { result } = renderHook(() => useGraphStore());

      const createOpChain = () => {
        const inverseOp = createMockOperation();
        return createMockOperation(inverseOp);
      };

      act(() => {
        for (let i = 0; i < 105; i++) {
          const mockOperation = createOpChain();
          applyOperation(mockOperation);
        }
      });

      expect(result.current.undoStack.length).toBeLessThanOrEqual(100);
    });
  });

  describe("undo", () => {
    it("should undo the last operation", () => {
      const { result } = renderHook(() => useGraphStore());
      const mockRedoOperation = createMockOperation();
      const mockInverseOperation = createMockOperation(mockRedoOperation);
      const mockOperation = createMockOperation(mockInverseOperation);

      act(() => {
        applyOperation(mockOperation);
        undo();
      });

      expect(mockInverseOperation.apply).toHaveBeenCalled();
      expect(result.current.undoStack).toHaveLength(0);
      expect(result.current.redoStack).toHaveLength(1);
      expect(result.current.redoStack[0]).toBe(mockRedoOperation);
      expect(result.current.canUndo).toBe(false);
      expect(result.current.canRedo).toBe(true);
    });

    it("should not do anything when undo stack is empty", () => {
      const { result } = renderHook(() => useGraphStore());
      const initialGraph = result.current.graph;

      act(() => {
        undo();
      });

      expect(result.current.graph).toBe(initialGraph);
      expect(result.current.undoStack).toHaveLength(0);
    });

    it("should not do anything when graph is not initialized", () => {
      const { result } = renderHook(() => useGraphStore());

      act(() => {
        useGraphStore.setState({ graph: null });
      });

      act(() => {
        undo();
      });

      expect(result.current.undoStack).toHaveLength(0);
      expect(result.current.redoStack).toHaveLength(0);
    });

    it("should update canUndo and canRedo flags correctly", () => {
      const { result } = renderHook(() => useGraphStore());
      const mockRedoOp1 = createMockOperation();
      const mockInverseOp1 = createMockOperation(mockRedoOp1);
      const mockOperation1 = createMockOperation(mockInverseOp1);

      const mockRedoOp2 = createMockOperation();
      const mockInverseOp2 = createMockOperation(mockRedoOp2);
      const mockOperation2 = createMockOperation(mockInverseOp2);

      act(() => {
        applyOperation(mockOperation1);
        applyOperation(mockOperation2);
      });

      expect(result.current.canUndo).toBe(true);
      expect(result.current.canRedo).toBe(false);

      act(() => {
        undo();
      });

      expect(result.current.canUndo).toBe(true);
      expect(result.current.canRedo).toBe(true);

      act(() => {
        undo();
      });

      expect(result.current.canUndo).toBe(false);
      expect(result.current.canRedo).toBe(true);
    });

    it("should limit redo stack to MAX_HISTORY_SIZE", () => {
      const { result } = renderHook(() => useGraphStore());

      const createOpChain = () => {
        const undoOp = createMockOperation();
        const redoOp = createMockOperation(undoOp);
        const inverseOp = createMockOperation(redoOp);
        return createMockOperation(inverseOp);
      };

      act(() => {
        for (let i = 0; i < 105; i++) {
          const mockOperation = createOpChain();
          applyOperation(mockOperation);
        }
      });

      act(() => {
        for (let i = 0; i < 105; i++) {
          undo();
        }
      });

      expect(result.current.redoStack.length).toBeLessThanOrEqual(100);
    });
  });

  describe("redo", () => {
    it("should redo the last undone operation", () => {
      const { result } = renderHook(() => useGraphStore());
      const mockUndoOperation = createMockOperation();
      const mockRedoOperation = createMockOperation(mockUndoOperation);
      const mockInverseOperation = createMockOperation(mockRedoOperation);
      const mockOperation = createMockOperation(mockInverseOperation);

      act(() => {
        applyOperation(mockOperation);
        undo();
        redo();
      });

      expect(mockRedoOperation.apply).toHaveBeenCalled();
      expect(result.current.undoStack).toHaveLength(1);
      expect(result.current.redoStack).toHaveLength(0);
      expect(result.current.canUndo).toBe(true);
      expect(result.current.canRedo).toBe(false);
    });

    it("should not do anything when redo stack is empty", () => {
      const { result } = renderHook(() => useGraphStore());
      const initialGraph = result.current.graph;

      act(() => {
        redo();
      });

      expect(result.current.graph).toBe(initialGraph);
      expect(result.current.redoStack).toHaveLength(0);
    });

    it("should not do anything when graph is not initialized", () => {
      const { result } = renderHook(() => useGraphStore());

      act(() => {
        useGraphStore.setState({ graph: null });
      });

      act(() => {
        redo();
      });

      expect(result.current.undoStack).toHaveLength(0);
      expect(result.current.redoStack).toHaveLength(0);
    });

    it("should update canUndo and canRedo flags correctly", () => {
      const { result } = renderHook(() => useGraphStore());
      const mockUndoOp = createMockOperation();
      const mockRedoOp = createMockOperation(mockUndoOp);
      const mockInverseOp = createMockOperation(mockRedoOp);
      const mockOperation = createMockOperation(mockInverseOp);

      act(() => {
        applyOperation(mockOperation);
        undo();
      });

      expect(result.current.canUndo).toBe(false);
      expect(result.current.canRedo).toBe(true);

      act(() => {
        redo();
      });

      expect(result.current.canUndo).toBe(true);
      expect(result.current.canRedo).toBe(false);
    });

    it("should limit undo stack to MAX_HISTORY_SIZE when redoing", () => {
      const { result } = renderHook(() => useGraphStore());

      const createOpChain = () => {
        const undoOp = createMockOperation();
        const redoOp = createMockOperation(undoOp);
        const inverseOp = createMockOperation(redoOp);
        return createMockOperation(inverseOp);
      };

      act(() => {
        for (let i = 0; i < 105; i++) {
          const mockOperation = createOpChain();
          applyOperation(mockOperation);
        }
      });

      expect(result.current.undoStack.length).toBeLessThanOrEqual(100);

      act(() => {
        undo();
      });

      act(() => {
        redo();
      });

      expect(result.current.undoStack.length).toBeLessThanOrEqual(100);
    });
  });

  describe("selectPage", () => {
    it("should update the selected page client_id", () => {
      const { result } = renderHook(() => useGraphStore());

      expect(result.current.graph?.page_client_id).toBe("page-client-1");

      act(() => {
        selectPage("page-client-2");
      });

      expect(result.current.graph?.page_client_id).toBe("page-client-2");
    });

    it("should not do anything when graph is not initialized", () => {
      const { result } = renderHook(() => useGraphStore());

      act(() => {
        const state = useGraphStore.getState();
        (state as any).graph = null;
      });

      act(() => {
        selectPage("page-client-2");
      });

      expect(result.current.graph).toBeNull();
    });
  });

  describe("selectBlock", () => {
    beforeEach(() => {
      initialize(createMockProject());
    });

    afterEach(() => {
      useGraphStore.setState({
        graph: null,
        undoStack: [],
        redoStack: [],
        canUndo: false,
        canRedo: false,
      });
    });

    describe("non-additive selection (default)", () => {
      it("should select a single block", () => {
        selectBlock("block-a");

        const state = useGraphStore.getState();
        expect(state.graph?.selected_block_client_id).toBe("block-a");
        expect(state.graph?.multiselected_block_client_ids.size).toBe(1);
        expect(state.graph?.multiselected_block_client_ids.has("block-a")).toBe(
          true,
        );
      });

      it("should replace previous selection when selecting new block", () => {
        selectBlock("block-a");
        selectBlock("block-b");

        const state = useGraphStore.getState();
        expect(state.graph?.selected_block_client_id).toBe("block-b");
        expect(state.graph?.multiselected_block_client_ids.size).toBe(1);
        expect(state.graph?.multiselected_block_client_ids.has("block-b")).toBe(
          true,
        );
        expect(state.graph?.multiselected_block_client_ids.has("block-a")).toBe(
          false,
        );
      });

      it("should deselect all when passing null", () => {
        selectBlock("block-a");
        selectBlock("block-b", { additive: true });
        selectBlock(null);

        const state = useGraphStore.getState();
        expect(state.graph?.selected_block_client_id).toBeNull();
        expect(state.graph?.multiselected_block_client_ids.size).toBe(0);
      });

      it("should clear multiselection when non-additive select", () => {
        selectBlock("block-a");
        selectBlock("block-b", { additive: true });
        selectBlock("block-c", { additive: true });

        // Non-additive selection should clear multi-selection
        selectBlock("block-a");

        const state = useGraphStore.getState();
        expect(state.graph?.selected_block_client_id).toBe("block-a");
        expect(state.graph?.multiselected_block_client_ids.size).toBe(1);
      });
    });

    describe("additive selection", () => {
      it("should add block to existing selection", () => {
        selectBlock("block-a");
        selectBlock("block-b", { additive: true });

        const state = useGraphStore.getState();
        expect(state.graph?.multiselected_block_client_ids.size).toBe(2);
        expect(state.graph?.multiselected_block_client_ids.has("block-a")).toBe(
          true,
        );
        expect(state.graph?.multiselected_block_client_ids.has("block-b")).toBe(
          true,
        );
      });

      it("should toggle off block if already selected", () => {
        selectBlock("block-a");
        selectBlock("block-b", { additive: true });
        selectBlock("block-a", { additive: true }); // Toggle off block-a

        const state = useGraphStore.getState();
        expect(state.graph?.multiselected_block_client_ids.size).toBe(1);
        expect(state.graph?.multiselected_block_client_ids.has("block-a")).toBe(
          false,
        );
        expect(state.graph?.multiselected_block_client_ids.has("block-b")).toBe(
          true,
        );
      });

      it("should update selected_block_client_id to first item in set", () => {
        selectBlock("block-a");
        selectBlock("block-b", { additive: true });
        selectBlock("block-c", { additive: true });

        const state = useGraphStore.getState();
        const ids = Array.from(state.graph!.multiselected_block_client_ids);
        expect(state.graph?.selected_block_client_id).toBe(ids[0]);
      });

      it("should set selected_block_client_id to null when all deselected via toggle", () => {
        selectBlock("block-a");
        selectBlock("block-a", { additive: true }); // Toggle off the only selected block

        const state = useGraphStore.getState();
        expect(state.graph?.selected_block_client_id).toBeNull();
        expect(state.graph?.multiselected_block_client_ids.size).toBe(0);
      });

      it("should allow selecting multiple blocks additively", () => {
        selectBlock("block-a");
        selectBlock("block-b", { additive: true });
        selectBlock("block-c", { additive: true });

        const state = useGraphStore.getState();
        expect(state.graph?.multiselected_block_client_ids.size).toBe(3);
        expect(state.graph?.multiselected_block_client_ids.has("block-a")).toBe(
          true,
        );
        expect(state.graph?.multiselected_block_client_ids.has("block-b")).toBe(
          true,
        );
        expect(state.graph?.multiselected_block_client_ids.has("block-c")).toBe(
          true,
        );
      });
    });

    describe("edge cases", () => {
      it("should do nothing when graph is not initialized", () => {
        useGraphStore.setState({ graph: null });

        selectBlock("block-a");

        const state = useGraphStore.getState();
        expect(state.graph).toBeNull();
      });

      it("should handle additive: false explicitly", () => {
        selectBlock("block-a");
        selectBlock("block-b", { additive: true });
        selectBlock("block-c", { additive: false });

        const state = useGraphStore.getState();
        expect(state.graph?.multiselected_block_client_ids.size).toBe(1);
        expect(state.graph?.multiselected_block_client_ids.has("block-c")).toBe(
          true,
        );
      });
    });
  });

  describe("integration: undo/redo workflow", () => {
    it("should correctly handle multiple operations with undo/redo", () => {
      const { result } = renderHook(() => useGraphStore());

      const createOpChain = () => {
        const undoOp = createMockOperation();
        const redoOp = createMockOperation(undoOp);
        const inverseOp = createMockOperation(redoOp);
        return createMockOperation(inverseOp);
      };

      const op1 = createOpChain();
      const op2 = createOpChain();
      const op3 = createOpChain();

      act(() => {
        applyOperation(op1);
        applyOperation(op2);
        applyOperation(op3);
      });

      expect(result.current.undoStack).toHaveLength(3);
      expect(result.current.canUndo).toBe(true);

      act(() => {
        undo();
        undo();
      });

      expect(result.current.undoStack).toHaveLength(1);
      expect(result.current.redoStack).toHaveLength(2);
      expect(result.current.canUndo).toBe(true);
      expect(result.current.canRedo).toBe(true);

      act(() => {
        redo();
      });

      expect(result.current.undoStack).toHaveLength(2);
      expect(result.current.redoStack).toHaveLength(1);

      const op4 = createOpChain();
      act(() => {
        applyOperation(op4);
      });

      expect(result.current.undoStack).toHaveLength(3);
      expect(result.current.redoStack).toHaveLength(0);
      expect(result.current.canRedo).toBe(false);
    });
  });

  describe("real operation integration", () => {
    it("should correctly apply AddPage operation", () => {
      const { result } = renderHook(() => useGraphStore());

      act(() => {
        initialize(createMockProject());
      });

      const initialPageCount = result.current.graph?.page_ids.length || 0;

      const addPageOp = new AddPage({ client_id: "new-page-client-id" });

      act(() => {
        applyOperation(addPageOp);
      });

      expect(result.current.graph?.page_ids.length).toBe(initialPageCount + 1);
      expect(result.current.graph?.pages.has("new-page-client-id")).toBe(true);
      expect(result.current.graph?.page_ids).toContain("new-page-client-id");
      expect(result.current.canUndo).toBe(true);

      act(() => {
        undo();
      });

      expect(result.current.graph?.page_ids.length).toBe(initialPageCount);
      expect(
        result.current.graph?.pages.get("new-page-client-id")?.deleted,
      ).toBe(true);
      expect(result.current.graph?.page_ids).not.toContain(
        "new-page-client-id",
      );
      expect(result.current.canRedo).toBe(true);

      act(() => {
        redo();
      });

      expect(result.current.graph?.page_ids.length).toBe(initialPageCount + 1);
      expect(
        result.current.graph?.pages.get("new-page-client-id")?.deleted,
      ).toBeUndefined();
      expect(result.current.graph?.page_ids).toContain("new-page-client-id");
    });
  });
});
