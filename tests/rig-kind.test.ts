import { describe, it, expect } from "vitest";
import { rigKind, type AssetDefinition } from "@k511/core";

const assembly = (extra: object) =>
  ({
    kind: "assembly",
    id: "a",
    name: "a",
    nodes: [],
    clips: [],
    ...extra,
  }) as unknown as AssetDefinition;

describe("rig kinds", () => {
  it("tells rigid rigs built here from skinned skeletons imported in a GLB", () => {
    expect(rigKind(assembly({ rig: { version: 1, bones: [] } }))).toBe("rigid");
    expect(
      rigKind(assembly({ importedModel: { info: { boneCount: 11 } } })),
    ).toBe("skinned");
    expect(
      rigKind(assembly({ importedModel: { info: { boneCount: 0 } } })),
    ).toBeNull();
    expect(rigKind(assembly({}))).toBeNull();
    expect(rigKind({ kind: "mesh" } as AssetDefinition)).toBeNull();
  });
});
