import {
  filterRootSelectedIds,
  hasSelectedAncestor,
  getDescendantsNotInSelection,
} from "./filterSceneObjects";
import type { Block, ClientId } from "@/types/pageGraph";
import { Matrix4 } from "three";

describe("filterSceneObjects", () => {
  describe("filterRootSelectedIds", () => {
    const createBlock = (clientId: ClientId, parentId?: ClientId): Block => ({
      type: "object3d",
      name: `Block ${clientId}`,
      client_id: clientId,
      metadata: {
        matrix: new Matrix4().identity().toArray(),
      },
      parent_block_client_id: parentId,
    });

    it("should keep only the parent when parent and child are both selected", () => {
      const blocks = new Map<ClientId, Block>([
        ["parent", createBlock("parent")],
        ["child", createBlock("child", "parent")],
      ]);
      const selectedIds = new Set<ClientId>(["parent", "child"]);

      const result = filterRootSelectedIds(selectedIds, blocks);

      expect(result.size).toBe(1);
      expect(result.has("parent")).toBe(true);
      expect(result.has("child")).toBe(false);
    });

    it("should keep both blocks when they have no parent-child relationship", () => {
      const blocks = new Map<ClientId, Block>([
        ["block1", createBlock("block1")],
        ["block2", createBlock("block2")],
      ]);
      const selectedIds = new Set<ClientId>(["block1", "block2"]);

      const result = filterRootSelectedIds(selectedIds, blocks);

      expect(result.size).toBe(2);
      expect(result.has("block1")).toBe(true);
      expect(result.has("block2")).toBe(true);
    });

    it("should keep only the grandparent when 3-level chain is selected", () => {
      const blocks = new Map<ClientId, Block>([
        ["grandparent", createBlock("grandparent")],
        ["parent", createBlock("parent", "grandparent")],
        ["child", createBlock("child", "parent")],
      ]);
      const selectedIds = new Set<ClientId>(["grandparent", "parent", "child"]);

      const result = filterRootSelectedIds(selectedIds, blocks);

      expect(result.size).toBe(1);
      expect(result.has("grandparent")).toBe(true);
    });

    it("should keep both parents when they each have selected children", () => {
      const blocks = new Map<ClientId, Block>([
        ["parent1", createBlock("parent1")],
        ["child1", createBlock("child1", "parent1")],
        ["parent2", createBlock("parent2")],
        ["child2", createBlock("child2", "parent2")],
      ]);
      const selectedIds = new Set<ClientId>([
        "parent1",
        "child1",
        "parent2",
        "child2",
      ]);

      const result = filterRootSelectedIds(selectedIds, blocks);

      expect(result.size).toBe(2);
      expect(result.has("parent1")).toBe(true);
      expect(result.has("parent2")).toBe(true);
      expect(result.has("child1")).toBe(false);
      expect(result.has("child2")).toBe(false);
    });

    it("should return empty set when input is empty", () => {
      const blocks = new Map<ClientId, Block>();
      const selectedIds = new Set<ClientId>();

      const result = filterRootSelectedIds(selectedIds, blocks);

      expect(result.size).toBe(0);
    });

    it("should return the single element when only one is selected", () => {
      const blocks = new Map<ClientId, Block>([
        ["block", createBlock("block")],
      ]);
      const selectedIds = new Set<ClientId>(["block"]);

      const result = filterRootSelectedIds(selectedIds, blocks);

      expect(result.size).toBe(1);
      expect(result.has("block")).toBe(true);
    });

    it("should keep child if parent is not selected", () => {
      const blocks = new Map<ClientId, Block>([
        ["parent", createBlock("parent")],
        ["child", createBlock("child", "parent")],
      ]);
      const selectedIds = new Set<ClientId>(["child"]);

      const result = filterRootSelectedIds(selectedIds, blocks);

      expect(result.size).toBe(1);
      expect(result.has("child")).toBe(true);
    });
  });

  describe("hasSelectedAncestor", () => {
    const createBlock = (clientId: ClientId, parentId?: ClientId): Block => ({
      type: "object3d",
      name: `Block ${clientId}`,
      client_id: clientId,
      metadata: {
        matrix: new Matrix4().identity().toArray(),
      },
      parent_block_client_id: parentId,
    });

    it("should return true when parent is selected", () => {
      const blocks = new Map<ClientId, Block>([
        ["parent", createBlock("parent")],
        ["child", createBlock("child", "parent")],
      ]);
      const selectedIds = new Set<ClientId>(["parent"]);

      const result = hasSelectedAncestor("child", selectedIds, blocks);

      expect(result).toBe(true);
    });

    it("should return true when grandparent is selected", () => {
      const blocks = new Map<ClientId, Block>([
        ["grandparent", createBlock("grandparent")],
        ["parent", createBlock("parent", "grandparent")],
        ["child", createBlock("child", "parent")],
      ]);
      const selectedIds = new Set<ClientId>(["grandparent"]);

      const result = hasSelectedAncestor("child", selectedIds, blocks);

      expect(result).toBe(true);
    });

    it("should return false when no ancestor is selected", () => {
      const blocks = new Map<ClientId, Block>([
        ["parent", createBlock("parent")],
        ["child", createBlock("child", "parent")],
      ]);
      const selectedIds = new Set<ClientId>(["child"]);

      const result = hasSelectedAncestor("child", selectedIds, blocks);

      expect(result).toBe(false);
    });

    it("should return false for root block", () => {
      const blocks = new Map<ClientId, Block>([["root", createBlock("root")]]);
      const selectedIds = new Set<ClientId>(["root"]);

      const result = hasSelectedAncestor("root", selectedIds, blocks);

      expect(result).toBe(false);
    });
  });

  describe("getDescendantsNotInSelection", () => {
    it("should return all children not in selection", () => {
      const blockChildren = new Map<ClientId, ClientId[]>([
        ["parent", ["child1", "child2"]],
      ]);
      const selectedIds = new Set<ClientId>(["parent"]);

      const result = getDescendantsNotInSelection(
        "parent",
        blockChildren,
        selectedIds,
      );

      expect(result).toEqual(["child1", "child2"]);
    });

    it("should return nested descendants", () => {
      const blockChildren = new Map<ClientId, ClientId[]>([
        ["grandparent", ["parent"]],
        ["parent", ["child"]],
      ]);
      const selectedIds = new Set<ClientId>(["grandparent"]);

      const result = getDescendantsNotInSelection(
        "grandparent",
        blockChildren,
        selectedIds,
      );

      expect(result).toEqual(["parent", "child"]);
    });

    it("should exclude descendants that are in selection", () => {
      const blockChildren = new Map<ClientId, ClientId[]>([
        ["parent", ["child1", "child2"]],
        ["child1", ["grandchild"]],
      ]);
      const selectedIds = new Set<ClientId>(["parent", "child1"]);

      const result = getDescendantsNotInSelection(
        "parent",
        blockChildren,
        selectedIds,
      );

      expect(result).toEqual(["child2"]);
    });

    it("should return empty array when no children", () => {
      const blockChildren = new Map<ClientId, ClientId[]>();
      const selectedIds = new Set<ClientId>(["block"]);

      const result = getDescendantsNotInSelection(
        "block",
        blockChildren,
        selectedIds,
      );

      expect(result).toEqual([]);
    });
  });
});
