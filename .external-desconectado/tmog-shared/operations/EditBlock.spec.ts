import EditBlock from "./EditBlock";
import type { Graph, Block } from "@/types/pageGraph";

describe("EditBlock", () => {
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
      selected_block_client_ids: new Set(),
    } as unknown as Graph;
  };

  describe("basic editing", () => {
    it("should update block name", () => {
      const graph = createMockGraph([
        {
          client_id: "block-1",
          name: "Original",
          type: "object3d",
          metadata: {
            matrix: [1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1],
          },
        } as Block,
      ]);

      const operation = new EditBlock({
        client_id: "block-1",
        name: "Updated",
      });

      operation.apply(graph, graph);

      expect(graph.blocks.get("block-1")?.name).toBe("Updated");
    });

    it("should return inverse operation with original values", () => {
      const graph = createMockGraph([
        {
          client_id: "block-1",
          name: "Original",
          type: "object3d",
          metadata: {
            matrix: [1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1],
          },
        } as Block,
      ]);

      const operation = new EditBlock({
        client_id: "block-1",
        name: "Updated",
      });

      const inverse = operation.apply(graph, graph);

      expect(inverse).toBeInstanceOf(EditBlock);
      expect(inverse?.payload.name).toBe("Original");
    });
  });

  describe("metadata inverse", () => {
    it("undo removes metadata keys the edit added", () => {
      const graph = createMockGraph([
        {
          client_id: "text-1",
          name: "Text",
          type: "text",
          metadata: { matrix: [], text: "Hola" },
        } as Block,
      ]);

      const inverse = new EditBlock({
        client_id: "text-1",
        metadata: {
          matrix: [],
          text: "Hola",
          bind: { kind: "factsheet_field", key: "titulo" },
        },
      }).apply(graph, graph);
      inverse?.apply(graph, graph);

      const block = graph.blocks.get("text-1");
      expect(block?.type === "text" && block.metadata.bind).toBeUndefined();
      expect(block?.type === "text" && block.metadata.text).toBe("Hola");
      // Serialized for the server, the inverse carries no `bind` key at all.
      expect(JSON.parse(JSON.stringify(inverse?.payload.metadata))).toEqual({
        matrix: [],
        text: "Hola",
      });
    });
  });

  describe("reparenting", () => {
    it("should move block from root to child of another block", () => {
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
          parent_block_client_id: undefined,
          metadata: {
            matrix: [1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1],
          },
        } as Block,
      ]);

      expect(graph.block_ids).toContain("child");
      expect(graph.block_children.get("parent")).toBeUndefined();

      const operation = new EditBlock({
        client_id: "child",
        parent_block_client_id: "parent",
      });

      operation.apply(graph, graph);

      expect(graph.blocks.get("child")?.parent_block_client_id).toBe("parent");
      expect(graph.block_ids).not.toContain("child");
      expect(graph.block_children.get("parent")).toContain("child");
    });

    it("should unparent block (move from child to root)", () => {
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

      const operation = new EditBlock({
        client_id: "child",
        parent_block_client_id: undefined,
      });

      operation.apply(graph, graph);

      expect(graph.blocks.get("child")?.parent_block_client_id).toBeUndefined();
      expect(graph.block_ids).toContain("child");
      expect(graph.block_children.get("parent")).not.toContain("child");
    });

    it("should move block from one parent to another", () => {
      const graph = createMockGraph([
        {
          client_id: "parent-1",
          name: "Parent 1",
          type: "object3d",
          parent_block_client_id: undefined,
          metadata: {
            matrix: [1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1],
          },
        } as Block,
        {
          client_id: "parent-2",
          name: "Parent 2",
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
          parent_block_client_id: "parent-1",
          metadata: {
            matrix: [1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1],
          },
        } as Block,
      ]);

      const operation = new EditBlock({
        client_id: "child",
        parent_block_client_id: "parent-2",
      });

      operation.apply(graph, graph);

      expect(graph.blocks.get("child")?.parent_block_client_id).toBe(
        "parent-2",
      );
      expect(graph.block_children.get("parent-1")).not.toContain("child");
      expect(graph.block_children.get("parent-2")).toContain("child");
    });

    it("should return inverse with original parent for undo support", () => {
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

      const operation = new EditBlock({
        client_id: "child",
        parent_block_client_id: undefined,
      });

      const inverse = operation.apply(graph, graph);

      expect(inverse?.payload.parent_block_client_id).toBe("parent");
    });
  });

  describe("encode", () => {
    it("should encode operation correctly", () => {
      const operation = new EditBlock({
        client_id: "block-1",
        name: "Test",
      });

      const encoded = operation.encode();

      expect(encoded.type).toBe("edit_block");
      expect(encoded.payload.client_id).toBe("block-1");
      expect(encoded.payload.name).toBe("Test");
    });
  });
});
