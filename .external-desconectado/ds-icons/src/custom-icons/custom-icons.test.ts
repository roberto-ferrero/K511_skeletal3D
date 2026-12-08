import { describe, it, expect } from "vitest";
import { customIcons } from "./index";

describe("customIcons", () => {
  it.each(Object.entries(customIcons))(
    "%s uses a 24x24 viewBox (Lucide convention)",
    (_name, definition) => {
      expect(definition.viewBox).toBe("0 0 24 24");
    },
  );

  it.each(Object.entries(customIcons))(
    '%s uses fill="currentColor" (themeable, no hardcoded color)',
    (_name, definition) => {
      expect(definition.body).toContain('fill="currentColor"');
      expect(definition.body).not.toMatch(/fill="(?!currentColor)[^"]/);
      expect(definition.body).not.toContain("fill-opacity");
    },
  );

  it("registers the w-icon and h-icon names from spec 04", () => {
    expect(customIcons).toHaveProperty("w-icon");
    expect(customIcons).toHaveProperty("h-icon");
  });
});
