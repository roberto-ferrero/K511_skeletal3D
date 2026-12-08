import { describe, expect, it } from "vitest";
import { nodeHref, taskHref, WIKI_ORG_DRIVE_SPACE } from "./nodeHref";

describe("nodeHref", () => {
  it("maps composition to /composer/:id", () => {
    expect(nodeHref({ type: "composition", id: "abc" })).toBe("/composer/abc");
  });

  it("uses resource.id for composition when present", () => {
    expect(
      nodeHref({ type: "composition", id: "abc", resource: { id: "res-1" } }),
    ).toBe("/composer/res-1");
  });

  it("routes wiki compositions to /wiki", () => {
    expect(
      nodeHref({
        type: "composition",
        id: "comp-1",
        driveSpace: WIKI_ORG_DRIVE_SPACE,
      }),
    ).toBe("/wiki/comp-1");
  });

  it("routes other compositions to /composer", () => {
    expect(nodeHref({ type: "composition", id: "comp-1" })).toBe(
      "/composer/comp-1",
    );
  });

  it("routes wiki folders to /wiki with folder query", () => {
    expect(
      nodeHref({
        type: "folder",
        id: "folder-1",
        driveSpace: WIKI_ORG_DRIVE_SPACE,
      }),
    ).toBe("/wiki?folder=folder-1");
  });

  it("maps board to /erp/boards/:id", () => {
    expect(nodeHref({ type: "board", id: "b1" })).toBe("/erp/boards/b1");
  });

  it("uses resource.id for board when present", () => {
    expect(
      nodeHref({ type: "board", id: "b1", resource: { id: "res-b" } }),
    ).toBe("/erp/boards/res-b");
  });

  it("maps project to /projects/:id/editor", () => {
    expect(nodeHref({ type: "project", id: "p1" })).toBe("/projects/p1/editor");
  });

  it("maps prefab to /prefabs/:id using node id (not resource)", () => {
    expect(
      nodeHref({ type: "prefab", id: "pf1", resource: { id: "ignored" } }),
    ).toBe("/prefabs/pf1");
  });

  it("maps chat to /chat/:id", () => {
    expect(nodeHref({ type: "chat", id: "ch1" })).toBe("/chat/ch1");
  });

  it("maps composer PGT nodes to their scoped editors", () => {
    expect(nodeHref({ type: "composer_ui_element", id: "el-1" })).toBe(
      "/composer/prefabs/el-1",
    );
    expect(nodeHref({ type: "composer_content_group", id: "gr-1" })).toBe(
      "/composer/groups/gr-1",
    );
    expect(nodeHref({ type: "composer_template", id: "tp-1" })).toBe(
      "/composer/templates/tp-1",
    );
  });

  it("maps factsheet to /factsheets/:id using node id", () => {
    expect(
      nodeHref({ type: "factsheet", id: "fs1", resource: { id: "ignored" } }),
    ).toBe("/factsheets/fs1");
  });

  it("returns # for file (non-navigable)", () => {
    expect(nodeHref({ type: "file", id: "f1" })).toBe("#");
  });

  it("returns # for rules_engine_script (non-navigable)", () => {
    expect(nodeHref({ type: "rules_engine_script", id: "r1" })).toBe("#");
  });

  it("returns # for game_engine_script (non-navigable)", () => {
    expect(nodeHref({ type: "game_engine_script", id: "g1" })).toBe("#");
  });

  it("returns # for script (non-navigable)", () => {
    expect(nodeHref({ type: "script", id: "s1" })).toBe("#");
  });

  it("returns # for unknown node type", () => {
    expect(nodeHref({ type: "unknown_future_type", id: "u1" })).toBe("#");
  });
});

describe("taskHref", () => {
  it("returns board URL with task query param", () => {
    expect(taskHref("board-1", "task-1")).toBe(
      "/erp/boards/board-1?task=task-1",
    );
  });
});
