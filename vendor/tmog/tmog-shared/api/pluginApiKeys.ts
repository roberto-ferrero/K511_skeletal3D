import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";

import { apiDelete, apiGet, apiPatch, apiPost } from "./client";
import type { PaginatedResponse, PaginationMeta } from "./accountsAdmin";

export type PluginApiKeyAuthType = "bearer" | "x_gitlab_token";

export type PluginApiKey = {
  id: string;
  name: string;
  key_prefix: string;
  auth_type: PluginApiKeyAuthType;
  is_active: boolean;
  expires_at?: string | null;
  last_used_at?: string | null;
  created_by_user_id?: string | null;
  inserted_at?: string;
  updated_at?: string;
};

export type PluginApiKeyCreated = PluginApiKey & { raw_key: string };

export type CreatePluginApiKeyPayload = {
  name: string;
  auth_type: PluginApiKeyAuthType;
  expires_at?: string | null;
};

export type UpdatePluginApiKeyPayload = Partial<CreatePluginApiKeyPayload> & {
  is_active?: boolean;
};

const ENDPOINT = "/api/v1/plugin-api-keys";

type ListParams = { page?: number; pageSize?: number };

function listParams(params: ListParams = {}) {
  const search = new URLSearchParams();
  if (params.page) search.set("page[number]", String(params.page));
  if (params.pageSize) search.set("page[size]", String(params.pageSize));
  const qs = search.toString();
  return qs ? `?${qs}` : "";
}

export function usePluginApiKeys(params: ListParams = {}) {
  return useQuery<PaginatedResponse<PluginApiKey>>({
    queryKey: ["plugin-api-keys", params],
    queryFn: () =>
      apiGet<PaginatedResponse<PluginApiKey>>(
        `${ENDPOINT}${listParams(params)}`,
      ),
  });
}

export function useCreatePluginApiKey() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (payload: CreatePluginApiKeyPayload) =>
      apiPost<{ data: PluginApiKeyCreated }>(ENDPOINT, {
        plugin_api_key: payload,
      }),
    onSuccess: () => {
      void qc.invalidateQueries({ queryKey: ["plugin-api-keys"] });
    },
  });
}

export function useUpdatePluginApiKey() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: ({
      id,
      ...payload
    }: UpdatePluginApiKeyPayload & { id: string }) =>
      apiPatch<{ data: PluginApiKey }>(`${ENDPOINT}/${id}`, {
        plugin_api_key: payload,
      }),
    onSuccess: () => {
      void qc.invalidateQueries({ queryKey: ["plugin-api-keys"] });
    },
  });
}

export function useDeletePluginApiKey() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (id: string) => apiDelete<void>(`${ENDPOINT}/${id}`),
    onSuccess: () => {
      void qc.invalidateQueries({ queryKey: ["plugin-api-keys"] });
    },
  });
}

export function useRotatePluginApiKey() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (id: string) =>
      apiPost<{ data: PluginApiKeyCreated }>(`${ENDPOINT}/${id}/rotate`, {}),
    onSuccess: () => {
      void qc.invalidateQueries({ queryKey: ["plugin-api-keys"] });
    },
  });
}

export type { PaginationMeta };
