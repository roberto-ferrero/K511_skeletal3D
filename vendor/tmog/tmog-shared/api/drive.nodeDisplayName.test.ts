import { describe, expect, it } from "vitest";

import { driveNodeDisplayName } from "./drive";

describe("driveNodeDisplayName", () => {
  it("prefers node name", () => {
    expect(
      driveNodeDisplayName({
        id: "1",
        type: "project",
        name: "Alpha",
        folder_id: null,
      }),
    ).toBe("Alpha");
  });

  it("falls back to resource title", () => {
    expect(
      driveNodeDisplayName({
        id: "1",
        type: "composition",
        name: "",
        folder_id: null,
        resource: { title: "Blog post" },
      }),
    ).toBe("Blog post");
  });

  it("falls back to file filename on the resource", () => {
    expect(
      driveNodeDisplayName({
        id: "1",
        type: "file",
        name: "",
        folder_id: null,
        resource: { filename: "hero.png" },
      }),
    ).toBe("hero.png");
  });
});
