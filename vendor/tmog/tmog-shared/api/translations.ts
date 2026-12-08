import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";

import { apiDelete, apiGet, apiPost, apiPut } from "./client";

export type TranslationEntry = {
  locale: string;
  value: string;
  approved_value: string | null;
};

export type TranslationDomain = {
  name: string;
  review_status: "pending" | "reviewed";
  reviewed_at: string | null;
};

export type TranslationKey = {
  domain: string | null;
  key: string;
  full_key: string;
  review_status: "pending" | "reviewed";
  reviewed_at: string | null;
  created_by: { id: string; name: string } | null;
  entries: TranslationEntry[];
};

export type TranslationScope = {
  id: string;
  scope_type: "system" | "project" | "composition";
  scope_ref_id: string | null;
  name: string | null;
  locales: string[];
};

export type TranslationCatalogEntry = {
  key: string;
  entries: Record<string, string | null>;
};

export type TranslationCatalog = Record<string, TranslationCatalogEntry[]>;

type ListKeysParams = {
  scope_id?: string;
  domain?: string;
  review_status?: "pending" | "reviewed";
  q?: string;
  page?: number;
  page_size?: number;
};

type ListScopesParams = {
  scope_type?: "system" | "project" | "composition";
  scope_ref_id?: string;
};

type ListDomainsParams = {
  review_status?: "pending" | "reviewed";
};

type UpsertKeyPayload = {
  entries: Array<{ locale: string; value: string }>;
};

const BASE = "/api/v1/translations";

export function useTranslationCatalog(
  params: { locale?: string; domain?: string } = {},
) {
  return useQuery<TranslationCatalog>({
    queryKey: ["translations", "catalog", params],
    queryFn: async () => {
      const search = new URLSearchParams();
      if (params.locale) search.set("locale", params.locale);
      if (params.domain) search.set("domain", params.domain);
      const qs = search.toString();
      const res = await apiGet<{ data: TranslationCatalog }>(
        `${BASE}${qs ? `?${qs}` : ""}`,
      );
      return res.data;
    },
  });
}

export type TranslationLocale = {
  id: string;
  code: string;
  is_default: boolean;
};

export function useTranslationLocales() {
  return useQuery<{ data: TranslationLocale[] }>({
    queryKey: ["translations", "locales"],
    queryFn: () => apiGet(`${BASE}/locales`),
  });
}

export function useTranslationScopes(
  params: ListScopesParams = {},
  options?: { enabled?: boolean },
) {
  return useQuery<{ data: TranslationScope[] }>({
    queryKey: ["translations", "scopes", params],
    queryFn: async () => {
      const search = new URLSearchParams();
      if (params.scope_type) search.set("scope_type", params.scope_type);
      if (params.scope_ref_id) search.set("scope_ref_id", params.scope_ref_id);
      const qs = search.toString();
      return apiGet(`${BASE}/scopes${qs ? `?${qs}` : ""}`);
    },
    enabled: options?.enabled ?? true,
  });
}

export function useTranslationScope(scopeId?: string) {
  return useQuery<{ data: TranslationScope }>({
    queryKey: ["translations", "scopes", scopeId],
    queryFn: () => apiGet(`${BASE}/scopes/${scopeId!}`),
    enabled: !!scopeId,
  });
}

export function useAddScopeLocale(scopeId: string) {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (locale_code: string) =>
      apiPost(`${BASE}/scopes/${scopeId}/locales`, { locale_code }),
    onSuccess: () =>
      void qc.invalidateQueries({ queryKey: ["translations", "scopes"] }),
  });
}

export function useRemoveScopeLocale(scopeId: string) {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (code: string) =>
      apiDelete(`${BASE}/scopes/${scopeId}/locales/${code}`),
    onSuccess: () =>
      void qc.invalidateQueries({ queryKey: ["translations", "scopes"] }),
  });
}

export function useTranslationDomains(params: ListDomainsParams = {}) {
  return useQuery<{ data: TranslationDomain[]; meta: unknown }>({
    queryKey: ["translations", "domains", params],
    queryFn: async () => {
      const search = new URLSearchParams();
      if (params.review_status)
        search.set("review_status", params.review_status);
      const qs = search.toString();
      return apiGet(`${BASE}/domains${qs ? `?${qs}` : ""}`);
    },
  });
}

export function useCreateDomain() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (name: string) =>
      apiPost<{ data: TranslationDomain }>(`${BASE}/domains`, { name }),
    onSuccess: () => {
      void qc.invalidateQueries({ queryKey: ["translations", "domains"] });
    },
  });
}

export function useApproveDomain() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (name: string) =>
      apiPost<{ data: TranslationDomain }>(
        `${BASE}/domains/${name}/approve`,
        {},
      ),
    onSuccess: () => {
      void qc.invalidateQueries({ queryKey: ["translations", "domains"] });
    },
  });
}

export function useTranslationKeys(params: ListKeysParams = {}) {
  return useQuery<{ data: TranslationKey[]; meta: unknown }>({
    queryKey: ["translations", "keys", params],
    queryFn: async () => {
      const search = new URLSearchParams();
      if (params.scope_id) search.set("scope_id", params.scope_id);
      if (params.domain) search.set("domain", params.domain);
      if (params.review_status)
        search.set("review_status", params.review_status);
      if (params.q) search.set("q", params.q);
      if (params.page) search.set("page[number]", String(params.page));
      if (params.page_size) search.set("page[size]", String(params.page_size));
      const qs = search.toString();
      return apiGet(`${BASE}/keys${qs ? `?${qs}` : ""}`);
    },
    enabled: !!params.scope_id,
  });
}

export function useUpsertKey() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: ({
      key,
      domain,
      scope_id,
      ...payload
    }: UpsertKeyPayload & {
      key: string;
      domain?: string;
      scope_id?: string;
    }) => {
      const params = new URLSearchParams();
      if (scope_id) params.set("scope_id", scope_id);
      if (domain) params.set("domain", domain);
      const qs = params.toString();
      return apiPut<{ data: TranslationKey }>(
        `${BASE}/keys/${encodeURIComponent(key)}${qs ? `?${qs}` : ""}`,
        payload,
      );
    },
    onSuccess: () => {
      void qc.invalidateQueries({ queryKey: ["translations", "keys"] });
    },
  });
}

export function useApproveKey() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: ({
      key,
      domain,
      scope_id,
    }: {
      key: string;
      domain?: string;
      scope_id?: string;
    }) => {
      const params = new URLSearchParams();
      if (scope_id) params.set("scope_id", scope_id);
      if (domain) params.set("domain", domain);
      const qs = params.toString();
      return apiPost<{ data: TranslationKey }>(
        `${BASE}/keys/${encodeURIComponent(key)}/approve${qs ? `?${qs}` : ""}`,
        {},
      );
    },
    onSuccess: () => {
      void qc.invalidateQueries({ queryKey: ["translations", "keys"] });
    },
  });
}

export function useTranslationHistory(
  key: string,
  params: { domain?: string; action?: string } = {},
) {
  return useQuery({
    queryKey: ["translations", "history", key, params],
    queryFn: async () => {
      const search = new URLSearchParams();
      if (params.domain) search.set("domain", params.domain);
      if (params.action) search.set("action", params.action);
      const qs = search.toString();
      return apiGet(
        `${BASE}/keys/${encodeURIComponent(key)}/history${qs ? `?${qs}` : ""}`,
      );
    },
    enabled: !!key,
  });
}
