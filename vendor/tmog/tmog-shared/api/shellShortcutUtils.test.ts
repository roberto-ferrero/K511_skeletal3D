import { describe, expect, it } from "vitest";
import {
  decodePickerValue,
  isSameShellShortcut,
  isValidShortcutUrl,
  shellShortcutRowId,
} from "./shellShortcutUtils";

describe("shellShortcutUtils", () => {
  it("validates shortcut URLs", () => {
    expect(isValidShortcutUrl("/erp/boards/1")).toBe(true);
    expect(isValidShortcutUrl("https://example.com")).toBe(true);
    expect(isValidShortcutUrl("javascript:alert(1)")).toBe(false);
    expect(isValidShortcutUrl("data:text/html,hi")).toBe(false);
  });

  it("decodes picker values", () => {
    expect(decodePickerValue("board:abc")).toEqual({
      kind: "board",
      id: "abc",
    });
    expect(decodePickerValue("project:p1")).toEqual({
      kind: "drive_node",
      type: "project",
      id: "p1",
    });
  });

  it("compares shortcuts by kind", () => {
    const a = { kind: "url" as const, url: "https://a.com", label: "A" };
    const b = { kind: "url" as const, url: "https://a.com" };
    expect(isSameShellShortcut(a, b)).toBe(true);
    expect(shellShortcutRowId(a)).toBe("url:https://a.com");
  });
});
