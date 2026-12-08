export type ShellRecentTypeKey = "project" | "composition" | "pgt";

export type ShellRecentMenuTypes = Record<ShellRecentTypeKey, boolean>;

export type ShellRecentMenu = {
  limit: number;
  types: ShellRecentMenuTypes;
};

export const DEFAULT_SHELL_RECENT_MENU: ShellRecentMenu = {
  limit: 3,
  types: {
    project: true,
    composition: true,
    pgt: true,
  },
};

export const SHELL_RECENT_LIMIT_MIN = 0;
export const SHELL_RECENT_LIMIT_MAX = 15;

export function isShellRecentLimit(value: number): boolean {
  return (
    Number.isInteger(value) &&
    value >= SHELL_RECENT_LIMIT_MIN &&
    value <= SHELL_RECENT_LIMIT_MAX
  );
}

function readBoolean(value: unknown, fallback: boolean): boolean {
  return typeof value === "boolean" ? value : fallback;
}

export function normalizeShellRecentMenu(raw: unknown): ShellRecentMenu {
  if (!raw || typeof raw !== "object") {
    return DEFAULT_SHELL_RECENT_MENU;
  }
  const obj = raw as Record<string, unknown>;
  const limitRaw = obj.limit;
  const limit =
    typeof limitRaw === "number" && isShellRecentLimit(limitRaw)
      ? limitRaw
      : DEFAULT_SHELL_RECENT_MENU.limit;
  const typesRaw = obj.types;
  const typesObj =
    typesRaw && typeof typesRaw === "object"
      ? (typesRaw as Record<string, unknown>)
      : {};
  return {
    limit,
    types: {
      project: readBoolean(
        typesObj.project,
        DEFAULT_SHELL_RECENT_MENU.types.project,
      ),
      composition: readBoolean(
        typesObj.composition,
        DEFAULT_SHELL_RECENT_MENU.types.composition,
      ),
      pgt: readBoolean(typesObj.pgt, DEFAULT_SHELL_RECENT_MENU.types.pgt),
    },
  };
}

export function shellRecentMenuToPayload(menu: ShellRecentMenu): {
  limit: number;
  types: ShellRecentMenuTypes;
} {
  return {
    limit: menu.limit,
    types: { ...menu.types },
  };
}
