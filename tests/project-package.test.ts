import { describe, expect, it } from "vitest";
import {
  createProject,
  decodeBase64,
  encodeBase64,
  packProject,
  unpackProject,
  type ProjectDocument,
} from "@k511/core";
import { fixture } from "./fixtures";

describe("project file", () => {
  it("encodes bytes of any length and rejects malformed base64", () => {
    for (const length of [0, 1, 2, 3, 4, 255, 10000]) {
      const bytes = Uint8Array.from({ length }, (_, i) => (i * 37 + 11) % 256);
      const text = encodeBase64(bytes);
      expect(text).toBe(Buffer.from(bytes).toString("base64"));
      expect([...decodeBase64(text)]).toEqual([...bytes]);
    }
    expect(() => decodeBase64("abc")).toThrow("project.invalidBytes");
    expect(() => decodeBase64("a*c=")).toThrow("project.invalidBytes");
  });

  it("round-trips the document with its model bytes and validates before loading", () => {
    const bytes = Uint8Array.from([1, 2, 3, 4, 5]);
    const document: ProjectDocument = {
      ...fixture(),
      resources: [
        {
          id: "model",
          name: "model.glb",
          mimeType: "model/gltf-binary",
          byteLength: bytes.byteLength,
        },
      ],
    };
    const record = document.resources[0]!;
    const text = packProject(document, [{ record, bytes }]);
    const loaded = unpackProject(text);
    expect(loaded.document).toEqual(unpackProject(text).document);
    expect(loaded.document.assets).toEqual(document.assets);
    expect([...loaded.resources[0]!.bytes]).toEqual([...bytes]);
    expect(() => packProject(document, [])).toThrow("project.missingResource");
    expect(() => unpackProject("not json")).toThrow("project.invalidFile");
    expect(() => unpackProject(JSON.stringify(createProject()))).toThrow(
      "project.invalidFile",
    );
    const file = JSON.parse(text);
    expect(() =>
      unpackProject(JSON.stringify({ ...file, version: 2 })),
    ).toThrow("project.unsupportedVersion");
    expect(() =>
      unpackProject(JSON.stringify({ ...file, resources: [] })),
    ).toThrow("project.missingResource");
    expect(() =>
      unpackProject(
        JSON.stringify({
          ...file,
          resources: [{ id: "model", base64: "AQID" }],
        }),
      ),
    ).toThrow("project.invalidBytes");
  });
});
