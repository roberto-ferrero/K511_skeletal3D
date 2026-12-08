import { describe, expect, it } from "vitest";

import { shellModules, shellSecondary, submenuFor } from "./shellNav";

// ---------------------------------------------------------------------------
// shellModules — required sections
// These keys must ALWAYS be present. If a merge/conflict resolution removes
// any of them, this test will fail immediately.
// ---------------------------------------------------------------------------
describe("shellModules", () => {
  const keys = shellModules.map((item) => item.key);

  it.each(["projects", "erp", "editor", "game", "content", "wiki"])(
    'contains the "%s" module',
    (key) => {
      expect(keys).toContain(key);
    },
  );

  it("projects links to /erp with exact match", () => {
    const item = shellModules.find((m) => m.key === "projects")!;
    expect(item.to).toBe("/erp");
    expect(item.exact).toBe(true);
  });

  it("erp links to /erp/notifications and activates for other ERP admin sub-pages", () => {
    const item = shellModules.find((m) => m.key === "erp")!;
    expect(item.to).toBe("/erp/notifications");
    expect(item.activeFor).toContain("/erp/tags");
    expect(item.activeFor).toContain("/erp/translations");
    expect(item.activeFor).toContain("/erp/helpdesk");
    expect(item.exact).toBeFalsy();
  });

  it("editor has activePrefixes for /composer", () => {
    const item = shellModules.find((m) => m.key === "editor")!;
    expect(item.activePrefixes).toContain("/composer");
  });

  it("game has activePrefixes for /projects/", () => {
    const item = shellModules.find((m) => m.key === "game")!;
    expect(item.activePrefixes).toContain("/projects/");
  });

  it("content links to /content-core", () => {
    const item = shellModules.find((m) => m.key === "content")!;
    expect(item.to).toBe("/content-core");
  });

  it("wiki links to /wiki", () => {
    const item = shellModules.find((m) => m.key === "wiki")!;
    expect(item.to).toBe("/wiki");
  });
});

// ---------------------------------------------------------------------------
// shellSecondary — graph must be present
// ---------------------------------------------------------------------------
describe("shellSecondary", () => {
  const keys = shellSecondary.map((item) => item.key);

  it('contains the "graph" secondary shortcut', () => {
    expect(keys).toContain("graph");
  });

  it("graph links to /graph and is also active for /composer/graph", () => {
    const item = shellSecondary.find((m) => m.key === "graph")!;
    expect(item.to).toBe("/graph");
    expect(item.activeFor).toContain("/composer/graph");
  });
});

// ---------------------------------------------------------------------------
// submenuFor — ERP paths must always return the ERP submenu
// ---------------------------------------------------------------------------
describe("submenuFor — ERP", () => {
  it.each([
    "/erp/notifications",
    "/erp/helpdesk",
    "/erp/tags",
    "/erp/translations",
    "/boards",
    "/boards/123",
    "/tags",
    "/translations",
    "/helpdesk",
  ])('returns the ERP submenu for "%s"', (pathname) => {
    const result = submenuFor(pathname);
    expect(result).not.toBeNull();
    expect(result!.titleKey).toBe("shell.erp");
  });

  it("ERP submenu includes helpdesk, notifications, tags and translations", () => {
    const result = submenuFor("/erp/helpdesk")!;
    const keys = result.items.map((i) => i.key);
    expect(keys).toContain("helpdesk");
    expect(keys).toContain("notifications");
    expect(keys).toContain("tags");
    expect(keys).toContain("translations");
  });

  it("does NOT return ERP submenu for /helpdesk/admin (system settings path)", () => {
    const result = submenuFor("/helpdesk/admin");
    expect(result?.titleKey).not.toBe("shell.erp");
  });
});

// ---------------------------------------------------------------------------
// submenuFor — settings paths return the settings submenu
// ---------------------------------------------------------------------------
describe("submenuFor — settings", () => {
  it.each([
    "/settings",
    "/settings/helpdesk",
    "/settings/raster-presets",
    "/settings/assets-health",
    "/settings/plugin-api-keys",
    "/helpdesk/admin",
  ])('returns the settings submenu for "%s"', (pathname) => {
    const result = submenuFor(pathname);
    expect(result).not.toBeNull();
    expect(result!.titleKey).toBe("shell.settings");
  });
});

// ---------------------------------------------------------------------------
// submenuFor — paths with no submenu
// ---------------------------------------------------------------------------
describe("submenuFor — no submenu", () => {
  it.each([
    "/erp",
    "/graph",
    "/composer/graph",
    "/composer/123",
    "/wiki",
    "/content-core",
  ])('returns null for "%s"', (pathname) => {
    expect(submenuFor(pathname)).toBeNull();
  });
});
