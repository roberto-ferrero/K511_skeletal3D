import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";

import { apiDelete, apiGet, apiPatch, apiPost, apiPut } from "./client";

export type UserRole = {
  id: string;
  name: string;
  description?: string | null;
};

export type UserGroup = {
  id: string;
  name: string;
  description?: string | null;
};

export type UserSummary = {
  id: string;
  email: string;
  name?: string | null;
  avatar?: string | null;
  active?: boolean;
  deactivated_at?: string | null;
  deleted_at?: string | null;
  inserted_at?: string | null;
  roles?: UserRole[];
  groups?: UserGroup[];
};

export type UserDetail = UserSummary & {
  group_ids?: string[];
  last_login_at?: string | null;
  updated_at?: string;
  language?: string | null;
};

export type CreateUserPayload = {
  email: string;
  name?: string;
  password?: string;
  password_confirmation?: string;
  role?: string;
};

export type UpdateUserPayload = Partial<
  Pick<CreateUserPayload, "name" | "email">
> & { id: string };

const USERS_ENDPOINT = "/api/v1/accounts/users";

export function isUserDeleted(
  user: Pick<UserDetail, "deleted_at"> | null | undefined,
) {
  return Boolean(user?.deleted_at);
}

export function isUserDeactivated(
  user: Pick<UserDetail, "deactivated_at" | "deleted_at"> | null | undefined,
) {
  return Boolean(user?.deactivated_at) && !isUserDeleted(user);
}

export function userStatusLabel(
  user: Pick<UserDetail, "deactivated_at" | "deleted_at"> | null | undefined,
) {
  if (isUserDeleted(user)) return "Deleted";
  if (isUserDeactivated(user)) return "Deactivated";
  return "Active";
}

export function useUsers(options?: {
  includeDeleted?: boolean;
  enabled?: boolean;
  pageSize?: number;
}) {
  const includeDeleted = options?.includeDeleted ?? false;
  const pageSize = options?.pageSize;
  return useQuery<UserSummary[]>({
    queryKey: ["users", { includeDeleted, pageSize }],
    queryFn: async () => {
      const params = new URLSearchParams();
      if (includeDeleted) params.set("include_deleted", "true");
      if (pageSize) params.set("page[size]", String(pageSize));
      const qs = params.toString();
      const res = await apiGet<{ data: UserSummary[] }>(
        `${USERS_ENDPOINT}${qs ? `?${qs}` : ""}`,
      );
      return res.data;
    },
    enabled: options?.enabled ?? true,
  });
}

export function useUser(id: string | undefined) {
  return useQuery<UserDetail>({
    queryKey: ["users", id],
    queryFn: async () => {
      const res = await apiGet<{ data: UserDetail }>(`${USERS_ENDPOINT}/${id}`);
      return res.data;
    },
    enabled: Boolean(id),
  });
}

export function useCreateUser() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (payload: CreateUserPayload) =>
      apiPost<UserDetail>(USERS_ENDPOINT, { user: payload }),
    onSuccess: () => {
      void qc.invalidateQueries({ queryKey: ["users"] });
    },
  });
}

export function useUpdateUser() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: ({ id, ...payload }: UpdateUserPayload) =>
      apiPatch<UserDetail>(`${USERS_ENDPOINT}/${id}`, { user: payload }),
    onSuccess: (_data, variables) => {
      void qc.invalidateQueries({ queryKey: ["users"] });
      void qc.invalidateQueries({ queryKey: ["users", variables.id] });
    },
  });
}

export function useDeactivateUser() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (id: string) =>
      apiPatch<UserDetail>(`${USERS_ENDPOINT}/${id}/deactivate`),
    onSuccess: (_data, id) => {
      void qc.invalidateQueries({ queryKey: ["users"] });
      void qc.invalidateQueries({ queryKey: ["users", id] });
    },
  });
}

export function useActivateUser() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (id: string) =>
      apiPatch<UserDetail>(`${USERS_ENDPOINT}/${id}/activate`),
    onSuccess: (_data, id) => {
      void qc.invalidateQueries({ queryKey: ["users"] });
      void qc.invalidateQueries({ queryKey: ["users", id] });
    },
  });
}

export function useDeleteUser() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (id: string) => apiDelete<void>(`${USERS_ENDPOINT}/${id}`),
    onSuccess: () => {
      void qc.invalidateQueries({ queryKey: ["users"] });
    },
  });
}

export function useAssignUserRoles() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: ({ id, roleIds }: { id: string; roleIds: string[] }) =>
      apiPut<{ data: UserDetail }>(`${USERS_ENDPOINT}/${id}/roles`, {
        role_ids: roleIds,
      }),
    onSuccess: (_data, variables) => {
      void qc.invalidateQueries({ queryKey: ["users"] });
      void qc.invalidateQueries({ queryKey: ["users", variables.id] });
      void qc.invalidateQueries({ queryKey: ["roles"] });
      void qc.invalidateQueries({ queryKey: ["auth", "me"] });
      void qc.invalidateQueries({ queryKey: ["profile"] });
    },
  });
}

export function useRestoreUser() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (id: string) =>
      apiPost<{ data: UserDetail }>(`${USERS_ENDPOINT}/${id}/restore`),
    onSuccess: (_data, id) => {
      void qc.invalidateQueries({ queryKey: ["users"] });
      void qc.invalidateQueries({ queryKey: ["users", id] });
    },
  });
}
