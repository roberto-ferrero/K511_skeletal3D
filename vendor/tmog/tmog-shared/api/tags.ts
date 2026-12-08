import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";

import { apiDelete, apiGet, apiPatch, apiPost } from "./client";

export type Tag = {
  id: string;
  name: string;
  color: string;
  is_system: boolean;
  created_by_id: string | null;
  group_prefix: string | null;
};

export type TagPayload = {
  name: string;
  color: string;
};

type ListTagsParams = {
  resourceType?: string;
  scope?: "drive";
  /** Gallery can render without the tags catalogue. A 403 must not leave Content Core. */
  skipForbiddenRedirect?: boolean;
};

const TAGS_ENDPOINT = "/api/v1/tags";
const BOARDS_ENDPOINT = "/api/v1/erp/boards";

export function useTags(params: ListTagsParams = {}) {
  return useQuery<Tag[]>({
    queryKey: ["tags", params],
    queryFn: async () => {
      const search = new URLSearchParams();
      if (params.resourceType) search.set("resource_type", params.resourceType);
      if (params.scope) search.set("scope", params.scope);
      const qs = search.toString();
      const res = await apiGet<{ data: Tag[] }>(
        `${TAGS_ENDPOINT}${qs ? `?${qs}` : ""}`,
        params.skipForbiddenRedirect
          ? { skipForbiddenRedirect: true }
          : undefined,
      );
      return res.data;
    },
  });
}

export function useCreateTag() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (payload: TagPayload) =>
      apiPost<{ data: Tag }>(TAGS_ENDPOINT, payload),
    onSuccess: () => {
      void qc.invalidateQueries({ queryKey: ["tags"] });
    },
  });
}

export function useUpdateTag() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: ({ id, ...payload }: Partial<TagPayload> & { id: string }) =>
      apiPatch<{ data: Tag }>(`${TAGS_ENDPOINT}/${id}`, payload),
    onSuccess: () => {
      void qc.invalidateQueries({ queryKey: ["tags"] });
    },
  });
}

export function useDeleteTag() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (id: string) => apiDelete<void>(`${TAGS_ENDPOINT}/${id}`),
    onSuccess: () => {
      void qc.invalidateQueries({ queryKey: ["tags"] });
    },
  });
}

export function useAddBoardTag() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: ({ boardId, tagId }: { boardId: string; tagId: string }) =>
      apiPost<Tag[]>(`${BOARDS_ENDPOINT}/${boardId}/tags`, { tag_id: tagId }),
    onSuccess: (_data, variables) => {
      void qc.invalidateQueries({ queryKey: ["kanban", "boards"] });
      void qc.invalidateQueries({
        queryKey: ["kanban", "boards", variables.boardId],
      });
    },
  });
}

export function useRemoveBoardTag() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: ({ boardId, tagId }: { boardId: string; tagId: string }) =>
      apiDelete<void>(`${BOARDS_ENDPOINT}/${boardId}/tags/${tagId}`),
    onSuccess: (_data, variables) => {
      void qc.invalidateQueries({ queryKey: ["kanban", "boards"] });
      void qc.invalidateQueries({
        queryKey: ["kanban", "boards", variables.boardId],
      });
    },
  });
}

export function useAddTaskTag() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: ({
      boardId,
      taskId,
      tagId,
    }: {
      boardId: string;
      taskId: string;
      tagId: string;
    }) =>
      apiPost<Tag[]>(`${BOARDS_ENDPOINT}/${boardId}/tasks/${taskId}/tags`, {
        tag_id: tagId,
      }),
    onSuccess: (_data, variables) => {
      void qc.invalidateQueries({ queryKey: ["boards", variables.boardId] });
      void qc.invalidateQueries({
        queryKey: ["kanban", "boards", variables.boardId],
      });
      void qc.invalidateQueries({
        queryKey: [
          "kanban",
          "boards",
          variables.boardId,
          "tasks",
          variables.taskId,
        ],
      });
    },
  });
}

export function useRemoveTaskTag() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: ({
      boardId,
      taskId,
      tagId,
    }: {
      boardId: string;
      taskId: string;
      tagId: string;
    }) =>
      apiDelete<void>(
        `${BOARDS_ENDPOINT}/${boardId}/tasks/${taskId}/tags/${tagId}`,
      ),
    onSuccess: (_data, variables) => {
      void qc.invalidateQueries({ queryKey: ["boards", variables.boardId] });
      void qc.invalidateQueries({
        queryKey: ["kanban", "boards", variables.boardId],
      });
      void qc.invalidateQueries({
        queryKey: [
          "kanban",
          "boards",
          variables.boardId,
          "tasks",
          variables.taskId,
        ],
      });
    },
  });
}
