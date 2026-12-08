import { describe, expect, it } from "vitest";

import { DEFAULT_SHELL_RECENT_MENU } from "./shellRecentMenu";
import {
  mergeShellRecentVisit,
  shellRecentHref,
  shellRecentRefFromPath,
  shellRecentVisitKey,
  visibleShellRecentVisits,
  type ShellRecentVisit,
} from "./shellRecentVisits";

const TS = "2026-10-08T10:00:00.000Z";

describe("shellRecentRefFromPath", () => {
  it("parses project editor paths", () => {
    expect(shellRecentRefFromPath("/projects/p1/editor")).toEqual({
      kind: "project",
      id: "p1",
    });
  });

  it("parses composer and wiki compositions", () => {
    expect(shellRecentRefFromPath("/composer/doc-1")).toEqual({
      kind: "composition",
      id: "doc-1",
      target: "composer",
    });
    expect(shellRecentRefFromPath("/wiki/wiki-doc")).toEqual({
      kind: "composition",
      id: "wiki-doc",
      target: "wiki",
    });
  });

  it("parses PGT editor paths", () => {
    expect(shellRecentRefFromPath("/composer/prefabs/pf-1")).toEqual({
      kind: "pgt",
      pgt_kind: "prefab",
      id: "pf-1",
    });
  });

  it("ignores list and public routes", () => {
    expect(shellRecentRefFromPath("/composer/graph")).toBeNull();
    expect(shellRecentRefFromPath("/composer/public/c/a/b")).toBeNull();
    expect(shellRecentRefFromPath("/projects/p1/play")).toBeNull();
  });
});

describe("mergeShellRecentVisit", () => {
  it("prepends and dedupes by key", () => {
    const a: ShellRecentVisit = {
      kind: "project",
      id: "p1",
      visited_at: TS,
    };
    const b: ShellRecentVisit = {
      kind: "composition",
      id: "c1",
      target: "composer",
      visited_at: TS,
    };
    const merged = mergeShellRecentVisit(
      [a, b],
      { kind: "project", id: "p1" },
      TS,
    );
    expect(merged).toHaveLength(2);
    expect(merged[0]?.id).toBe("p1");
    expect(merged[1]?.id).toBe("c1");
  });
});

describe("visibleShellRecentVisits", () => {
  const visits: ShellRecentVisit[] = [
    { kind: "project", id: "p1", visited_at: TS },
    {
      kind: "composition",
      id: "c1",
      target: "composer",
      visited_at: TS,
    },
    {
      kind: "pgt",
      pgt_kind: "group",
      id: "g1",
      visited_at: TS,
    },
  ];

  it("filters by enabled types and limit", () => {
    const visible = visibleShellRecentVisits(visits, {
      ...DEFAULT_SHELL_RECENT_MENU,
      limit: 2,
      types: { project: true, composition: false, pgt: true },
    });
    expect(visible.map((v) => v.id)).toEqual(["p1", "g1"]);
  });

  it("returns empty when limit is zero", () => {
    expect(
      visibleShellRecentVisits(visits, {
        ...DEFAULT_SHELL_RECENT_MENU,
        limit: 0,
      }),
    ).toEqual([]);
  });
});

describe("shellRecentHref", () => {
  it("builds wiki and composer links", () => {
    expect(
      shellRecentHref({
        kind: "composition",
        id: "w1",
        target: "wiki",
        visited_at: TS,
      }),
    ).toBe("/wiki/w1");
    expect(shellRecentVisitKey({ kind: "project", id: "p1" })).toBe(
      "project:p1",
    );
    expect(
      shellRecentHref({
        kind: "pgt",
        pgt_kind: "template",
        id: "t1",
        visited_at: TS,
      }),
    ).toBe("/composer/templates/t1");
  });
});
