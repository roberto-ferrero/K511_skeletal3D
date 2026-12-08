import { DeleteBlock } from "./DeleteBlock";
import type { Graph, Block } from "@/types/pageGraph";

describe("DeleteBlock", () => {
  const createMockGraph = (blocks: Block[]): Graph => {
    const blocksMap = new Map<string, Block>();
    const blockChildren = new Map<string, string[]>();
    const blockIds: string[] = [];

    blocks.forEach((block) => {
      blocksMap.set(block.client_id, block);
      if (!block.parent_block_client_id) {
        blockIds.push(block.client_id);
      } else {
        if (!blockChildren.has(block.parent_block_client_id)) {
          blockChildren.set(block.parent_block_client_id, []);
        }
        blockChildren.get(block.parent_block_client_id)!.push(block.client_id);
      }
    });

    return {
      blocks: blocksMap,
      block_ids: blockIds,
      block_children: blockChildren,
      selected_block_client_id: null,
      multiselected_block_client_ids: new Set(),
    } as unknown as Graph;
  };

  describe("basic deletion", () => {
    it("should mark block as deleted", () => {
      const graph = createMockGraph([
        {
          client_id: "block-1",
          name: "Test",
          type: "object3d",
          parent_block_client_id: undefined,
          metadata: {
            matrix: [1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1],
          },
        } as Block,
      ]);

      const operation = new DeleteBlock({ client_id: "block-1" });
      operation.apply(graph, graph);

      expect(graph.blocks.get("block-1")?.deleted).toBe(true);
    });

    it("should remove root block from block_ids", () => {
      const graph = createMockGraph([
        {
          client_id: "block-1",
          name: "Test",
          type: "object3d",
          parent_block_client_id: undefined,
          metadata: {
            matrix: [1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1],
          },
        } as Block,
      ]);

      expect(graph.block_ids).toContain("block-1");

      const operation = new DeleteBlock({ client_id: "block-1" });
      operation.apply(graph, graph);

      expect(graph.block_ids).not.toContain("block-1");
    });

    it("should remove child block from parent children", () => {
      const graph = createMockGraph([
        {
          client_id: "parent",
          name: "Parent",
          type: "object3d",
          parent_block_client_id: undefined,
          metadata: {
            matrix: [1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1],
          },
        } as Block,
        {
          client_id: "child",
          name: "Child",
          type: "object3d",
          parent_block_client_id: "parent",
          metadata: {
            matrix: [1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1],
          },
        } as Block,
      ]);

      expect(graph.block_children.get("parent")).toContain("child");

      const operation = new DeleteBlock({ client_id: "child" });
      operation.apply(graph, graph);

      expect(graph.block_children.get("parent")).not.toContain("child");
    });
  });

  describe("cascade deletion", () => {
    it("should cascade delete children when parent is deleted", () => {
      const graph = createMockGraph([
        {
          client_id: "parent",
          name: "Parent",
          type: "object3d",
          parent_block_client_id: undefined,
          metadata: {
            matrix: [1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1],
          },
        } as Block,
        {
          client_id: "child-1",
          name: "Child 1",
          type: "object3d",
          parent_block_client_id: "parent",
          metadata: {
            matrix: [1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1],
          },
        } as Block,
        {
          client_id: "child-2",
          name: "Child 2",
          type: "object3d",
          parent_block_client_id: "parent",
          metadata: {
            matrix: [1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1],
          },
        } as Block,
      ]);

      const operation = new DeleteBlock({ client_id: "parent" });
      operation.apply(graph, graph);

      expect(graph.blocks.get("parent")?.deleted).toBe(true);
      expect(graph.blocks.get("child-1")?.deleted).toBe(true);
      expect(graph.blocks.get("child-2")?.deleted).toBe(true);
    });

    it("should clear block_children for deleted parent", () => {
      const graph = createMockGraph([
        {
          client_id: "parent",
          name: "Parent",
          type: "object3d",
          parent_block_client_id: undefined,
          metadata: {
            matrix: [1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1],
          },
        } as Block,
        {
          client_id: "child",
          name: "Child",
          type: "object3d",
          parent_block_client_id: "parent",
          metadata: {
            matrix: [1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1],
          },
        } as Block,
      ]);

      expect(graph.block_children.has("parent")).toBe(true);

      const operation = new DeleteBlock({ client_id: "parent" });
      operation.apply(graph, graph);

      expect(graph.block_children.has("parent")).toBe(false);
    });
  });

  describe("selection cleanup", () => {
    it("should remove deleted block from multiselected_block_client_ids", () => {
      const graph = createMockGraph([
        {
          client_id: "block-1",
          name: "Test",
          type: "object3d",
          parent_block_client_id: undefined,
          metadata: {
            matrix: [1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1],
          },
        } as Block,
      ]);
      graph.multiselected_block_client_ids.add("block-1");
      graph.selected_block_client_id = "block-1";

      const operation = new DeleteBlock({ client_id: "block-1" });
      operation.apply(graph, graph);

      expect(graph.multiselected_block_client_ids.has("block-1")).toBe(false);
      expect(graph.selected_block_client_id).toBe(null);
    });

    it("should remove cascade-deleted children from selection", () => {
      const graph = createMockGraph([
        {
          client_id: "parent",
          name: "Parent",
          type: "object3d",
          parent_block_client_id: undefined,
          metadata: {
            matrix: [1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1],
          },
        } as Block,
        {
          client_id: "child-1",
          name: "Child 1",
          type: "object3d",
          parent_block_client_id: "parent",
          metadata: {
            matrix: [1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1],
          },
        } as Block,
      ]);
      graph.multiselected_block_client_ids.add("parent");
      graph.multiselected_block_client_ids.add("child-1");
      graph.selected_block_client_id = "child-1";

      const operation = new DeleteBlock({ client_id: "parent" });
      operation.apply(graph, graph);

      expect(graph.multiselected_block_client_ids.has("parent")).toBe(false);
      expect(graph.multiselected_block_client_ids.has("child-1")).toBe(false);
      expect(graph.selected_block_client_id).toBe(null);
    });

    it("should preserve selection of non-deleted blocks", () => {
      const graph = createMockGraph([
        {
          client_id: "block-1",
          name: "Block 1",
          type: "object3d",
          parent_block_client_id: undefined,
          metadata: {
            matrix: [1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1],
          },
        } as Block,
        {
          client_id: "block-2",
          name: "Block 2",
          type: "object3d",
          parent_block_client_id: undefined,
          metadata: {
            matrix: [1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1],
          },
        } as Block,
      ]);
      graph.multiselected_block_client_ids.add("block-1");
      graph.multiselected_block_client_ids.add("block-2");
      graph.selected_block_client_id = "block-2";

      const operation = new DeleteBlock({ client_id: "block-1" });
      operation.apply(graph, graph);

      expect(graph.multiselected_block_client_ids.has("block-1")).toBe(false);
      expect(graph.multiselected_block_client_ids.has("block-2")).toBe(true);
      expect(graph.selected_block_client_id).toBe("block-2");
    });
  });

  describe("inverse operation", () => {
    it("should return RestoreBlock as inverse", () => {
      const graph = createMockGraph([
        {
          client_id: "block-1",
          name: "Test",
          type: "object3d",
          parent_block_client_id: undefined,
          metadata: {
            matrix: [1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1],
          },
        } as Block,
      ]);

      const operation = new DeleteBlock({ client_id: "block-1" });
      const inverse = operation.apply(graph, graph);

      expect(inverse).toBeDefined();
      expect(inverse?.payload.client_id).toBe("block-1");
    });
  });
});
