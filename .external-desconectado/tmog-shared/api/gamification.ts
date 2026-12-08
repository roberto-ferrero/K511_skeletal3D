import { useQuery } from "@tanstack/react-query";

import type { PaginationMeta } from "./accountsAdmin";
import { apiGet } from "./client";

export type GamificationProfile = {
  total_points: number;
  erp_suspended_at: string | null;
};

export type GamificationLinkedNode = {
  type: string;
  asset_type?: string | null;
};

export type GamificationTask = {
  id: string;
  title: string;
  description?: string | null;
  state: string;
  difficulty: number | null;
  priority: number | null;
  due_date: string | null;
  column_progress?: number;
  board_id: string;
  inserted_at: string;
  updated_at: string;
  linked_node?: GamificationLinkedNode | null;
};

export type GamificationTasksParams = {
  page?: number;
  pageSize?: number;
  state?: "todo" | "in_progress" | "done";
};

function tasksQueryString(params: GamificationTasksParams = {}) {
  const search = new URLSearchParams();
  if (params.page) search.set("page[number]", String(params.page));
  if (params.pageSize) search.set("page[size]", String(params.pageSize));
  if (params.state) search.set("filter[state]", params.state);
  search.set("sort", "-inserted_at");
  const qs = search.toString();
  return qs ? `?${qs}` : "";
}

export async function fetchGamificationProfile() {
  const res = await apiGet<{
    data: { attributes: GamificationProfile };
  }>("/api/v1/gamification/profile");
  return res.data.attributes;
}

export async function fetchGamificationTasks(
  params: GamificationTasksParams = {},
) {
  return apiGet<{ data: GamificationTask[]; meta: PaginationMeta }>(
    `/api/v1/gamification/profile/tasks${tasksQueryString(params)}`,
  );
}

export function useGamificationProfile() {
  return useQuery({
    queryKey: ["gamification", "profile"],
    queryFn: fetchGamificationProfile,
  });
}

export function useGamificationTasks(params: GamificationTasksParams) {
  return useQuery({
    queryKey: ["gamification", "tasks", params],
    queryFn: () => fetchGamificationTasks(params),
  });
}
