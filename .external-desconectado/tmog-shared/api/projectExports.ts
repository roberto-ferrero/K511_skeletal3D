import { useMutation, useQuery } from "@tanstack/react-query";

import { apiGet, apiPost } from "./client";

export type ExportJobSummary = {
  id: string;
  project_id: string | null;
  project_name: string | null;
  label: string | null;
  bundle_key: string | null;
  inserted_at: string;
  expires_at: string | null;
  warnings: string[];
};

export type ExportJobStatus = "pending" | "processing" | "completed" | "failed";

export type ProjectExportJob = {
  id: string;
  type: "export" | "import";
  status: ExportJobStatus;
  label?: string | null;
  bundle_url?: string | null;
  bundle_key?: string | null;
  project_id?: string | null;
  warnings: string[];
  expires_at?: string | null;
  error?: string | null;
};

export type ImportProjectPayload = {
  bundle_key: string;
  name?: string;
};

export function useListExportJobs(options?: { enabled?: boolean }) {
  return useQuery<ExportJobSummary[]>({
    queryKey: ["project-export-jobs"],
    queryFn: async () => {
      const res = await apiGet<{ data: ExportJobSummary[] }>(
        "/api/v1/project-export-jobs",
        { skipForbiddenRedirect: true },
      );
      return res.data;
    },
    staleTime: 30_000,
    enabled: options?.enabled ?? true,
  });
}

export function useUploadImportBundle() {
  return useMutation({
    mutationFn: async (file: File) => {
      const formData = new FormData();
      formData.append("bundle", file);
      const res = await apiPost<{ data: { bundle_key: string } }>(
        "/api/v1/project-imports/upload",
        formData,
      );
      return res.data;
    },
  });
}

export function useExportProject(projectId: string) {
  return useMutation({
    mutationFn: async ({ label }: { label?: string } = {}) => {
      const res = await apiPost<{ data: ProjectExportJob }>(
        `/api/v1/projects/${projectId}/export`,
        { label },
      );
      return res.data;
    },
  });
}

export function useImportProject() {
  return useMutation({
    mutationFn: async (payload: ImportProjectPayload) => {
      const res = await apiPost<{ data: ProjectExportJob }>(
        "/api/v1/project-imports",
        payload,
      );
      return res.data;
    },
  });
}

export function useProjectExportJob(
  jobId: string | null | undefined,
  options?: { enabled?: boolean },
) {
  const enabled = Boolean(jobId) && (options?.enabled ?? true);
  return useQuery<ProjectExportJob>({
    queryKey: ["project-export-jobs", jobId],
    queryFn: async () => {
      const res = await apiGet<{ data: ProjectExportJob }>(
        `/api/v1/project-export-jobs/${jobId}`,
      );
      return res.data;
    },
    enabled,
    refetchInterval: (query) => {
      const status = query.state.data?.status;
      if (status === "completed" || status === "failed") return false;
      return 3_000;
    },
    staleTime: 0,
  });
}
