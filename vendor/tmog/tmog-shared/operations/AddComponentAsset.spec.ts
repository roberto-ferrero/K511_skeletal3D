import { AddComponentAsset } from "./AddComponentAsset";

describe("AddComponentAsset", () => {
  describe("encode()", () => {
    it("encodes Drive-node payload without asset_id", () => {
      const op = new AddComponentAsset({
        component_client_id: "c1",
        node_type: "file",
        node_id: "n1",
        role: "texture",
      });

      const encoded = op.encode();

      expect(encoded.type).toBe("add_component_asset");
      expect(encoded.payload.node_type).toBe("file");
      expect(encoded.payload.node_id).toBe("n1");
      expect(encoded.payload.role).toBe("texture");
      expect(encoded.payload).not.toHaveProperty("asset_id");
    });

    it("omits linkPayload from the encoded wire payload", () => {
      const op = new AddComponentAsset({
        component_client_id: "c1",
        node_type: "file",
        node_id: "n1",
        role: "texture",
        linkPayload: { url: "https://cdn.example.com/brick.png" },
      });

      const encoded = op.encode();

      expect(encoded.payload).not.toHaveProperty("linkPayload");
    });

    it("includes metadata in the encoded payload", () => {
      const op = new AddComponentAsset({
        component_client_id: "c1",
        node_type: "file",
        node_id: "n1",
        role: "texture",
        metadata: { foo: "bar" },
      });

      const encoded = op.encode();

      expect(encoded.payload.metadata).toEqual({ foo: "bar" });
    });

    it("defaults metadata to empty object when omitted", () => {
      const op = new AddComponentAsset({
        component_client_id: "c1",
        node_type: "file",
        node_id: "n1",
        role: "texture",
      });

      const encoded = op.encode();

      expect(encoded.payload.metadata).toEqual({});
    });
  });
});
