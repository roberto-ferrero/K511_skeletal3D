import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";

import { apiDelete, apiGet, apiPatch, apiPost } from "./client";

export type DeletionPolicy =
  | "soft_indefinite"
  | "soft_with_retention"
  | "hard_immediate";

export const DELETION_POLICY_OPTIONS = [
  { value: "soft_indefinite", label: "Retención indefinida" },
  { value: "soft_with_retention", label: "Retención con ventana" },
  { value: "hard_immediate", label: "Borrar inmediatamente" },
] as const;

export type RoleSummary = {
  id: string;
  name: string;
  description?: string | null;
  deletion_policy?: DeletionPolicy | null;
  user_count?: number | null;
};

export type RegistryEntry = PermissionRegistryEntry;

export type Permission = {
  id: string;
  resource: string;
  level: string;
  resource_id?: string | null;
};

export type RoleDetail = RoleSummary & {
  permissions?: Permission[];
  user_ids?: string[];
  parent_roles?: RoleSummary[];
  child_roles?: RoleSummary[];
};

export type CreateRolePayload = {
  name: string;
  description?: string;
  deletion_policy?: DeletionPolicy;
  permissions?: string[];
};

export type UpdateRolePayload = Partial<CreateRolePayload> & { id: string };

export type PermissionRegistryEntry = {
  resource: string;
  label: string;
  context: string;
  instance_scopable: boolean;
  levels: string[];
};

export type PermissionRegistry = {
  data: PermissionRegistryEntry[];
  levels: string[];
};

const ROLES_ENDPOINT = "/api/v1/accounts/roles";

export function usePermissionRegistry() {
  return useQuery<PermissionRegistry>({
    queryKey: ["permission-registry"],
    queryFn: async () =>
      apiGet<PermissionRegistry>("/api/v1/accounts/permissions/registry"),
    staleTime: Infinity,
  });
}

export function useRoles(options?: { enabled?: boolean; pageSize?: number }) {
  const pageSize = options?.pageSize;
  return useQuery<RoleSummary[]>({
    queryKey: pageSize ? ["roles", { pageSize }] : ["roles"],
    queryFn: async () => {
      const params = new URLSearchParams();
      if (pageSize) params.set("page[size]", String(pageSize));
      const qs = params.toString();
      const res = await apiGet<{ data: RoleSummary[] }>(
        `${ROLES_ENDPOINT}${qs ? `?${qs}` : ""}`,
      );
      return res.data;
    },
    enabled: options?.enabled ?? true,
  });
}

export function useRole(id: string | undefined) {
  return useQuery<RoleDetail>({
    queryKey: ["roles", id],
    queryFn: async () => {
      const res = await apiGet<{ data: RoleDetail }>(`${ROLES_ENDPOINT}/${id}`);
      return res.data;
    },
    enabled: Boolean(id),
  });
}

export function useCreateRole() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (payload: CreateRolePayload) =>
      apiPost<RoleDetail>(ROLES_ENDPOINT, { role: payload }),
    onSuccess: () => {
      void qc.invalidateQueries({ queryKey: ["roles"] });
    },
  });
}

export function useUpdateRole() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: ({ id, ...payload }: UpdateRolePayload) =>
      apiPatch<RoleDetail>(`${ROLES_ENDPOINT}/${id}`, { role: payload }),
    onSuccess: (_data, variables) => {
      void qc.invalidateQueries({ queryKey: ["roles"] });
      void qc.invalidateQueries({ queryKey: ["roles", variables.id] });
    },
  });
}

export function useDeleteRole() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (id: string) => apiDelete<void>(`${ROLES_ENDPOINT}/${id}`),
    onSuccess: () => {
      void qc.invalidateQueries({ queryKey: ["roles"] });
    },
  });
}

export function useRoleUsers(
  id: string | undefined,
  params?: { page?: number; perPage?: number },
) {
  return useQuery({
    queryKey: ["roles", id, "users", params],
    queryFn: async () =>
      apiGet<{
        data: {
          id: string;
          email: string;
          name?: string;
          avatar?: string | null;
        }[];
        meta: {
          current_page: number;
          total_count: number;
          per_page: number;
          total_pages: number;
          has_next_page: boolean;
          has_previous_page: boolean;
        };
      }>(`${ROLES_ENDPOINT}/${id}/users`, params),
    enabled: Boolean(id),
  });
}

export function useOwnedInstances(resourceType?: string) {
  return useQuery({
    queryKey: ["owned-instances", resourceType],
    queryFn: async () =>
      apiGet<{ data: { id: string; label: string }[] }>(
        `/api/v1/accounts/permissions/instances`,
        resourceType ? { resource: resourceType } : undefined,
      ),
    enabled: Boolean(resourceType),
  });
}

export function useAddRolePermission() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: ({
      id,
      permission,
    }: {
      id: string;
      permission: Omit<Permission, "id">;
    }) =>
      apiPost<RoleDetail>(`${ROLES_ENDPOINT}/${id}/permissions`, permission),
    onSuccess: (_data, variables) => {
      void qc.invalidateQueries({ queryKey: ["roles"] });
      void qc.invalidateQueries({ queryKey: ["roles", variables.id] });
    },
  });
}

export function useRemoveRolePermission() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: ({ id, permissionId }: { id: string; permissionId: string }) =>
      apiDelete<void>(`${ROLES_ENDPOINT}/${id}/permissions/${permissionId}`),
    onSuccess: (_data, variables) => {
      void qc.invalidateQueries({ queryKey: ["roles"] });
      void qc.invalidateQueries({ queryKey: ["roles", variables.id] });
    },
  });
}
