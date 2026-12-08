import { useCallback } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { useAuthStore } from "@shared/stores/useAuthStore";

import {
  normalizeShellRecentMenu,
  shellRecentMenuToPayload,
  type ShellRecentMenu,
} from "../shell/shellRecentMenu";
import {
  mergeShellRecentVisit,
  parseShellRecentVisits,
  shellRecentVisitKey,
  type ShellRecentVisit,
} from "../shell/shellRecentVisits";

import { apiGet, apiPut } from "./client";
import {
  isSameShellShortcut,
  isValidShortcutUrl,
  normalizeShortcutUrl,
} from "./shellShortcutUtils";

export type ShellShortcut =
  | { kind: "board"; id: string; label?: string }
  | {
      kind: "drive_node";
      type: string;
      id: string;
      label?: string;
    }
  | { kind: "url"; url: string; label?: string };

export type PersonalizationData = {
  theme?: string;
  sidebar?: unknown;
  shell_shortcuts?: ShellShortcut[];
  shell_recent_menu?: ReturnType<typeof shellRecentMenuToPayload>;
  shell_recent_visits?: ShellRecentVisit[];
  [key: string]: unknown;
};

export async function getPersonalization(): Promise<PersonalizationData> {
  const res = await apiGet<{ data: { personalization: PersonalizationData } }>(
    "/api/v1/accounts/personalization",
  );
  return res.data.personalization ?? {};
}

export async function updatePersonalization(
  next: PersonalizationData,
): Promise<PersonalizationData> {
  const res = await apiPut<{ data: { personalization: PersonalizationData } }>(
    "/api/v1/accounts/personalization",
    { personalization: next },
  );
  return res.data.personalization ?? {};
}

export function usePersonalizationQuery() {
  const isAuthenticated = useAuthStore((s) => s.status === "authenticated");
  return useQuery({
    queryKey: ["personalization"],
    queryFn: getPersonalization,
    staleTime: 5 * 60 * 1000,
    enabled: isAuthenticated,
  });
}

function isValidShortcutLabel(label: unknown): boolean {
  if (label === undefined || label === null) return true;
  if (typeof label !== "string") return false;
  const trimmed = label.trim();
  return trimmed.length > 0 && trimmed.length <= 80;
}

function isValidShortcut(s: unknown): s is ShellShortcut {
  if (!s || typeof s !== "object") return false;
  const obj = s as Record<string, unknown>;
  if (!isValidShortcutLabel(obj.label)) return false;

  if (obj.kind === "board") return typeof obj.id === "string";
  if (obj.kind === "url") {
    return typeof obj.url === "string" && isValidShortcutUrl(obj.url);
  }
  if (obj.kind === "drive_node") {
    return (
      typeof obj.id === "string" &&
      typeof obj.type === "string" &&
      obj.type.length > 0
    );
  }
  return false;
}

export function useShellShortcuts() {
  const qc = useQueryClient();
  const query = usePersonalizationQuery();
  const shortcuts = (query.data?.shell_shortcuts ?? []).filter(isValidShortcut);

  const updateMutation = useMutation({
    mutationFn: async (nextShortcuts: ShellShortcut[]) => {
      const current = query.data ?? (await getPersonalization());
      return updatePersonalization({
        ...current,
        shell_shortcuts: nextShortcuts,
      });
    },
    onMutate: async (nextShortcuts) => {
      await qc.cancelQueries({ queryKey: ["personalization"] });
      const previous = qc.getQueryData<PersonalizationData>([
        "personalization",
      ]);
      if (previous) {
        qc.setQueryData<PersonalizationData>(["personalization"], {
          ...previous,
          shell_shortcuts: nextShortcuts,
        });
      }
      return { previous };
    },
    onError: (_error, _nextShortcuts, context) => {
      if (context?.previous) {
        qc.setQueryData(["personalization"], context.previous);
      }
    },
    onSuccess: (data) => {
      qc.setQueryData(["personalization"], data);
    },
  });

  const setShellShortcuts = (
    nextShortcuts: ShellShortcut[],
    options?: { onError?: () => void },
  ) => {
    updateMutation.mutate(nextShortcuts, { onError: options?.onError });
  };

  const addShellShortcut = (shortcut: ShellShortcut) => {
    if (isPinned(shortcut)) return;
    updateMutation.mutate([...shortcuts, shortcut]);
  };

  const removeShellShortcut = (shortcut: ShellShortcut) => {
    updateMutation.mutate(
      shortcuts.filter((s) => !isSameShellShortcut(s, shortcut)),
    );
  };

  const isPinned = (shortcut: ShellShortcut) =>
    shortcuts.some((s) => isSameShellShortcut(s, shortcut));

  return {
    shortcuts,
    setShellShortcuts,
    addShellShortcut,
    removeShellShortcut,
    isPinned,
    isLoading: query.isLoading,
    isMutating: updateMutation.isPending,
  };
}

function usePersonalizationMutation<TArg>(
  merge: (current: PersonalizationData, arg: TArg) => PersonalizationData,
) {
  const qc = useQueryClient();
  const query = usePersonalizationQuery();

  return useMutation({
    mutationFn: async (arg: TArg) => {
      const current = query.data ?? (await getPersonalization());
      return updatePersonalization(merge(current, arg));
    },
    onMutate: async (arg) => {
      await qc.cancelQueries({ queryKey: ["personalization"] });
      const previous = qc.getQueryData<PersonalizationData>([
        "personalization",
      ]);
      if (previous) {
        qc.setQueryData<PersonalizationData>(
          ["personalization"],
          merge(previous, arg),
        );
      }
      return { previous };
    },
    onError: (_error, _arg, context) => {
      if (context?.previous) {
        qc.setQueryData(["personalization"], context.previous);
      }
    },
    onSuccess: (data) => {
      qc.setQueryData(["personalization"], data);
    },
  });
}

export function useShellRecentMenu() {
  const query = usePersonalizationQuery();
  const menu = normalizeShellRecentMenu(query.data?.shell_recent_menu);

  const updateMutation = usePersonalizationMutation<ShellRecentMenu>(
    (current, nextMenu) => ({
      ...current,
      shell_recent_menu: shellRecentMenuToPayload(nextMenu),
    }),
  );

  const setShellRecentMenu = (
    nextMenu: ShellRecentMenu,
    options?: { onError?: () => void },
  ) => {
    updateMutation.mutate(nextMenu, { onError: options?.onError });
  };

  return {
    menu,
    setShellRecentMenu,
    isLoading: query.isLoading,
    isMutating: updateMutation.isPending,
  };
}

export function useShellRecentVisits() {
  const qc = useQueryClient();
  const query = usePersonalizationQuery();
  const visits = parseShellRecentVisits(query.data?.shell_recent_visits);

  const updateMutation = usePersonalizationMutation<ShellRecentVisit[]>(
    (current, nextVisits) => ({
      ...current,
      shell_recent_visits: nextVisits,
    }),
  );

  const setShellRecentVisits = (nextVisits: ShellRecentVisit[]) => {
    updateMutation.mutate(nextVisits);
  };

  const recordShellRecentVisit = useCallback(
    (
      ref: Omit<ShellRecentVisit, "visited_at">,
      options?: { skipIfSameAsLast?: string | null },
    ) => {
      const key = shellRecentVisitKey(ref);
      if (options?.skipIfSameAsLast === key) return;
      const current = qc.getQueryData<PersonalizationData>(["personalization"]);
      const existing = parseShellRecentVisits(current?.shell_recent_visits);
      const visitedAt = new Date().toISOString();
      const next = mergeShellRecentVisit(existing, ref, visitedAt);
      updateMutation.mutate(next);
      return key;
    },
    [qc, updateMutation],
  );

  return {
    visits,
    menu: normalizeShellRecentMenu(query.data?.shell_recent_menu),
    setShellRecentVisits,
    recordShellRecentVisit,
    isLoading: query.isLoading,
    isMutating: updateMutation.isPending,
  };
}

export { isSameShellShortcut, normalizeShortcutUrl };
