import { decodeOperation } from "./decodeOperation";
import AddPage from "./AddPage";
import DeletePage from "./DeletePage";
import UpdatePage from "./UpdatePage";
import RestorePage from "./RestorePage";
import AddBlock from "./AddBlock";
import { DeleteBlock } from "./DeleteBlock";
import RestoreBlock from "./RestoreBlock";
import EditBlock from "./EditBlock";
import AddComponent from "./AddComponent";
import { DeleteComponent } from "./DeleteComponent";
import RestoreComponent from "./RestoreComponent";
import EditComponent from "./EditComponent";
import { AddComponentAsset } from "./AddComponentAsset";
import { RemoveComponentAsset } from "./RemoveComponentAsset";

describe("decodeOperation", () => {
  describe("page operations", () => {
    it("should decode add_page operation", () => {
      const encoded = {
        type: "add_page" as const,
        payload: { client_id: "page-1", name: "Test Page" },
      };

      const operation = decodeOperation(encoded);

      expect(operation).toBeInstanceOf(AddPage);
      expect(operation.payload).toEqual(encoded.payload);
    });

    it("should decode delete_page operation", () => {
      const encoded = {
        type: "delete_page" as const,
        payload: { client_id: "page-1" },
      };

      const operation = decodeOperation(encoded);

      expect(operation).toBeInstanceOf(DeletePage);
      expect(operation.payload).toEqual(encoded.payload);
    });

    it("should decode update_page operation", () => {
      const encoded = {
        type: "update_page" as const,
        payload: {
          client_id: "page-1",
          name: "Updated Page",
        },
      };

      const operation = decodeOperation(encoded);

      expect(operation).toBeInstanceOf(UpdatePage);
      expect(operation.payload).toEqual(encoded.payload);
    });

    it("should decode restore_page operation", () => {
      const encoded = {
        type: "restore_page" as const,
        payload: { client_id: "page-1" },
      };

      const operation = decodeOperation(encoded);

      expect(operation).toBeInstanceOf(RestorePage);
      expect(operation.payload).toEqual(encoded.payload);
    });
  });

  describe("block operations", () => {
    it("should decode add_block operation", () => {
      const encoded = {
        type: "add_block" as const,
        payload: {
          page_id: "page-1",
          type: "object3d" as const,
          name: "Test Block",
          client_id: "block-1",
          metadata: {
            matrix: [1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1] as [
              number,
              number,
              number,
              number,
              number,
              number,
              number,
              number,
              number,
              number,
              number,
              number,
              number,
              number,
              number,
              number,
            ],
          },
        },
      };

      const operation = decodeOperation(encoded);

      expect(operation).toBeInstanceOf(AddBlock);
      expect(operation.payload).toEqual(encoded.payload);
    });

    it("should decode delete_block operation", () => {
      const encoded = {
        type: "delete_block" as const,
        payload: { client_id: "block-1" },
      };

      const operation = decodeOperation(encoded);

      expect(operation).toBeInstanceOf(DeleteBlock);
      expect(operation.payload).toEqual(encoded.payload);
    });

    it("should decode restore_block operation", () => {
      const encoded = {
        type: "restore_block" as const,
        payload: { client_id: "block-1", page_id: "page-1" },
      };

      const operation = decodeOperation(encoded);

      expect(operation).toBeInstanceOf(RestoreBlock);
      expect(operation.payload).toEqual(encoded.payload);
    });

    it("should decode edit_block operation", () => {
      const encoded = {
        type: "edit_block" as const,
        payload: {
          client_id: "block-1",
          name: "Updated Block",
        },
      };

      const operation = decodeOperation(encoded);

      expect(operation).toBeInstanceOf(EditBlock);
      expect(operation.payload).toEqual(encoded.payload);
    });
  });

  describe("component operations", () => {
    it("should decode add_component operation", () => {
      const encoded = {
        type: "add_component" as const,
        payload: {
          type: "mesh" as const,
          client_id: "component-1",
          block_id: "block-1",
          metadata: { type: "plane" as const, width: 1, height: 1 },
        },
      };

      const operation = decodeOperation(encoded);

      expect(operation).toBeInstanceOf(AddComponent);
      expect(operation.payload).toEqual(encoded.payload);
    });

    it("should decode delete_component operation", () => {
      const encoded = {
        type: "delete_component" as const,
        payload: {
          type: "mesh" as const,
          client_id: "component-1",
          block_id: "block-1",
          metadata: { type: "plane" as const, width: 1, height: 1 },
        },
      };

      const operation = decodeOperation(encoded);

      expect(operation).toBeInstanceOf(DeleteComponent);
      expect(operation.payload).toEqual(encoded.payload);
    });

    it("should decode restore_component operation", () => {
      const encoded = {
        type: "restore_component" as const,
        payload: {
          type: "mesh" as const,
          client_id: "component-1",
          block_id: "block-1",
          metadata: { type: "plane" as const, width: 1, height: 1 },
        },
      };

      const operation = decodeOperation(encoded);

      expect(operation).toBeInstanceOf(RestoreComponent);
      expect(operation.payload).toEqual(encoded.payload);
    });

    it("should decode edit_component operation", () => {
      const encoded = {
        type: "edit_component" as const,
        payload: {
          client_id: "component-1",
          data: { position: { x: 1, y: 2, z: 3 } },
        },
      };

      const operation = decodeOperation(encoded);

      expect(operation).toBeInstanceOf(EditComponent);
      expect(operation.payload).toEqual(encoded.payload);
    });
  });

  describe("component asset operations", () => {
    it("should decode add_component_asset operation with node-based payload", () => {
      const encoded = {
        type: "add_component_asset" as const,
        payload: {
          component_client_id: "component-1",
          node_type: "file" as const,
          node_id: "node-1",
          role: "texture" as const,
          metadata: {},
        },
      };

      const operation = decodeOperation(encoded);

      expect(operation).toBeInstanceOf(AddComponentAsset);
      expect(operation.payload).toEqual(encoded.payload);
    });

    it("should decode remove_component_asset operation", () => {
      const encoded = {
        type: "remove_component_asset" as const,
        payload: {
          component_client_id: "component-1",
          role: "texture" as const,
        },
      };

      const operation = decodeOperation(encoded);

      expect(operation).toBeInstanceOf(RemoveComponentAsset);
      expect(operation.payload).toEqual(encoded.payload);
    });

    it("should decode collaborator broadcast component_asset_added as AddComponentAsset", () => {
      // Shape emitted by publish_component_asset_added (#651 backend)
      const encoded = {
        type: "add_component_asset" as const,
        payload: {
          component_client_id: "component-2",
          node_type: "game_engine_script" as const,
          node_id: "node-42",
          role: "script" as const,
          metadata: {},
        },
      };

      const operation = decodeOperation(encoded);

      expect(operation).toBeInstanceOf(AddComponentAsset);
      expect(operation.payload.component_client_id).toBe("component-2");
      expect(operation.payload.node_type).toBe("game_engine_script");
      expect(operation.payload.node_id).toBe("node-42");
      expect(operation.payload.role).toBe("script");
    });
  });
});
