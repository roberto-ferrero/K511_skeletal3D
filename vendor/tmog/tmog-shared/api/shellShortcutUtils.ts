import type { ShellShortcut } from "./personalization";

export function normalizeShortcutUrl(url: string): string {
  return url.trim();
}

const BLOCKED_URL_SCHEMES = /^(javascript|data|vbscript):/i;

export function isValidShortcutUrl(url: string): boolean {
  const trimmed = normalizeShortcutUrl(url);
  if (!trimmed || trimmed.length > 2048) return false;
  if (BLOCKED_URL_SCHEMES.test(trimmed)) return false;
  if (trimmed.startsWith("/")) return true;
  try {
    const parsed = new URL(trimmed);
    return parsed.protocol === "http:" || parsed.protocol === "https:";
  } catch {
    return false;
  }
}

export function shellShortcutRowId(shortcut: ShellShortcut): string {
  if (shortcut.kind === "url") {
    return `url:${normalizeShortcutUrl(shortcut.url)}`;
  }
  if (shortcut.kind === "board") {
    return `board:${shortcut.id}`;
  }
  return `drive_node:${shortcut.type}:${shortcut.id}`;
}

export function isSameShellShortcut(
  a: ShellShortcut,
  b: ShellShortcut,
): boolean {
  if (a.kind !== b.kind) return false;
  if (a.kind === "url" && b.kind === "url") {
    return normalizeShortcutUrl(a.url) === normalizeShortcutUrl(b.url);
  }
  if (a.kind === "board" && b.kind === "board") {
    return a.id === b.id;
  }
  if (a.kind === "drive_node" && b.kind === "drive_node") {
    return a.type === b.type && a.id === b.id;
  }
  return false;
}

export function shortcutDisplayLabel(
  shortcut: ShellShortcut,
  resourceName: string | null,
): string {
  const custom = shortcut.label?.trim();
  if (custom) return custom;
  if (shortcut.kind === "url") {
    try {
      if (shortcut.url.startsWith("/")) return shortcut.url;
      return new URL(shortcut.url).hostname;
    } catch {
      return shortcut.url;
    }
  }
  return resourceName ?? shortcut.id.slice(0, 8);
}

export function encodePickerValue(shortcut: ShellShortcut): string | null {
  if (shortcut.kind === "board") return `board:${shortcut.id}`;
  if (shortcut.kind === "drive_node") {
    return `${shortcut.type}:${shortcut.id}`;
  }
  return null;
}

export function decodePickerValue(value: string): ShellShortcut | null {
  if (value.startsWith("board:")) {
    return { kind: "board", id: value.slice("board:".length) };
  }
  if (value.startsWith("project:")) {
    return {
      kind: "drive_node",
      type: "project",
      id: value.slice("project:".length),
    };
  }
  if (value.startsWith("composition:")) {
    return {
      kind: "drive_node",
      type: "composition",
      id: value.slice("composition:".length),
    };
  }
  return null;
}

export function shortcutResourceFallback(shortcut: ShellShortcut): string {
  if (shortcut.kind === "url") return shortcut.url;
  return shortcut.id;
}
