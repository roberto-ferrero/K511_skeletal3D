import { describe, expect, it } from "vitest";

import { filterSearchableItems, shouldShowEmptyAction } from "./filterItems";
import { virtualWindow } from "./virtualWindow";

const items = [
  { value: "a", label: "Guías / API", searchText: "API" },
  { value: "b", label: "Onboarding", searchText: "Onboarding" },
  { value: "root", label: "Raíz", searchText: "Raíz" },
];

describe("filterSearchableItems", () => {
  it("returns the full list when the query is empty", () => {
    expect(filterSearchableItems(items, "  ")).toEqual(items);
  });

  it("filters by searchText case-insensitively", () => {
    expect(filterSearchableItems(items, "api")).toEqual([items[0]]);
    expect(filterSearchableItems(items, "RAÍZ")).toEqual([items[2]]);
  });

  it("does not match against the path label when searchText is set", () => {
    expect(filterSearchableItems(items, "guías")).toEqual([]);
  });
});

describe("shouldShowEmptyAction", () => {
  it("is true only when the query has text and nothing matched", () => {
    expect(shouldShowEmptyAction(0, "nuevo")).toBe(true);
    expect(shouldShowEmptyAction(0, "  ")).toBe(false);
    expect(shouldShowEmptyAction(2, "api")).toBe(false);
  });
});

describe("virtualWindow", () => {
  it("windows a long list with overscan", () => {
    const win = virtualWindow({
      count: 100,
      itemHeight: 36,
      scrollTop: 360,
      viewportHeight: 240,
      overscan: 4,
    });
    expect(win.start).toBe(6);
    expect(win.end).toBe(21);
    expect(win.offsetY).toBe(216);
    expect(win.totalHeight).toBe(3600);
  });

  it("returns an empty range when count is 0", () => {
    expect(
      virtualWindow({
        count: 0,
        itemHeight: 36,
        scrollTop: 0,
        viewportHeight: 240,
        overscan: 4,
      }),
    ).toEqual({ start: 0, end: 0, offsetY: 0, totalHeight: 0 });
  });
});
