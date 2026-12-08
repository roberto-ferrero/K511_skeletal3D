import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";

import { apiDelete, apiGet, apiPatch, apiPost } from "./client";

export type ProjectSize = "16:9" | "9:16" | "4:3" | "1:1" | string;

export type ProjectSummary = {
  id: string;
  name: string;
  theme?: string | null;
  size?: ProjectSize | null;
  thumbnail_url?: string | null;
  updated_at?: string;
};

export type ProjectDetail = ProjectSummary & {
  description?: string | null;
  owner_id?: string | null;
  asset_ids?: string[];
};

export type CreateProjectPayload = {
  name: string;
  theme?: string;
  size?: ProjectSize;
  description?: string;
};

export type UpdateProjectPayload = Partial<CreateProjectPayload> & {
  id: string;
};

const PROJECTS_ENDPOINT = "/api/v1/projects";

export function useProjects() {
  return useQuery<ProjectSummary[]>({
    queryKey: ["projects"],
    queryFn: () => apiGet<ProjectSummary[]>(PROJECTS_ENDPOINT),
  });
}

export function useProject(id: string | undefined) {
  return useQuery<ProjectDetail>({
    queryKey: ["projects", id],
    queryFn: () => apiGet<ProjectDetail>(`${PROJECTS_ENDPOINT}/${id}`),
    enabled: Boolean(id),
  });
}

export function useCreateProject() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (payload: CreateProjectPayload) =>
      apiPost<ProjectDetail>(PROJECTS_ENDPOINT, { project: payload }),
    onSuccess: () => {
      void qc.invalidateQueries({ queryKey: ["projects"] });
    },
  });
}

export function useUpdateProject() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: ({ id, ...payload }: UpdateProjectPayload) =>
      apiPatch<ProjectDetail>(`${PROJECTS_ENDPOINT}/${id}`, {
        project: payload,
      }),
    onSuccess: (_data, variables) => {
      void qc.invalidateQueries({ queryKey: ["projects"] });
      void qc.invalidateQueries({ queryKey: ["projects", variables.id] });
    },
  });
}

export function useDeleteProject() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (id: string) => apiDelete<void>(`${PROJECTS_ENDPOINT}/${id}`),
    onSuccess: () => {
      void qc.invalidateQueries({ queryKey: ["projects"] });
    },
  });
}

export function useValidateStep() {
  return useMutation({
    mutationFn: ({ step, payload }: { step: string; payload: unknown }) =>
      apiPost<{ valid: boolean; errors?: Record<string, string[]> }>(
        `${PROJECTS_ENDPOINT}/validate/${step}`,
        payload,
      ),
  });
}

export function useUploadTempAssets() {
  return useMutation({
    mutationFn: (files: File[]) => {
      const form = new FormData();
      for (const file of files) form.append("files[]", file);
      return apiPost<{ ids: string[] }>(
        `${PROJECTS_ENDPOINT}/temp-assets`,
        form,
        {
          headers: { "Content-Type": "multipart/form-data" },
        },
      );
    },
  });
}

export function useTempAssets() {
  return useQuery<
    { id: string; filename: string; url: string; size: number }[]
  >({
    queryKey: ["projects", "temp-assets"],
    queryFn: () => apiGet(`${PROJECTS_ENDPOINT}/temp-assets`),
  });
}

export function useDeleteProjectAsset() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: ({
      projectId,
      assetId,
    }: {
      projectId: string;
      assetId: string;
    }) =>
      apiDelete<void>(`${PROJECTS_ENDPOINT}/${projectId}/assets/${assetId}`),
    onSuccess: (_data, variables) => {
      void qc.invalidateQueries({
        queryKey: ["projects", variables.projectId],
      });
    },
  });
}
