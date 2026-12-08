import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";

import { apiDelete, apiGet, apiPost } from "./client";

export type PaginationMeta = {
  current_page?: number;
  total_pages?: number;
  total_count?: number;
  per_page?: number;
  has_next_page?: boolean;
  has_previous_page?: boolean;
};

export type PaginatedResponse<T> = {
  data: T[];
  meta?: PaginationMeta;
};

export type AccountSettings = {
  totp_enabled: boolean;
};

export type UserSession = {
  id: string;
  user_id: string;
  user_name: string | null;
  user_email: string | null;
  inserted_at: string;
  ip_address: string | null;
  country_code: string | null;
  user_agent: string | null;
  device_class: "desktop" | "mobile" | "tablet" | "other" | "unknown";
  auth_method: "password" | "google" | "unknown";
};

export type ImpersonationEvent = {
  id: string;
  actor_email?: string | null;
  target_email?: string | null;
  termination_reason?: string | null;
  started_at?: string | null;
  ended_at?: string | null;
  inserted_at?: string | null;
  [key: string]: unknown;
};

export type AccountHistoryEntry = {
  id: string;
  action?: string | null;
  resource_type?: string | null;
  resource_id?: string | null;
  actor_email?: string | null;
  actor_id?: string | null;
  inserted_at?: string | null;
  payload?: unknown;
  [key: string]: unknown;
};

type ListParams = {
  page?: number;
  pageSize?: number;
  q?: string;
  action?: string;
  resourceType?: string;
  searchBy?: string;
  termination?: string;
};

function listParams(params: ListParams = {}) {
  const search = new URLSearchParams();
  if (params.page) search.set("page[number]", String(params.page));
  if (params.pageSize) search.set("page[size]", String(params.pageSize));
  if (params.q) search.set("q", params.q);
  if (params.action) search.set("action", params.action);
  if (params.resourceType) search.set("resource_type", params.resourceType);
  if (params.searchBy) search.set("search_by", params.searchBy);
  if (params.termination) search.set("termination", params.termination);
  const qs = search.toString();
  return qs ? `?${qs}` : "";
}

export function useAccountSettings() {
  return useQuery<AccountSettings>({
    queryKey: ["accounts", "settings"],
    queryFn: async () => {
      const res = await apiGet<{ data: AccountSettings }>(
        "/api/v1/accounts/settings",
      );
      return res.data;
    },
  });
}

export function useDisableTwoFactor() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: () => apiDelete<void>("/api/v1/accounts/two-factor"),
    onSuccess: () => {
      void qc.invalidateQueries({ queryKey: ["accounts", "settings"] });
    },
  });
}

export type TwoFactorSetupData = {
  secret_b32: string;
  qr_uri: string;
};

export function useTwoFactorSetup(enabled: boolean) {
  return useQuery<TwoFactorSetupData>({
    queryKey: ["accounts", "two-factor", "setup"],
    queryFn: async () => {
      const res = await apiGet<{ data: TwoFactorSetupData }>(
        "/api/v1/accounts/two-factor/setup",
      );
      return res.data;
    },
    enabled,
  });
}

export function useConfirmTwoFactorSetup() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (payload: { secret_b32: string; code: string }) =>
      apiPost<void>("/api/v1/accounts/two-factor/setup", payload),
    onSuccess: () => {
      void qc.invalidateQueries({ queryKey: ["accounts", "settings"] });
      void qc.invalidateQueries({ queryKey: ["accounts", "two-factor"] });
    },
  });
}

export function useUserHistory(
  userId: string | undefined,
  params: ListParams = {},
) {
  return useQuery<PaginatedResponse<AccountHistoryEntry>>({
    queryKey: ["accounts", "users", userId, "history", params],
    queryFn: () =>
      apiGet<PaginatedResponse<AccountHistoryEntry>>(
        `/api/v1/accounts/users/${userId}/history${listParams(params)}`,
      ),
    enabled: Boolean(userId),
  });
}

export function useUserSessions(params: ListParams = {}) {
  return useQuery<PaginatedResponse<UserSession>>({
    queryKey: ["accounts", "sessions", params],
    queryFn: () =>
      apiGet<PaginatedResponse<UserSession>>(
        `/api/v1/accounts/sessions${listParams(params)}`,
        { skipForbiddenRedirect: true },
      ),
  });
}

export function useRevokeUserSessions() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (userId: string) =>
      apiDelete<void>(`/api/v1/accounts/users/${userId}/sessions`),
    onSuccess: () => {
      void qc.invalidateQueries({ queryKey: ["accounts", "sessions"] });
    },
  });
}

export function useRevokeSession() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (sessionId: string) =>
      apiDelete<void>(`/api/v1/accounts/sessions/${sessionId}`),
    onSuccess: () => {
      void qc.invalidateQueries({ queryKey: ["accounts", "sessions"] });
    },
  });
}

export function useAccountHistory(params: ListParams = {}) {
  return useQuery<PaginatedResponse<AccountHistoryEntry>>({
    queryKey: ["accounts", "history", params],
    queryFn: () =>
      apiGet<PaginatedResponse<AccountHistoryEntry>>(
        `/api/v1/accounts/history${listParams(params)}`,
      ),
  });
}

export function useImpersonationEvents(params: ListParams = {}) {
  return useQuery<PaginatedResponse<ImpersonationEvent>>({
    queryKey: ["accounts", "impersonation-events", params],
    queryFn: () =>
      apiGet<PaginatedResponse<ImpersonationEvent>>(
        `/api/v1/accounts/impersonation-events${listParams(params)}`,
        { skipForbiddenRedirect: true },
      ),
  });
}

export type ImpersonationStatus =
  | { active: false }
  | {
      active: true;
      admin_id: string;
      admin_name: string | null;
      admin_email: string | null;
      target_name: string | null;
      target_email: string | null;
    };

export function useImpersonationStatus() {
  return useQuery({
    queryKey: ["accounts", "impersonation-status"],
    queryFn: () =>
      apiGet<{ data: ImpersonationStatus }>(
        "/api/v1/accounts/impersonation",
      ).then((r) => r.data),
    staleTime: 30_000,
  });
}

export function useStopImpersonation() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: () => apiDelete<void>("/api/v1/accounts/impersonation"),
    onSuccess: () => {
      void qc.invalidateQueries({
        queryKey: ["accounts", "impersonation-status"],
      });
      void qc.invalidateQueries({
        queryKey: ["accounts", "impersonation-events"],
      });
    },
  });
}

export function useStartImpersonation() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: ({ userId, reason }: { userId: string; reason: string }) =>
      apiPost<{
        data: {
          event_id: string;
          target_user: { id: string; email: string; name: string | null };
          started_at: string;
        };
      }>(`/api/v1/accounts/users/${userId}/impersonate`, { reason }),
    onSuccess: () => {
      void qc.invalidateQueries({
        queryKey: ["accounts", "impersonation-events"],
      });
    },
  });
}
