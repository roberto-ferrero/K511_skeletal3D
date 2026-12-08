import type { AxiosRequestConfig } from "axios";

import { apiGet } from "./client";

const ENDPOINT = "/api/v1/assets/metrics";

export type UploadVolume = {
  total_files: number;
  total_blobs: number;
  total_bytes: number;
};

export type StorageErrors = {
  last_24h: number;
  last_7d: number;
  last_30d: number;
};

export type OrphanReaper = {
  last_run_at: string | null;
  is_running: boolean;
  last_orphans_removed: number | null;
};

export type AssetsMetrics = {
  upload_volume: UploadVolume;
  storage_errors: StorageErrors;
  orphan_reaper: OrphanReaper;
};

export async function fetchAssetsMetrics(
  config?: AxiosRequestConfig,
): Promise<AssetsMetrics> {
  const res = await apiGet<{ data: AssetsMetrics }>(ENDPOINT, config);
  return res.data;
}
