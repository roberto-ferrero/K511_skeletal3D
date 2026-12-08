import { useMutation, useQuery } from "@tanstack/react-query";
import type { AxiosRequestConfig } from "axios";

import { apiClient, apiGet } from "./client";
import type { GroupSummary } from "./groups";
import type { UserSummary } from "./users";

const USERS_ENDPOINT = "/api/v1/accounts/users";
const GROUPS_ENDPOINT = "/api/v1/accounts/groups";

const optionalFilterRequest = {
  skipForbiddenRedirect: true,
} as AxiosRequestConfig;

const ANALYTICS_ENDPOINT = "/api/v1/erp/analytics";

export type AnalyticsBoardProgress = {
  board_id: string;
  board_title: string;
  total_tasks: number;
  completed_tasks: number;
  progress: number;
};

export type AnalyticsUserProgress = {
  user_id: string;
  user_name: string;
  boards: AnalyticsBoardProgress[];
  total_tasks: number;
  total_completed: number;
  global_progress: number;
};

export type AnalyticsReportMeta = {
  total_users: number;
  total_boards: number;
};

export type AnalyticsReportResponse = {
  data: AnalyticsUserProgress[];
  meta: AnalyticsReportMeta;
};

export type AnalyticsReportParams = {
  boardIds: string[];
  userIds?: string[];
  labelIds?: string[];
  groupIds?: string[];
  format?: "json" | "md";
};

export function buildAnalyticsQuery(params: AnalyticsReportParams): string {
  const search = new URLSearchParams();
  for (const id of params.boardIds) {
    search.append("board_ids[]", id);
  }
  for (const id of params.userIds ?? []) {
    search.append("user_ids[]", id);
  }
  for (const id of params.labelIds ?? []) {
    search.append("label_ids[]", id);
  }
  for (const id of params.groupIds ?? []) {
    search.append("group_ids[]", id);
  }
  if (params.format) {
    search.set("format", params.format);
  }
  const qs = search.toString();
  return qs ? `?${qs}` : "";
}

export async function fetchAnalyticsReport(
  params: AnalyticsReportParams,
): Promise<AnalyticsReportResponse> {
  const query = buildAnalyticsQuery({ ...params, format: "json" });
  return apiGet<AnalyticsReportResponse>(`${ANALYTICS_ENDPOINT}${query}`);
}

function filenameFromContentDisposition(header: string | undefined): string {
  if (!header)
    return `analytics-report-${new Date().toISOString().slice(0, 10)}.md`;
  const match = /filename="?([^";\n]+)"?/i.exec(header);
  return (
    match?.[1]?.trim() ??
    `analytics-report-${new Date().toISOString().slice(0, 10)}.md`
  );
}

export async function downloadAnalyticsMarkdown(
  params: AnalyticsReportParams,
): Promise<void> {
  const query = buildAnalyticsQuery({ ...params, format: "md" });
  const response = await apiClient.get<Blob>(`${ANALYTICS_ENDPOINT}${query}`, {
    responseType: "blob",
    headers: { Accept: "text/markdown" },
  });
  const disposition = response.headers["content-disposition"] as
    | string
    | undefined;
  const filename = filenameFromContentDisposition(disposition);
  const url = URL.createObjectURL(response.data);
  const anchor = document.createElement("a");
  anchor.href = url;
  anchor.download = filename;
  anchor.click();
  URL.revokeObjectURL(url);
}

export function useAnalyticsReport() {
  return useMutation({
    mutationFn: fetchAnalyticsReport,
  });
}

export function useAnalyticsMarkdownDownload() {
  return useMutation({
    mutationFn: downloadAnalyticsMarkdown,
  });
}

export function useAnalyticsFilterUsers() {
  return useQuery({
    queryKey: ["analytics", "filter-users"],
    retry: false,
    queryFn: async () => {
      const res = await apiGet<{ data: UserSummary[] }>(
        USERS_ENDPOINT,
        optionalFilterRequest,
      );
      return res.data;
    },
  });
}

export function useAnalyticsFilterGroups() {
  return useQuery({
    queryKey: ["analytics", "filter-groups"],
    retry: false,
    queryFn: async () => {
      const res = await apiGet<{ data: GroupSummary[] }>(
        GROUPS_ENDPOINT,
        optionalFilterRequest,
      );
      return res.data;
    },
  });
}
