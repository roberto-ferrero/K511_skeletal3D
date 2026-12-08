import { describe, expect, it } from "vitest";

import {
  filterWikiNodes,
  getTextCodeContext,
  searchTextCodes,
} from "./textCodes";
import type { DriveNode } from "@shared/api/drive";

function node(id: string, name: string): DriveNode {
  return { id, type: "composition", name, folder_id: null };
}

describe("getTextCodeContext", () => {
  it("reads an open wiki token with spaces", () => {
    expect(getTextCodeContext("mira [[Pac Man", 14)).toEqual({
      trigger: "[[",
      query: "Pac Man",
      tokenStart: 5,
    });
  });

  it("reads a task number and ignores a channel that looks like one", () => {
    expect(getTextCodeContext("ver !12", 7)?.trigger).toBe("!");
    expect(getTextCodeContext("ver #12", 7)?.trigger).toBe("#");
  });

  it("reads a task title fragment after ! in composer mode", () => {
    expect(
      getTextCodeContext("ver !Sprint", 11, { taskTriggerMode: "composer" }),
    ).toEqual({
      trigger: "!",
      query: "Sprint",
      tokenStart: 4,
    });
  });

  it("does not open a task picker for !word in chat mode", () => {
    expect(
      getTextCodeContext("Hecho !ok", 10, { taskTriggerMode: "chat" }),
    ).toBeNull();
  });

  it("stops at a closed wiki token", () => {
    expect(getTextCodeContext("[[Pac]] ", 8)).toBeNull();
  });
});

describe("searchTextCodes", () => {
  it("returns no task hits for non-numeric ! queries in chat mode", async () => {
    const items = await searchTextCodes("!", "ok", {
      mode: "chat",
      boardId: "board-1",
    });
    expect(items).toEqual([]);
  });
});

describe("filterWikiNodes", () => {
  it("hides duplicate titles in chat and keeps them in composer", () => {
    const nodes = [
      node("a", "Pac-Man"),
      node("b", "Pac-Man"),
      node("c", "Other"),
    ];
    expect(filterWikiNodes(nodes, "chat").map((item) => item.id)).toEqual([
      "c",
    ]);
    expect(filterWikiNodes(nodes, "composer")).toHaveLength(3);
  });
});
