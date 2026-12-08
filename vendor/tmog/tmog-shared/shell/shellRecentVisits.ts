import { composerIdFromPath, gameProjectIdFromPath } from "./shellPathIds";
import type { ShellRecentMenu, ShellRecentTypeKey } from "./shellRecentMenu";

export type PgtResourceKind = "prefab" | "group" | "template";

function pgtEditorPath(kind: PgtResourceKind, id: string): string {
  switch (kind) {
    case "prefab":
      return `/composer/prefabs/${id}`;
    case "group":
      return `/composer/groups/${id}`;
    case "template":
      return `/composer/templates/${id}`;
  }
}

export type ShellRecentVisit =
  | {
      kind: "project";
      id: string;
      visited_at: string;
    }
  | {
      kind: "composition";
      id: string;
      target: "composer" | "wiki";
      visited_at: string;
    }
  | {
      kind: "pgt";
      pgt_kind: PgtResourceKind;
      id: string;
      visited_at: string;
    };

export const MAX_SHELL_RECENT_VISITS_STORED = 50;

const RESERVED_COMPOSER_SEGMENTS = new Set(["graph", "public"]);

function idFromSegment(raw: string): string | null {
  try {
    const id = decodeURIComponent(raw).trim();
    return id.length > 0 ? id : null;
  } catch {
    return null;
  }
}

function pgtFromPath(pathname: string): ShellRecentVisit | null {
  const prefab = pathname.match(/^\/composer\/prefabs\/([^/]+)$/);
  if (prefab) {
    const id = idFromSegment(prefab[1]);
    return id ? { kind: "pgt", pgt_kind: "prefab", id, visited_at: "" } : null;
  }
  const group = pathname.match(/^\/composer\/groups\/([^/]+)$/);
  if (group) {
    const id = idFromSegment(group[1]);
    return id ? { kind: "pgt", pgt_kind: "group", id, visited_at: "" } : null;
  }
  const template = pathname.match(/^\/composer\/templates\/([^/]+)$/);
  if (template) {
    const id = idFromSegment(template[1]);
    return id
      ? { kind: "pgt", pgt_kind: "template", id, visited_at: "" }
      : null;
  }
  return null;
}

export function shellRecentRefFromPath(
  pathname: string,
): Omit<ShellRecentVisit, "visited_at"> | null {
  const pgt = pgtFromPath(pathname);
  if (pgt) {
    const { visited_at: _, ...rest } = pgt;
    return rest;
  }

  const projectId = gameProjectIdFromPath(pathname);
  if (projectId) {
    return { kind: "project", id: projectId };
  }

  const wiki = pathname.match(/^\/wiki\/([^/]+)$/);
  if (wiki) {
    const id = idFromSegment(wiki[1]);
    if (id) return { kind: "composition", id, target: "wiki" };
  }

  const composerId = composerIdFromPath(pathname);
  if (composerId && !RESERVED_COMPOSER_SEGMENTS.has(composerId)) {
    return { kind: "composition", id: composerId, target: "composer" };
  }

  return null;
}

export function shellRecentVisitKey(
  visit: Pick<ShellRecentVisit, "kind" | "id"> & {
    target?: "composer" | "wiki";
    pgt_kind?: PgtResourceKind;
  },
): string {
  if (visit.kind === "composition") {
    return `composition:${visit.target ?? "composer"}:${visit.id}`;
  }
  if (visit.kind === "pgt") {
    return `pgt:${visit.pgt_kind}:${visit.id}`;
  }
  return `project:${visit.id}`;
}

export function shellRecentHref(visit: ShellRecentVisit): string {
  switch (visit.kind) {
    case "project":
      return `/projects/${visit.id}/editor`;
    case "composition":
      return visit.target === "wiki"
        ? `/wiki/${visit.id}`
        : `/composer/${visit.id}`;
    case "pgt":
      return pgtEditorPath(visit.pgt_kind, visit.id);
  }
}

export function mergeShellRecentVisit(
  visits: ShellRecentVisit[],
  ref: Omit<ShellRecentVisit, "visited_at">,
  visitedAt: string,
): ShellRecentVisit[] {
  const nextVisit = { ...ref, visited_at: visitedAt } as ShellRecentVisit;
  const key = shellRecentVisitKey(nextVisit);
  const without = visits.filter((v) => shellRecentVisitKey(v) !== key);
  return [nextVisit, ...without].slice(0, MAX_SHELL_RECENT_VISITS_STORED);
}

function visitTypeKey(visit: ShellRecentVisit): ShellRecentTypeKey {
  return visit.kind;
}

export function visibleShellRecentVisits(
  visits: ShellRecentVisit[],
  menu: ShellRecentMenu,
): ShellRecentVisit[] {
  if (menu.limit <= 0) return [];
  const filtered = visits.filter((v) => menu.types[visitTypeKey(v)]);
  return filtered.slice(0, menu.limit);
}

export function shellRecentIcon(visit: ShellRecentVisit): string {
  if (visit.kind === "project") return "folder";
  if (visit.kind === "composition") return "file-text";
  return "boxes";
}

function isIsoDateString(value: unknown): boolean {
  if (typeof value !== "string" || value.trim() === "") return false;
  return !Number.isNaN(Date.parse(value));
}

export function isValidShellRecentVisit(raw: unknown): raw is ShellRecentVisit {
  if (!raw || typeof raw !== "object") return false;
  const obj = raw as Record<string, unknown>;
  const kind = obj.kind;
  const id = obj.id;
  const visited_at = obj.visited_at;
  if (typeof id !== "string" || id.trim() === "") return false;
  if (!isIsoDateString(visited_at)) return false;

  if (kind === "project") {
    return obj.target === undefined && obj.pgt_kind === undefined;
  }
  if (kind === "composition") {
    return obj.target === "composer" || obj.target === "wiki";
  }
  if (kind === "pgt") {
    const pgtKind = obj.pgt_kind;
    return (
      pgtKind === "prefab" || pgtKind === "group" || pgtKind === "template"
    );
  }
  return false;
}

export function parseShellRecentVisits(raw: unknown): ShellRecentVisit[] {
  if (!Array.isArray(raw)) return [];
  return raw.filter(isValidShellRecentVisit);
}
