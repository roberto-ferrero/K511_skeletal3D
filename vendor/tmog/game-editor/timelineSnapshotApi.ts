import { apiGet, apiPut } from "@shared/api/client";
import type { AxiosRequestConfig } from "axios";

import {
  InvalidTimelineSnapshotError,
  parseTimelineSnapshot,
  type TimelineSnapshot,
} from "./timelineSnapshot";

export type TimelinePersistenceError =
  | "load"
  | "save"
  | "conflict"
  | "invalid_snapshot"
  | "forbidden"
  | "too_large";

export type TimelineSnapshotMetadata = {
  revision: number;
  saved_at: string;
};

export interface TimelineSnapshotRepository {
  load(
    projectId: string,
    pageId: string,
  ): Promise<{
    snapshot: TimelineSnapshot;
    revision: number;
    saved_at: string;
  } | null>;
  save(
    snapshot: TimelineSnapshot,
    expectedRevision: number | null,
  ): Promise<TimelineSnapshotMetadata>;
}

function endpoint(projectId: string, pageId: string) {
  return `/api/v1/projects/${encodeURIComponent(projectId)}/pages/${encodeURIComponent(pageId)}/timeline`;
}

// A failed save must keep the editor and its draft alive, including on expired
// sessions or revoked permissions. The timeline displays those failures itself.
const config: AxiosRequestConfig & {
  skipAuthRedirect: boolean;
  skipForbiddenRedirect: boolean;
} = { skipAuthRedirect: true, skipForbiddenRedirect: true };

function responseError(error: unknown) {
  return (
    error as {
      response?: { status?: number; data?: { error?: { code?: string } } };
    }
  )?.response;
}

export function persistenceError(
  error: unknown,
  operation: "load" | "save",
): TimelinePersistenceError {
  if (error instanceof InvalidTimelineSnapshotError) return "invalid_snapshot";
  const response = responseError(error);
  if (response?.status === 401 || response?.status === 403) return "forbidden";
  if (response?.status === 409) return "conflict";
  if (response?.status === 413) return "too_large";
  return operation;
}

function metadata(data: TimelineSnapshotMetadata): TimelineSnapshotMetadata {
  if (
    !data ||
    !Number.isSafeInteger(data.revision) ||
    data.revision < 1 ||
    typeof data.saved_at !== "string"
  )
    throw new InvalidTimelineSnapshotError();
  return { revision: data.revision, saved_at: data.saved_at };
}

export const timelineSnapshotApi: TimelineSnapshotRepository = {
  async load(projectId, pageId) {
    try {
      const response = await apiGet<{
        data: TimelineSnapshotMetadata & {
          project_id: string;
          page_client_id: string;
          snapshot: unknown;
        };
      }>(endpoint(projectId, pageId), config);
      const data = response.data;
      if (data?.project_id !== projectId || data?.page_client_id !== pageId)
        throw new InvalidTimelineSnapshotError();
      return {
        ...metadata(data),
        snapshot: parseTimelineSnapshot(data.snapshot, projectId, pageId),
      };
    } catch (error) {
      const response = responseError(error);
      if (
        response?.status === 404 &&
        response.data?.error?.code === "timeline_snapshot_not_found"
      )
        return null;
      throw error;
    }
  },
  async save(snapshot, expectedRevision) {
    const response = await apiPut<{ data: TimelineSnapshotMetadata }>(
      endpoint(snapshot.projectId, snapshot.pageClientId),
      { snapshot, expected_revision: expectedRevision },
      config,
    );
    return metadata(response.data);
  },
};
