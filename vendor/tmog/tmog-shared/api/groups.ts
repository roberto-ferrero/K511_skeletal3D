import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";

import { apiDelete, apiGet, apiPatch, apiPost, apiPut } from "./client";

export type GroupMember = {
  id: string;
  name?: string | null;
  email?: string | null;
  avatar?: string | null;
};

export type GroupSummary = {
  id: string;
  name: string;
  description?: string | null;
  user_count?: number;
  inserted_at?: string | null;
  roles?: { id: string; name: string; description?: string | null }[];
};

export type GroupDetail = GroupSummary & {
  user_ids?: string[];
  members?: GroupMember[];
  permissions?: string[];
};

export type CreateGroupPayload = {
  name: string;
  description?: string;
};

export type UpdateGroupPayload = Partial<CreateGroupPayload> & { id: string };

const GROUPS_ENDPOINT = "/api/v1/accounts/groups";

export async function fetchGroups(pageSize = 100): Promise<GroupSummary[]> {
  const params = new URLSearchParams();
  params.set("page[size]", String(pageSize));
  const res = await apiGet<{ data: GroupSummary[] }>(
    `${GROUPS_ENDPOINT}?${params.toString()}`,
  );
  return res.data;
}

export function useGroups(options?: { enabled?: boolean; pageSize?: number }) {
  const pageSize = options?.pageSize;
  return useQuery<GroupSummary[]>({
    queryKey: ["groups", { pageSize }],
    queryFn: async () => {
      const params = new URLSearchParams();
      if (pageSize) params.set("page[size]", String(pageSize));
      const qs = params.toString();
      const res = await apiGet<{ data: GroupSummary[] }>(
        `${GROUPS_ENDPOINT}${qs ? `?${qs}` : ""}`,
      );
      return res.data;
    },
    enabled: options?.enabled ?? true,
  });
}

export function useGroup(id: string | undefined) {
  return useQuery<GroupDetail>({
    queryKey: ["groups", id],
    queryFn: async () => {
      const res = await apiGet<{ data: GroupDetail }>(
        `${GROUPS_ENDPOINT}/${id}`,
      );
      return res.data;
    },
    enabled: Boolean(id),
  });
}

export function useCreateGroup() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (payload: CreateGroupPayload) =>
      apiPost<GroupDetail>(GROUPS_ENDPOINT, { group: payload }),
    onSuccess: () => {
      void qc.invalidateQueries({ queryKey: ["groups"] });
    },
  });
}

export function useUpdateGroup() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: ({ id, ...payload }: UpdateGroupPayload) =>
      apiPatch<GroupDetail>(`${GROUPS_ENDPOINT}/${id}`, { group: payload }),
    onSuccess: (_data, variables) => {
      void qc.invalidateQueries({ queryKey: ["groups"] });
      void qc.invalidateQueries({ queryKey: ["groups", variables.id] });
    },
  });
}

export function useAssignGroupRoles() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: ({ id, roleIds }: { id: string; roleIds: string[] }) =>
      apiPut<GroupDetail>(`${GROUPS_ENDPOINT}/${id}/roles`, {
        role_ids: roleIds,
      }),
    onSuccess: (_data, variables) => {
      void qc.invalidateQueries({ queryKey: ["groups"] });
      void qc.invalidateQueries({ queryKey: ["groups", variables.id] });
      void qc.invalidateQueries({ queryKey: ["roles"] });
    },
  });
}

export function useDeleteGroup() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (id: string) => apiDelete<void>(`${GROUPS_ENDPOINT}/${id}`),
    onSuccess: () => {
      void qc.invalidateQueries({ queryKey: ["groups"] });
    },
  });
}

export function useAddUserToGroup() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: ({ id, userId }: { id: string; userId: string }) =>
      apiPost<GroupDetail>(`${GROUPS_ENDPOINT}/${id}/members`, {
        user_id: userId,
      }),
    onSuccess: () => {
      void qc.invalidateQueries({ queryKey: ["groups"] });
      void qc.invalidateQueries({ queryKey: ["users"] });
    },
  });
}

export function useRemoveUserFromGroup() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: ({ id, userId }: { id: string; userId: string }) =>
      apiDelete<GroupDetail>(`${GROUPS_ENDPOINT}/${id}/members/${userId}`),
    onSuccess: () => {
      void qc.invalidateQueries({ queryKey: ["groups"] });
      void qc.invalidateQueries({ queryKey: ["users"] });
    },
  });
}

export function useAddUsersToGroupBulk() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: ({ id, userIds }: { id: string; userIds: string[] }) =>
      apiPost<GroupDetail>(`${GROUPS_ENDPOINT}/${id}/members/bulk`, {
        user_ids: userIds,
      }),
    onSuccess: () => {
      void qc.invalidateQueries({ queryKey: ["groups"] });
      void qc.invalidateQueries({ queryKey: ["users"] });
    },
  });
}

export function useSetGroupPermissions() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: ({
      id,
      permissions,
    }: {
      id: string;
      permissions: Record<string, unknown>;
    }) =>
      apiPut<GroupDetail>(`${GROUPS_ENDPOINT}/${id}/permissions`, permissions),
    onSuccess: (_data, variables) => {
      void qc.invalidateQueries({ queryKey: ["groups"] });
      void qc.invalidateQueries({ queryKey: ["groups", variables.id] });
    },
  });
}
