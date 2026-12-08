import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import type { AxiosRequestConfig } from "axios";

import { apiGet, apiPatch, apiPost } from "./client";

export type RasterPresetFormat = "webp" | "png";

export type RasterPreset = {
  id: string;
  key: string;
  label?: string | null;
  max_edge: number | null;
  format: RasterPresetFormat;
  position: number;
  enabled: boolean;
  inserted_at?: string;
  updated_at?: string;
};

export type CreateRasterPresetPayload = {
  key: string;
  format: RasterPresetFormat;
  max_edge?: number | null;
  position?: number;
  enabled?: boolean;
};

export type UpdateRasterPresetPayload = {
  max_edge?: number | null;
  format?: RasterPresetFormat;
  position?: number;
  enabled?: boolean;
};

const ENDPOINT = "/api/v1/cms/raster-presets";
const SKIP_FORBIDDEN = { skipForbiddenRedirect: true } as AxiosRequestConfig;

export async function fetchRasterPresets() {
  return apiGet<{ data: RasterPreset[]; meta?: { total: number } }>(
    ENDPOINT,
    SKIP_FORBIDDEN,
  );
}

export function useRasterPresets(options?: { enabled?: boolean }) {
  return useQuery({
    queryKey: ["cms", "raster-presets"],
    queryFn: fetchRasterPresets,
    enabled: options?.enabled ?? true,
  });
}

export function useCreateRasterPreset() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (payload: CreateRasterPresetPayload) =>
      apiPost<{ data: RasterPreset }>(ENDPOINT, payload, SKIP_FORBIDDEN),
    onSuccess: () => {
      void qc.invalidateQueries({ queryKey: ["cms", "raster-presets"] });
    },
  });
}

export function useUpdateRasterPreset() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: ({
      id,
      ...payload
    }: UpdateRasterPresetPayload & { id: string }) =>
      apiPatch<{ data: RasterPreset }>(
        `${ENDPOINT}/${id}`,
        payload,
        SKIP_FORBIDDEN,
      ),
    onSuccess: () => {
      void qc.invalidateQueries({ queryKey: ["cms", "raster-presets"] });
    },
  });
}
