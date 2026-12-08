import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { v4 as uuidv4 } from "uuid";

import { apiDelete, apiGet, apiPatch, apiPost } from "./client";
import type { Tag } from "./tags";

export type BoardTaskSection = { id: string; label: string };

export type BoardSummary = {
  id: string;
  title?: string;
  name: string;
  summary?: string | null;
  description?: string | null;
  tags?: Tag[];
  favorite?: boolean;
  owner_id?: string | null;
  require_task_parent?: boolean;
  task_sections?: BoardTaskSection[];
};

export type Substate = {
  id: string;
  board_id: string;
  name: string;
  parent_state?: "todo" | "in_progress" | "done";
  position: number;
  color?: string | null;
};

// Legacy alias: the frontend's "TaskList" model maps to "Substate" in the backend.
// TODO(frontend): rename ERP components to use Substate directly.
export type TaskList = Substate & { tasks?: Task[] };

export type Task = {
  id: string;
  client_id?: string;
  number?: number;
  board_id: string;
  substate_id?: string | null;
  title: string;
  description?: string | null;
  description_doc?: TaskDoc | null;
  position: number;
  state?: "todo" | "in_progress" | "done";
  type?: "task" | "epic";
  priority?: number | null;
  section?: string | null;
  difficulty?: number | null;
  due_date?: string | null;
  parent_id?: string | null;
  assignee_id?: string | null;
  assignee?: {
    id: string;
    name?: string | null;
    email?: string | null;
  } | null;
  substate?: {
    id: string;
    name: string;
    parent_state?: "todo" | "in_progress" | "done";
  } | null;
  depth?: number;
  task_type?: {
    id: string;
    slug: string;
    name: string;
    color: string | null;
    icon: string | null;
    level: number;
  } | null;
  tags?: Tag[];
  labels?: Tag[];
  linked_node?: {
    type: string;
    asset_type?: string | null;
  } | null;
  blocked_by?: Array<{
    id: string;
    title?: string | null;
    state?: string | null;
  }>;
  blocks?: Array<{ id: string; title?: string | null; state?: string | null }>;
};

export type BoardMember = {
  id: string;
  name?: string | null;
  email?: string | null;
};

export type TaskAttachment = {
  id: string;
  filename: string;
  content_type?: string;
  owner_type?: string;
  owner_id?: string;
  created_by_id?: string | null;
  inserted_at?: string;
};

export type TaskRelation = {
  id: string;
  source_id: string;
  target_id: string;
  relation_type?: {
    id: string;
    name: string;
    inverse_name?: string;
  } | null;
  source?: Pick<Task, "id" | "number" | "title" | "state"> | null;
  target?: Pick<Task, "id" | "number" | "title" | "state"> | null;
};

export type BoardRelationType = {
  id: string;
  name: string;
  inverse_name?: string;
};

export type TaskDoc = {
  type: string;
  content?: TaskDoc[];
  attrs?: Record<string, unknown>;
  text?: string;
} | null;

export type TaskComment = {
  id: string;
  content: string;
  content_doc?: TaskDoc;
  task_id: string;
  author_id?: string | null;
  author_type?: string;
  author?: {
    id: string;
    name?: string | null;
    email?: string | null;
  } | null;
  inserted_at?: string;
  updated_at?: string;
};

export type BoardDetail = BoardSummary & {
  substates: Substate[];
  tasks: Task[];
  // Legacy alias: the ERP UI still consumes `task_lists`. Until the UI model is
  // renamed, this is hydrated from substates+tasks (see `useBoard`).
  task_lists?: TaskList[];
};

const BOARDS_ENDPOINT = "/api/v1/erp/boards";

type BoardApi = Omit<BoardSummary, "name" | "description"> & {
  name?: string;
  description?: string | null;
  title?: string;
  summary?: string | null;
};

function normalizeBoard<T extends BoardApi>(board: T): T & BoardSummary {
  return {
    ...board,
    name: board.name ?? board.title ?? "",
    description: board.description ?? board.summary ?? null,
  };
}

function hydrateTaskLists(substates: Substate[], tasks: Task[]): TaskList[] {
  return [...substates]
    .sort((a, b) => a.position - b.position)
    .map((substate) => ({
      ...substate,
      tasks: tasks
        .filter((task) => task.substate_id === substate.id)
        .sort((a, b) => a.position - b.position),
    }));
}

async function fetchAllBoardTasks(
  boardId: string,
  extra?: Record<string, string>,
) {
  const tasks: Task[] = [];
  let page = 1;
  let hasNext = true;
  while (hasNext && page <= 50) {
    const params = new URLSearchParams({
      "page[number]": String(page),
      "page[size]": "100",
      ...extra,
    });
    const res = await apiGet<{ data: Task[]; meta?: PaginatedMeta }>(
      `${BOARDS_ENDPOINT}/${boardId}/tasks?${params.toString()}`,
    );
    tasks.push(...res.data);
    hasNext = Boolean(res.meta?.has_next_page);
    page += 1;
  }
  return tasks;
}

export function useBoards(options?: { enabled?: boolean }) {
  return useQuery<BoardSummary[]>({
    queryKey: ["kanban", "boards"],
    queryFn: async () => {
      const res = await apiGet<{ data: BoardApi[] }>(BOARDS_ENDPOINT);
      return res.data.map(normalizeBoard);
    },
    enabled: options?.enabled ?? true,
  });
}

export function useBoard(id: string | undefined) {
  return useQuery<BoardDetail>({
    queryKey: ["kanban", "boards", id],
    queryFn: async () => {
      const res = await apiGet<{ data: BoardApi & BoardDetail }>(
        `${BOARDS_ENDPOINT}/${id}`,
      );
      const [substatesRes, tasks] = await Promise.all([
        apiGet<{ data: Substate[] }>(`${BOARDS_ENDPOINT}/${id}/substates`),
        fetchAllBoardTasks(id!),
      ]);
      const substates = substatesRes.data;
      const hydrated = {
        ...normalizeBoard(res.data),
        substates,
        tasks,
        task_lists: hydrateTaskLists(substates, tasks),
      };
      return hydrated;
    },
    enabled: Boolean(id),
  });
}

export function useCreateBoard() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (payload: { name: string; description?: string }) =>
      apiPost<BoardDetail>(BOARDS_ENDPOINT, {
        board: {
          title: payload.name,
          summary: payload.description,
          client_id: uuidv4(),
        },
      }),
    onSuccess: () => {
      void qc.invalidateQueries({ queryKey: ["kanban", "boards"] });
    },
  });
}

export function useUpdateBoard() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: ({
      id,
      ...payload
    }: {
      id: string;
      name?: string;
      description?: string;
      require_task_parent?: boolean;
      task_sections?: BoardTaskSection[];
    }) =>
      apiPatch<BoardDetail>(`${BOARDS_ENDPOINT}/${id}`, {
        board: {
          title: payload.name,
          summary: payload.description,
          require_task_parent: payload.require_task_parent,
          task_sections: payload.task_sections,
        },
      }),
    onSuccess: (_data, variables) => {
      void qc.invalidateQueries({ queryKey: ["kanban", "boards"] });
      void qc.invalidateQueries({
        queryKey: ["kanban", "boards", variables.id],
      });
      if (variables.task_sections !== undefined) {
        void qc.invalidateQueries({ queryKey: ["helpdesk", "context"] });
      }
    },
  });
}

export function useDeleteBoard() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (id: string) => apiDelete<void>(`${BOARDS_ENDPOINT}/${id}`),
    onSuccess: () => {
      void qc.invalidateQueries({ queryKey: ["kanban", "boards"] });
    },
  });
}

export function useFavoriteBoard() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: ({ id, favorite }: { id: string; favorite: boolean }) =>
      favorite
        ? apiPost<void>(`${BOARDS_ENDPOINT}/${id}/favorite`)
        : apiDelete<void>(`${BOARDS_ENDPOINT}/${id}/favorite`),
    onSuccess: () => {
      void qc.invalidateQueries({ queryKey: ["kanban", "boards"] });
    },
  });
}

// Substates (kanban columns) — replace the legacy "task_list" concept
export function useCreateSubstate() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async ({
      boardId,
      name,
      position,
      parent_state: parentState,
      color,
    }: {
      boardId: string;
      name: string;
      position?: number;
      parent_state: "todo" | "in_progress" | "done";
      color?: string | null;
    }) => {
      const payload = {
        substate: {
          name,
          parent_state: parentState,
          position,
          color: color || undefined,
        },
      };
      return apiPost<Substate>(
        `${BOARDS_ENDPOINT}/${boardId}/substates`,
        payload,
      );
    },
    onSuccess: (_data, variables) => {
      void qc.invalidateQueries({
        queryKey: ["kanban", "boards", variables.boardId],
      });
    },
  });
}

export function useUpdateSubstate() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: ({
      id,
      boardId,
      ...payload
    }: {
      id: string;
      boardId: string;
      name?: string;
      position?: number;
      color?: string | null;
      parent_state?: "todo" | "in_progress" | "done";
    }) =>
      apiPatch<Substate>(`${BOARDS_ENDPOINT}/${boardId}/substates/${id}`, {
        substate: payload,
      }),
    onSuccess: (_data, variables) => {
      void qc.invalidateQueries({
        queryKey: ["kanban", "boards", variables.boardId],
      });
    },
  });
}

export function useDeleteSubstate() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: ({ id, boardId }: { id: string; boardId: string }) =>
      apiDelete<void>(`${BOARDS_ENDPOINT}/${boardId}/substates/${id}`),
    onSuccess: (_data, variables) => {
      void qc.invalidateQueries({
        queryKey: ["kanban", "boards", variables.boardId],
      });
    },
  });
}

// Tasks: in the backend they live flat under the board (not nested under task_list).
// The legacy `taskListId` maps to `substate_id` to keep compatibility with the
// existing ERP components until they are renamed.
export function useCreateTask() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async ({
      boardId,
      taskListId,
      substate_id,
      parent_state,
      state,
      ...payload
    }: {
      boardId: string;
      taskListId?: string;
      title: string;
      description?: string;
      description_doc?: TaskDoc;
      substate_id?: string;
      parent_state?: "in_progress" | "done";
      state?: "todo" | "in_progress" | "done";
      position?: number;
      assignee_id?: string | null;
      parent_id?: string | null;
    }) => {
      const resolvedSubstateId = substate_id ?? taskListId;
      const taskPayload = {
        ...payload,
        client_id: crypto.randomUUID(),
        ...(resolvedSubstateId
          ? {
              substate_id: resolvedSubstateId,
              state: state ?? parent_state ?? "in_progress",
            }
          : { state: state ?? "todo" }),
      };
      return apiPost<Task>(`${BOARDS_ENDPOINT}/${boardId}/tasks`, {
        task: taskPayload,
      });
    },
    onSuccess: (_data, variables) => {
      void qc.invalidateQueries({
        queryKey: ["kanban", "boards", variables.boardId],
      });
    },
  });
}

export function useUpdateTask() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: ({
      id,
      boardId,
      taskListId,
      substate_id,
      ...payload
    }: {
      id: string;
      boardId: string;
      taskListId?: string;
      title?: string;
      description?: string | null;
      description_doc?: TaskDoc;
      position?: number;
      substate_id?: string | null;
      state?: "todo" | "in_progress" | "done";
      type?: "task" | "epic";
      priority?: number | null;
      difficulty?: number | null;
      due_date?: string | null;
      assignee_id?: string | null;
      parent_id?: string | null;
    }) => {
      const taskPayload: Record<string, unknown> = {};
      for (const [key, value] of Object.entries(payload)) {
        if (value !== undefined) taskPayload[key] = value;
      }
      if (substate_id !== undefined || taskListId !== undefined) {
        taskPayload.substate_id = substate_id ?? taskListId ?? null;
      }
      return apiPatch<Task>(`${BOARDS_ENDPOINT}/${boardId}/tasks/${id}`, {
        task: taskPayload,
      });
    },
    onSuccess: (_data, variables) => {
      void qc.invalidateQueries({
        queryKey: ["kanban", "boards", variables.boardId],
      });
      void qc.invalidateQueries({
        queryKey: [
          "kanban",
          "boards",
          variables.boardId,
          "tasks",
          variables.id,
        ],
      });
    },
  });
}

export async function fetchBoardSubstates(boardId: string) {
  const res = await apiGet<{ data: Substate[] }>(
    `${BOARDS_ENDPOINT}/${boardId}/substates`,
  );
  return res.data;
}

export async function moveTaskToWipColumn({
  boardId,
  taskId,
  substateId,
}: {
  boardId: string;
  taskId: string;
  substateId: string;
}) {
  return apiPatch<Task>(`${BOARDS_ENDPOINT}/${boardId}/tasks/${taskId}`, {
    task: {
      state: "in_progress",
      substate_id: substateId,
      position: 0,
    },
  });
}

export function useDeleteTask() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: ({
      id,
      boardId,
    }: {
      id: string;
      boardId: string;
      taskListId?: string;
    }) => apiDelete<void>(`${BOARDS_ENDPOINT}/${boardId}/tasks/${id}`),
    onSuccess: (_data, variables) => {
      void qc.invalidateQueries({
        queryKey: ["kanban", "boards", variables.boardId],
      });
    },
  });
}

// Legacy aliases (ver TaskList arriba).
export const useCreateTaskList = useCreateSubstate;
export const useUpdateTaskList = useUpdateSubstate;
export const useDeleteTaskList = useDeleteSubstate;

export function useReorderTask() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: ({
      id,
      boardId,
      ...payload
    }: {
      id: string;
      boardId: string;
      position: number;
      substate_id?: string;
    }) =>
      apiPatch<Task>(
        `${BOARDS_ENDPOINT}/${boardId}/tasks/${id}/reorder`,
        payload,
      ),
    onSuccess: (_data, variables) => {
      void qc.invalidateQueries({
        queryKey: ["kanban", "boards", variables.boardId],
      });
    },
  });
}

export function useTaskComments(
  boardId?: string,
  taskId?: string,
  enabled = true,
) {
  return useQuery<TaskComment[]>({
    queryKey: ["kanban", "boards", boardId, "tasks", taskId, "comments"],
    queryFn: async () => {
      const res = await apiGet<{ data: TaskComment[] }>(
        `${BOARDS_ENDPOINT}/${boardId}/tasks/${taskId}/comments`,
      );
      return res.data;
    },
    enabled: enabled && Boolean(boardId && taskId),
  });
}

export function useCreateTaskComment() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: ({
      boardId,
      taskId,
      content,
      content_doc,
    }: {
      boardId: string;
      taskId: string;
      content: string;
      content_doc?: TaskDoc;
    }) =>
      apiPost<{ data: TaskComment }>(
        `${BOARDS_ENDPOINT}/${boardId}/tasks/${taskId}/comments`,
        { comment: { content, content_doc: content_doc ?? null } },
      ),
    onSuccess: (_data, variables) => {
      void qc.invalidateQueries({
        queryKey: [
          "kanban",
          "boards",
          variables.boardId,
          "tasks",
          variables.taskId,
          "comments",
        ],
      });
    },
  });
}

export function useTask(boardId?: string, taskId?: string, enabled = true) {
  return useQuery<Task>({
    queryKey: ["kanban", "boards", boardId, "tasks", taskId],
    queryFn: async () => {
      const res = await apiGet<{ data: Task }>(
        `${BOARDS_ENDPOINT}/${boardId}/tasks/${taskId}`,
      );
      return res.data;
    },
    enabled: enabled && Boolean(boardId && taskId),
  });
}

export function useBoardMembers(boardId?: string, enabled = true) {
  return useQuery<BoardMember[]>({
    queryKey: ["kanban", "boards", boardId, "members"],
    queryFn: async () => {
      const res = await apiGet<{ data: BoardMember[] }>(
        `${BOARDS_ENDPOINT}/${boardId}/members`,
      );
      return res.data;
    },
    enabled: enabled && Boolean(boardId),
  });
}

export function useBoardRelationTypes(boardId?: string, enabled = true) {
  return useQuery<BoardRelationType[]>({
    queryKey: ["kanban", "boards", boardId, "relation-types"],
    queryFn: async () => {
      const res = await apiGet<{ data: BoardRelationType[] }>(
        `${BOARDS_ENDPOINT}/${boardId}/relation-types`,
      );
      return res.data;
    },
    enabled: enabled && Boolean(boardId),
  });
}

export function useTaskAttachments(
  boardId?: string,
  taskId?: string,
  enabled = true,
) {
  return useQuery<TaskAttachment[]>({
    queryKey: ["kanban", "boards", boardId, "tasks", taskId, "attachments"],
    queryFn: async () => {
      const res = await apiGet<{ data: TaskAttachment[] }>(
        `${BOARDS_ENDPOINT}/${boardId}/tasks/${taskId}/attachments`,
      );
      return res.data;
    },
    enabled: enabled && Boolean(boardId && taskId),
  });
}

export function useUploadTaskAttachment() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: ({
      boardId,
      taskId,
      file,
    }: {
      boardId: string;
      taskId: string;
      file: File;
    }) => {
      const form = new FormData();
      form.append("file", file);
      return apiPost<{ data: TaskAttachment }>(
        `${BOARDS_ENDPOINT}/${boardId}/tasks/${taskId}/attachments`,
        form,
        { headers: { "Content-Type": "multipart/form-data" } },
      );
    },
    onSuccess: (_data, variables) => {
      void qc.invalidateQueries({
        queryKey: [
          "kanban",
          "boards",
          variables.boardId,
          "tasks",
          variables.taskId,
          "attachments",
        ],
      });
    },
  });
}

export function useDeleteTaskAttachment() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: ({
      boardId,
      taskId,
      attachmentId,
    }: {
      boardId: string;
      taskId: string;
      attachmentId: string;
    }) =>
      apiDelete<void>(
        `${BOARDS_ENDPOINT}/${boardId}/tasks/${taskId}/attachments/${attachmentId}`,
      ),
    onSuccess: (_data, variables) => {
      void qc.invalidateQueries({
        queryKey: [
          "kanban",
          "boards",
          variables.boardId,
          "tasks",
          variables.taskId,
          "attachments",
        ],
      });
    },
  });
}

export async function fetchTaskAttachmentUrl(
  boardId: string,
  taskId: string,
  attachmentId: string,
) {
  const res = await apiGet<{ data: { url: string } }>(
    `${BOARDS_ENDPOINT}/${boardId}/tasks/${taskId}/attachments/${attachmentId}`,
  );
  return res.data.url;
}

export function useTaskRelations(
  boardId?: string,
  taskId?: string,
  enabled = true,
) {
  return useQuery<TaskRelation[]>({
    queryKey: ["kanban", "boards", boardId, "tasks", taskId, "relations"],
    queryFn: async () => {
      const res = await apiGet<{ data: TaskRelation[] }>(
        `${BOARDS_ENDPOINT}/${boardId}/tasks/${taskId}/relations`,
      );
      return res.data;
    },
    enabled: enabled && Boolean(boardId && taskId),
  });
}

export function useCreateTaskRelation() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: ({
      boardId,
      taskId,
      relationTypeId,
      targetNumber,
      targetId,
    }: {
      boardId: string;
      taskId: string;
      relationTypeId: string;
      targetNumber?: number;
      targetId?: string;
    }) =>
      apiPost<{ data: TaskRelation }>(
        `${BOARDS_ENDPOINT}/${boardId}/tasks/${taskId}/relations`,
        {
          relation: {
            relation_type_id: relationTypeId,
            ...(targetId
              ? { target_id: targetId }
              : { target_number: targetNumber }),
          },
        },
      ),
    onSuccess: (_data, variables) => {
      void qc.invalidateQueries({
        queryKey: [
          "kanban",
          "boards",
          variables.boardId,
          "tasks",
          variables.taskId,
          "relations",
        ],
      });
    },
  });
}

export function useDeleteTaskRelation() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: ({
      boardId,
      taskId,
      relationId,
    }: {
      boardId: string;
      taskId: string;
      relationId: string;
    }) =>
      apiDelete<void>(
        `${BOARDS_ENDPOINT}/${boardId}/tasks/${taskId}/relations/${relationId}`,
      ),
    onSuccess: (_data, variables) => {
      void qc.invalidateQueries({
        queryKey: [
          "kanban",
          "boards",
          variables.boardId,
          "tasks",
          variables.taskId,
          "relations",
        ],
      });
    },
  });
}

export function useCommentAttachments(
  boardId?: string,
  taskId?: string,
  commentId?: string,
  enabled = true,
) {
  return useQuery<TaskAttachment[]>({
    queryKey: [
      "kanban",
      "boards",
      boardId,
      "tasks",
      taskId,
      "comments",
      commentId,
      "attachments",
    ],
    queryFn: async () => {
      const res = await apiGet<{ data: TaskAttachment[] }>(
        `${BOARDS_ENDPOINT}/${boardId}/tasks/${taskId}/comments/${commentId}/attachments`,
      );
      return res.data;
    },
    enabled: enabled && Boolean(boardId && taskId && commentId),
  });
}

export function useUploadCommentAttachment() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: ({
      boardId,
      taskId,
      commentId,
      file,
    }: {
      boardId: string;
      taskId: string;
      commentId: string;
      file: File;
    }) => {
      const form = new FormData();
      form.append("file", file);
      return apiPost<{ data: TaskAttachment }>(
        `${BOARDS_ENDPOINT}/${boardId}/tasks/${taskId}/comments/${commentId}/attachments`,
        form,
        { headers: { "Content-Type": "multipart/form-data" } },
      );
    },
    onSuccess: (_data, variables) => {
      void qc.invalidateQueries({
        queryKey: [
          "kanban",
          "boards",
          variables.boardId,
          "tasks",
          variables.taskId,
          "comments",
          variables.commentId,
          "attachments",
        ],
      });
    },
  });
}

export function useDeleteCommentAttachment() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: ({
      boardId,
      taskId,
      commentId,
      attachmentId,
    }: {
      boardId: string;
      taskId: string;
      commentId: string;
      attachmentId: string;
    }) =>
      apiDelete<void>(
        `${BOARDS_ENDPOINT}/${boardId}/tasks/${taskId}/comments/${commentId}/attachments/${attachmentId}`,
      ),
    onSuccess: (_data, variables) => {
      void qc.invalidateQueries({
        queryKey: [
          "kanban",
          "boards",
          variables.boardId,
          "tasks",
          variables.taskId,
          "comments",
          variables.commentId,
          "attachments",
        ],
      });
    },
  });
}

export async function fetchCommentAttachmentUrl(
  boardId: string,
  taskId: string,
  commentId: string,
  attachmentId: string,
) {
  const res = await apiGet<{ data: { url: string } }>(
    `${BOARDS_ENDPOINT}/${boardId}/tasks/${taskId}/comments/${commentId}/attachments/${attachmentId}`,
  );
  return res.data.url;
}

export function useAddBoardMember() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: ({ boardId, userId }: { boardId: string; userId: string }) =>
      apiPost<{ data: BoardMember }>(`${BOARDS_ENDPOINT}/${boardId}/members`, {
        user_id: userId,
      }),
    onSuccess: (_data, variables) => {
      void qc.invalidateQueries({
        queryKey: ["kanban", "boards", variables.boardId, "members"],
      });
    },
  });
}

export function useInviteBoardMember() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: ({ boardId, email }: { boardId: string; email: string }) =>
      apiPost<{ data: BoardMember }>(
        `${BOARDS_ENDPOINT}/${boardId}/members/invite`,
        { email },
      ),
    onSuccess: (_data, variables) => {
      void qc.invalidateQueries({
        queryKey: ["kanban", "boards", variables.boardId, "members"],
      });
    },
  });
}

export function useRemoveBoardMember() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: ({ boardId, userId }: { boardId: string; userId: string }) =>
      apiDelete<void>(`${BOARDS_ENDPOINT}/${boardId}/members/${userId}`),
    onSuccess: (_data, variables) => {
      void qc.invalidateQueries({
        queryKey: ["kanban", "boards", variables.boardId, "members"],
      });
    },
  });
}

export function useUpdateTaskComment() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: ({
      boardId,
      taskId,
      commentId,
      content,
      content_doc,
    }: {
      boardId: string;
      taskId: string;
      commentId: string;
      content: string;
      content_doc?: TaskDoc;
    }) =>
      apiPatch<{ data: TaskComment }>(
        `${BOARDS_ENDPOINT}/${boardId}/tasks/${taskId}/comments/${commentId}`,
        { comment: { content, content_doc: content_doc ?? null } },
      ),
    onSuccess: (_data, variables) => {
      void qc.invalidateQueries({
        queryKey: [
          "kanban",
          "boards",
          variables.boardId,
          "tasks",
          variables.taskId,
          "comments",
        ],
      });
    },
  });
}

export function useDeleteTaskComment() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: ({
      boardId,
      taskId,
      commentId,
    }: {
      boardId: string;
      taskId: string;
      commentId: string;
    }) =>
      apiDelete<void>(
        `${BOARDS_ENDPOINT}/${boardId}/tasks/${taskId}/comments/${commentId}`,
      ),
    onSuccess: (_data, variables) => {
      void qc.invalidateQueries({
        queryKey: [
          "kanban",
          "boards",
          variables.boardId,
          "tasks",
          variables.taskId,
          "comments",
        ],
      });
    },
  });
}

export type Sprint = {
  id: string;
  board_id: string;
  name: string;
  description?: string | null;
  start_date?: string | null;
  end_date?: string | null;
  status?: string;
  activated_at?: string | null;
  inserted_at?: string;
  updated_at?: string;
  tasks?: Array<{
    id: string;
    title: string;
    state?: string;
    number?: number;
    due_date?: string | null;
    assignee?: {
      id: string;
      name?: string | null;
      email?: string | null;
    } | null;
  }>;
};

export type BurndownData = {
  sprint_id?: string;
  initial_total?: number;
  start_date?: string | null;
  end_date?: string | null;
  activated_at?: string | null;
  dates?: string[];
  ideal?: number[];
  actual?: Array<number | null>;
  [key: string]: unknown;
};

export function useSprints(boardId?: string) {
  return useQuery<Sprint[]>({
    queryKey: ["kanban", "boards", boardId, "sprints"],
    queryFn: async () => {
      const res = await apiGet<{ data: Sprint[] }>(
        `${BOARDS_ENDPOINT}/${boardId}/sprints`,
      );
      return res.data;
    },
    enabled: Boolean(boardId),
  });
}

export function useSprint(boardId?: string, sprintId?: string, enabled = true) {
  return useQuery<Sprint>({
    queryKey: ["kanban", "boards", boardId, "sprints", sprintId],
    queryFn: async () => {
      const res = await apiGet<{ data: Sprint }>(
        `${BOARDS_ENDPOINT}/${boardId}/sprints/${sprintId}`,
      );
      return res.data;
    },
    enabled: enabled && Boolean(boardId && sprintId),
  });
}

export function useCreateSprint() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: ({
      boardId,
      ...payload
    }: {
      boardId: string;
      name: string;
      description?: string | null;
      start_date?: string | null;
      end_date?: string | null;
    }) =>
      apiPost<{ data: Sprint }>(`${BOARDS_ENDPOINT}/${boardId}/sprints`, {
        sprint: payload,
      }),
    onSuccess: (_data, variables) => {
      void qc.invalidateQueries({
        queryKey: ["kanban", "boards", variables.boardId, "sprints"],
      });
    },
  });
}

export function useUpdateSprint() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: ({
      boardId,
      sprintId,
      ...payload
    }: {
      boardId: string;
      sprintId: string;
      name?: string;
      description?: string | null;
      start_date?: string | null;
      end_date?: string | null;
    }) =>
      apiPatch<{ data: Sprint }>(
        `${BOARDS_ENDPOINT}/${boardId}/sprints/${sprintId}`,
        { sprint: payload },
      ),
    onSuccess: (_data, variables) => {
      void qc.invalidateQueries({
        queryKey: ["kanban", "boards", variables.boardId, "sprints"],
      });
      void qc.invalidateQueries({
        queryKey: [
          "kanban",
          "boards",
          variables.boardId,
          "sprints",
          variables.sprintId,
        ],
      });
    },
  });
}

export function useDeleteSprint() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: ({
      boardId,
      sprintId,
    }: {
      boardId: string;
      sprintId: string;
    }) => apiDelete<void>(`${BOARDS_ENDPOINT}/${boardId}/sprints/${sprintId}`),
    onSuccess: (_data, variables) => {
      void qc.invalidateQueries({
        queryKey: ["kanban", "boards", variables.boardId, "sprints"],
      });
    },
  });
}

export function useActivateSprint() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: ({
      boardId,
      sprintId,
    }: {
      boardId: string;
      sprintId: string;
    }) =>
      apiPost<{ data: Sprint }>(
        `${BOARDS_ENDPOINT}/${boardId}/sprints/${sprintId}/activate`,
      ),
    onSuccess: (_data, variables) => {
      void qc.invalidateQueries({
        queryKey: ["kanban", "boards", variables.boardId, "sprints"],
      });
    },
  });
}

export function useCompleteSprint() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: ({
      boardId,
      sprintId,
    }: {
      boardId: string;
      sprintId: string;
    }) =>
      apiPost<{ data: Sprint }>(
        `${BOARDS_ENDPOINT}/${boardId}/sprints/${sprintId}/complete`,
      ),
    onSuccess: (_data, variables) => {
      void qc.invalidateQueries({
        queryKey: ["kanban", "boards", variables.boardId, "sprints"],
      });
    },
  });
}

export function useSprintBurndown(boardId?: string, sprintId?: string) {
  return useQuery<BurndownData>({
    queryKey: ["kanban", "boards", boardId, "sprints", sprintId, "burndown"],
    queryFn: () =>
      apiGet<BurndownData>(
        `${BOARDS_ENDPOINT}/${boardId}/sprints/${sprintId}/burndown`,
      ),
    enabled: Boolean(boardId && sprintId),
  });
}

export function useBoardTaskBlockers(boardId?: string, enabled = true) {
  return useQuery<Task[]>({
    queryKey: ["kanban", "boards", boardId, "tasks", "blocking"],
    queryFn: () => fetchAllBoardTasks(boardId!, { include: "blocking" }),
    enabled: enabled && Boolean(boardId),
  });
}

export function useAddTaskToSprint() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: ({
      boardId,
      sprintId,
      taskId,
    }: {
      boardId: string;
      sprintId: string;
      taskId: string;
    }) =>
      apiPost<void>(`${BOARDS_ENDPOINT}/${boardId}/sprints/${sprintId}/tasks`, {
        task_id: taskId,
      }),
    onSuccess: (_data, variables) => {
      void qc.invalidateQueries({
        queryKey: ["kanban", "boards", variables.boardId, "sprints"],
      });
      void qc.invalidateQueries({
        queryKey: [
          "kanban",
          "boards",
          variables.boardId,
          "sprints",
          variables.sprintId,
        ],
      });
      void qc.invalidateQueries({
        queryKey: [
          "kanban",
          "boards",
          variables.boardId,
          "sprints",
          variables.sprintId,
          "burndown",
        ],
      });
    },
  });
}

export function useRemoveTaskFromSprint() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: ({
      boardId,
      sprintId,
      taskId,
    }: {
      boardId: string;
      sprintId: string;
      taskId: string;
    }) =>
      apiDelete<void>(
        `${BOARDS_ENDPOINT}/${boardId}/sprints/${sprintId}/tasks/${taskId}`,
      ),
    onSuccess: (_data, variables) => {
      void qc.invalidateQueries({
        queryKey: ["kanban", "boards", variables.boardId, "sprints"],
      });
      void qc.invalidateQueries({
        queryKey: [
          "kanban",
          "boards",
          variables.boardId,
          "sprints",
          variables.sprintId,
        ],
      });
      void qc.invalidateQueries({
        queryKey: [
          "kanban",
          "boards",
          variables.boardId,
          "sprints",
          variables.sprintId,
          "burndown",
        ],
      });
    },
  });
}

export type BoardTaskType = {
  id: string;
  slug: string;
  name: string;
  level: number;
  color: string | null;
  icon: string | null;
};

export function useTaskTypes(boardId?: string, enabled = true) {
  return useQuery<BoardTaskType[]>({
    queryKey: ["kanban", "boards", boardId, "task-types"],
    queryFn: async () => {
      const res = await apiGet<{ data: BoardTaskType[] }>(
        `${BOARDS_ENDPOINT}/${boardId}/task-types`,
      );
      return res.data;
    },
    enabled: enabled && Boolean(boardId),
  });
}

export type GanttDependency = {
  source_id: string;
  target_id: string;
  relation_type?: string;
};

export type GanttTask = {
  id: string;
  number?: number;
  title: string;
  state: "todo" | "in_progress" | "done";
  type?: "task" | "epic";
  priority?: number | null;
  start_date?: string | null;
  effective_start_date?: string | null;
  due_date?: string | null;
  parent_id?: string | null;
  assignee_id?: string | null;
  assignee?: { id: string; name?: string | null; email?: string | null } | null;
  labels?: Tag[];
  dependencies?: GanttDependency[];
};

export type TimelineTask = {
  id: string;
  client_id?: string;
  number?: number;
  title: string;
  state?: "todo" | "in_progress" | "done";
  type?: "task" | "epic";
  priority?: number | null;
  due_date?: string | null;
  assignee_id?: string | null;
  assignee?: { id: string; name?: string | null; email?: string | null } | null;
};

type PaginatedMeta = {
  current_page: number;
  total_pages: number;
  total_count: number;
  per_page: number;
  has_next_page: boolean;
  has_previous_page: boolean;
};

export function useBoardGantt(boardId?: string, page = 1) {
  return useQuery<{ data: GanttTask[]; meta: PaginatedMeta }>({
    queryKey: ["kanban", "boards", boardId, "gantt", page],
    queryFn: () => {
      const params = new URLSearchParams({
        "page[number]": String(page),
        "page[size]": "100",
      });
      return apiGet<{ data: GanttTask[]; meta: PaginatedMeta }>(
        `${BOARDS_ENDPOINT}/${boardId}/gantt?${params.toString()}`,
      );
    },
    enabled: Boolean(boardId),
  });
}

export function useBoardTaskTimeline(
  boardId?: string,
  from?: string,
  to?: string,
) {
  return useQuery<TimelineTask[]>({
    queryKey: ["kanban", "boards", boardId, "timeline", from, to],
    queryFn: async () => {
      const res = await apiGet<{ data: TimelineTask[] }>(
        `${BOARDS_ENDPOINT}/${boardId}/tasks/timeline?from=${encodeURIComponent(from ?? "")}&to=${encodeURIComponent(to ?? "")}`,
      );
      return res.data;
    },
    enabled: Boolean(boardId && from && to),
  });
}
