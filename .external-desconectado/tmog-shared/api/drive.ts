import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";

import type { DocumentImportJob } from "../types/document";

import { apiDelete, apiGet, apiPatch, apiPost, apiPut } from "./client";
import type { PaginationMeta } from "./accountsAdmin";
import type { Tag } from "./tags";

export type DriveRasterStatus = "pending" | "ready" | "failed" | "skipped";

export type DriveFilePresentation = {
  preset_key: string;
  format: string;
  width: number;
  height: number;
  position: number;
  file_id: string;
};

/**
 * Progress of a blob's storage migration (#513). The backend only ever emits the last three
 * over the `assets:migrate:<user_id>` channel; `idle` is the client-side name for the absence
 * of a migration (`migrate_status: null`).
 */
export type StorageMigrationStatus =
  | "idle"
  | "pending"
  | "completed"
  | "failed";

export type ServerMigrationStatus = Exclude<StorageMigrationStatus, "idle">;

export type DriveFileBlob = {
  byte_size: number;
  provider: string;
  migrate_status?: ServerMigrationStatus | null;
};

export type DriveFile = {
  id: string;
  filename: string;
  content_type?: string | null;
  source?: string | null;
  owner_type: string;
  owner_id?: string | null;
  folder_id?: string | null;
  created_by_id?: string | null;
  created_by_name?: string | null;
  inserted_at?: string;
  public?: boolean;
  public_effective?: boolean;
  blob?: DriveFileBlob | null;
  tags?: Tag[];
  raster_status?: DriveRasterStatus | null;
  raster_error?: string | null;
  import_warnings?: unknown[];
  presentations?: DriveFilePresentation[];
};

type ListDriveFilesParams = {
  page?: number;
  pageSize?: number;
  q?: string;
  ownerType?: string;
  createdById?: string;
  folderId?: string;
  contentType?: string;
};

function driveFilesQueryString(params: ListDriveFilesParams = {}) {
  const search = new URLSearchParams();
  if (params.page) search.set("page[number]", String(params.page));
  if (params.pageSize) search.set("page[size]", String(params.pageSize));
  if (params.q) search.set("q", params.q);
  if (params.ownerType) search.set("owner_type", params.ownerType);
  if (params.createdById) search.set("created_by_id", params.createdById);
  if (params.folderId) search.set("folder_id", params.folderId);
  if (params.contentType) search.set("content_type", params.contentType);
  const qs = search.toString();
  return qs ? `?${qs}` : "";
}

export async function fetchDriveFiles(params: ListDriveFilesParams = {}) {
  return apiGet<{ data: DriveFile[]; meta: PaginationMeta }>(
    `/api/v1/drive/files${driveFilesQueryString(params)}`,
  );
}

export async function fetchDriveFile(id: string) {
  const res = await apiGet<{ data: DriveFile }>(`/api/v1/drive/files/${id}`);
  return res.data;
}

export function useDriveFiles(
  params: ListDriveFilesParams,
  options?: { enabled?: boolean },
) {
  return useQuery({
    queryKey: ["drive", "files", params],
    queryFn: () => fetchDriveFiles(params),
    enabled: options?.enabled ?? true,
  });
}

export function useDriveFile(id?: string | null) {
  return useQuery({
    queryKey: ["drive", "file", id],
    queryFn: () => fetchDriveFile(id!),
    enabled: Boolean(id),
  });
}

export type FolderPermissions = {
  can_delete: boolean;
  can_move: boolean;
  can_write: boolean;
  can_share: boolean;
};

export type FolderPreview = {
  kind: string;
  id: string;
  name: string;
  content_type?: string | null;
};

export type DriveFolder = {
  id: string;
  name: string;
  parent_id: string | null;
  home_node_id?: string | null;
  home_node_type?: string | null;
  symlink_target_id?: string | null;
  favorite?: boolean;
  inserted_at?: string;
  updated_at?: string;
  created_by_id?: string | null;
  card_accent?: string | null;
  card_message?: string | null;
  permissions?: FolderPermissions;
  ancestors?: { id: string; name: string }[];
  previews?: FolderPreview[];
  child_count?: number;
};

export type FolderShare = {
  id: string;
  folder_id: string;
  grantee_user_id: string;
  granted_by_id: string | null;
  level: "read" | "write";
  inserted_at: string;
};

export type NodeShare = {
  id: string;
  node_type: string;
  node_id: string;
  grantee_group_id: string;
  granted_by_id: string | null;
  level: "read" | "write";
  inserted_at: string;
};

export type DriveNode = {
  id: string;
  type: "project" | "board" | "file" | string;
  name: string;
  description?: string | null;
  tags?: Tag[];
  permissions?: {
    can_move: boolean;
    can_delete: boolean;
    can_write: boolean;
    can_clone?: boolean;
  };
  folder_id: string | null;
  folder_name?: string | null;
  inserted_at?: string;
  favorite?: boolean;
  resource?: {
    id?: string;
    title?: string;
    summary?: string | null;
    public?: boolean;
    migrate_status?: ServerMigrationStatus | null;
    [key: string]: unknown;
  };
};

export type ListDriveNodesParams = {
  folderId?: string | null;
  q?: string;
  type?: string;
  excludeType?: string;
  contentType?: string;
  tagIds?: string[];
  page?: number;
  pageSize?: number;
  scope?: "accessible";
  space?: string;
};

function queryString(params: ListDriveNodesParams = {}) {
  const search = new URLSearchParams();
  if (params.folderId) search.set("folder_id", params.folderId);
  if (params.q) search.set("q", params.q);
  if (params.type) search.set("type", params.type);
  if (params.excludeType) search.set("exclude_type", params.excludeType);
  if (params.contentType) search.set("content_type", params.contentType);
  if (params.page) search.set("page[number]", String(params.page));
  if (params.pageSize) search.set("page[size]", String(params.pageSize));
  if (params.scope) search.set("scope", params.scope);
  if (params.space) search.set("space", params.space);
  for (const id of params.tagIds ?? []) search.append("tag_ids", id);
  const qs = search.toString();
  return qs ? `?${qs}` : "";
}

export function useDriveFolders(
  parentId?: string | null,
  space?: string,
  options?: { scope?: "all"; enabled?: boolean },
) {
  const scope = options?.scope;
  return useQuery<DriveFolder[]>({
    queryKey: [
      "drive",
      "folders",
      parentId ?? null,
      space ?? null,
      scope ?? null,
    ],
    queryFn: async () => {
      const params = new URLSearchParams();
      if (scope === "all") {
        params.set("scope", "all");
      } else if (parentId) {
        params.set("parent_id", parentId);
      }
      if (space) params.set("space", space);
      const search = params.toString() ? `?${params.toString()}` : "";
      const res = await apiGet<{ data: DriveFolder[] }>(
        `/api/v1/drive/folders${search}`,
      );
      return res.data;
    },
    enabled: options?.enabled ?? true,
  });
}

export function useDriveFolder(id?: string | null) {
  return useQuery<DriveFolder>({
    queryKey: ["drive", "folder", id],
    queryFn: async () => {
      const res = await apiGet<{ data: DriveFolder }>(
        `/api/v1/drive/folders/${id}`,
      );
      return res.data;
    },
    enabled: Boolean(id),
  });
}

export async function fetchDriveNode(type: string, id: string) {
  const res = await apiGet<{ data: DriveNode }>(
    `/api/v1/drive/nodes/${encodeURIComponent(type)}/${encodeURIComponent(id)}`,
  );
  return res.data;
}

function resourceStringField(
  resource: DriveNode["resource"],
  key: string,
): string {
  if (!resource || typeof resource !== "object") return "";
  const value = resource[key];
  return typeof value === "string" ? value.trim() : "";
}

export function driveNodeDisplayName(node: DriveNode | undefined): string {
  if (!node) return "";
  const name = node.name?.trim();
  if (name) return name;

  const resource = node.resource;
  return (
    resourceStringField(resource, "title") ||
    resourceStringField(resource, "filename") ||
    resourceStringField(resource, "name") ||
    ""
  );
}

export function useDriveNode(
  type: string | null | undefined,
  id: string | null | undefined,
  options?: { enabled?: boolean },
) {
  const enabled = (options?.enabled ?? true) && Boolean(type && id);
  return useQuery({
    queryKey: ["drive", "node", type, id],
    queryFn: () => fetchDriveNode(type!, id!),
    enabled,
    staleTime: 60_000,
  });
}

/** Same `name` field as ERP / Content Core cards (`fetchDriveNodes`). */
export function driveNodeCardTitle(
  node: Pick<DriveNode, "name"> | undefined,
): string {
  return node?.name?.trim() ?? "";
}

export async function getDriveFolder(id: string) {
  const res = await apiGet<{ data: DriveFolder }>(
    `/api/v1/drive/folders/${id}`,
  );
  return res.data;
}

export async function fetchDriveNodes(params: ListDriveNodesParams = {}) {
  return apiGet<{ data: DriveNode[]; meta?: PaginationMeta }>(
    `/api/v1/drive/nodes${queryString(params)}`,
  );
}

export function useDriveNodes(
  params: ListDriveNodesParams = {},
  options?: {
    enabled?: boolean;
    refetchInterval?:
      | number
      | false
      | ((query: { state: { data?: DriveNode[] } }) => number | false);
  },
) {
  return useQuery<DriveNode[]>({
    queryKey: ["drive", "nodes", params],
    queryFn: async () => {
      const res = await fetchDriveNodes(params);
      return res.data;
    },
    enabled: options?.enabled ?? true,
    refetchInterval: options?.refetchInterval,
  });
}

export function useDriveNodesPage(
  params: ListDriveNodesParams,
  options?: { enabled?: boolean; retry?: boolean | number },
) {
  return useQuery({
    queryKey: ["drive", "nodes", "page", params],
    queryFn: () => fetchDriveNodes(params),
    enabled: options?.enabled ?? true,
    retry: options?.retry,
  });
}

export function useCreateDriveFolder() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (payload: {
      name: string;
      parent_id?: string | null;
      space?: string;
      card_accent?: string | null;
      card_message?: string | null;
    }) => apiPost<{ data: DriveFolder }>("/api/v1/drive/folders", payload),
    onSuccess: () => {
      void qc.invalidateQueries({ queryKey: ["drive"] });
    },
  });
}

export function useCreateDriveBoard() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (payload: {
      title: string;
      summary?: string | null;
      folder_id?: string | null;
      tag_ids?: string[];
    }) => apiPost<{ data: DriveNode }>("/api/v1/drive/nodes/boards", payload),
    onSuccess: () => {
      void qc.invalidateQueries({ queryKey: ["drive"] });
      void qc.invalidateQueries({ queryKey: ["boards"] });
      void qc.invalidateQueries({ queryKey: ["kanban", "boards"] });
    },
  });
}

export function useCreateDriveProject() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (payload: {
      name: string;
      description?: string | null;
      project_type?: string | null;
      status?: "draft" | "pending_approval" | "published";
      folder_id?: string | null;
    }) =>
      apiPost<{ data: DriveNode }>("/api/v1/drive/nodes/projects", {
        ...payload,
        status: payload.status ?? "draft",
      }),
    onSuccess: () => {
      void qc.invalidateQueries({ queryKey: ["drive"] });
    },
  });
}

export async function uploadDriveFile(
  file: File,
  folderId?: string | null,
): Promise<DriveFile> {
  const form = new FormData();
  form.append("file", file);
  if (folderId) form.append("folder_id", folderId);
  const res = await apiPost<{ data: DriveFile }>("/api/v1/drive/files", form, {
    headers: { "Content-Type": "multipart/form-data" },
    skipForbiddenRedirect: true,
  });
  return res.data;
}

export async function fetchDriveFileUrl(fileId: string): Promise<string> {
  const res = await apiGet<{ url: string }>(
    `/api/v1/drive/files/${fileId}/url`,
    { skipForbiddenRedirect: true },
  );
  return res.url;
}

export function useUploadDriveFile() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: ({
      file,
      folderId,
    }: {
      file: File;
      folderId?: string | null;
    }) => uploadDriveFile(file, folderId),
    onSuccess: () => {
      void qc.invalidateQueries({ queryKey: ["drive"] });
    },
  });
}

/**
 * What happened to the file's storage. `enqueued` and `already_running` both mean a migrate is
 * in flight for this blob and progress events will follow; the other two mean nothing is
 * coming, so the optimistic spinner has to be cleared instead of waiting forever.
 * `shared_blob` means other people's files are backed by the same bytes, so it was left alone.
 */
export type PublishMigrationOutcome =
  | "enqueued"
  | "already_running"
  | "not_needed"
  | "shared_blob";

/**
 * Whether this outcome will be followed by `migrate:updated` events on the progress channel.
 * False means the optimistic spinner must be cleared now: no event is ever coming for it.
 */
export function migrationWillReportProgress(
  outcome: PublishMigrationOutcome,
): boolean {
  return outcome === "enqueued" || outcome === "already_running";
}

/**
 * Whether the optimistic spinner should stay up after a publish response lands.
 *
 * The outcome alone is not enough: the migration may already have finished by the time the
 * response arrives — Oban runs the job inside the request in dev (`testing: :inline`), so its
 * `completed` broadcast can be emitted before the browser has joined the progress channel.
 * Waiting on an event that already went out leaves a spinner nothing would ever clear, so the
 * blob's own status in the response gets the last word.
 */
export function shouldKeepMigrationSpinner(
  outcome: PublishMigrationOutcome,
  serverStatus: ServerMigrationStatus | null | undefined,
): boolean {
  return migrationWillReportProgress(outcome) && serverStatus === "pending";
}

export type PublishDriveFileResult = {
  data: DriveFile;
  meta: { migration: PublishMigrationOutcome };
};

export async function publishDriveFile(id: string, isPublic: boolean) {
  return apiPut<PublishDriveFileResult>(`/api/v1/drive/files/${id}/publish`, {
    public: isPublic,
  });
}

export function usePublishDriveFile() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: ({ id, public: isPublic }: { id: string; public: boolean }) =>
      publishDriveFile(id, isPublic),
    onSuccess: () => {
      void qc.invalidateQueries({ queryKey: ["drive"] });
    },
  });
}

export function useMoveDriveFolder() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: ({ id, parentId }: { id: string; parentId: string | null }) =>
      apiPatch<{ data: DriveFolder }>(`/api/v1/drive/folders/${id}`, {
        parent_id: parentId,
      }),
    onSuccess: () => {
      void qc.invalidateQueries({ queryKey: ["drive"] });
    },
  });
}

export function useMoveDriveFile() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: ({ id, folderId }: { id: string; folderId: string | null }) =>
      apiPatch<{ data: unknown }>(`/api/v1/drive/files/${id}`, {
        folder_id: folderId,
      }),
    onSuccess: () => {
      void qc.invalidateQueries({ queryKey: ["drive"] });
    },
  });
}

export function useMoveDriveNode() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: ({
      type,
      id,
      folderId,
    }: {
      type: string;
      id: string;
      folderId: string | null;
    }) =>
      apiPatch<{ data: DriveNode }>(
        `/api/v1/drive/nodes/${encodeURIComponent(type)}/${id}`,
        { folder_id: folderId },
      ),
    onSuccess: () => {
      void qc.invalidateQueries({ queryKey: ["drive"] });
    },
  });
}

export function useFavoriteDriveNode() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: ({ type, id }: { type: string; id: string }) =>
      apiPost<void>(
        `/api/v1/drive/nodes/${encodeURIComponent(type)}/${id}/favorite`,
      ),
    onSuccess: () => {
      void qc.invalidateQueries({ queryKey: ["drive"] });
    },
  });
}

export function useUnfavoriteDriveNode() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: ({ type, id }: { type: string; id: string }) =>
      apiDelete<void>(
        `/api/v1/drive/nodes/${encodeURIComponent(type)}/${id}/favorite`,
      ),
    onSuccess: () => {
      void qc.invalidateQueries({ queryKey: ["drive"] });
    },
  });
}

export function useUpdateDriveProject() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: ({
      id,
      ...payload
    }: {
      id: string;
      name?: string;
      tag_ids?: string[];
    }) =>
      apiPatch<{ data: DriveNode }>(
        `/api/v1/drive/nodes/projects/${id}`,
        payload,
      ),
    onSuccess: () => {
      void qc.invalidateQueries({ queryKey: ["drive"] });
    },
  });
}

export function useDeleteDriveFolder() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (id: string) => apiDelete<void>(`/api/v1/drive/folders/${id}`),
    onSuccess: () => {
      void qc.invalidateQueries({ queryKey: ["drive"] });
    },
  });
}

export function useDeleteDriveFile() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (id: string) => apiDelete<void>(`/api/v1/drive/files/${id}`),
    onSuccess: () => {
      void qc.invalidateQueries({ queryKey: ["drive"] });
    },
  });
}

export function useDeleteDriveNode() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: ({ type, id }: { type: string; id: string }) =>
      apiDelete<void>(`/api/v1/drive/nodes/${encodeURIComponent(type)}/${id}`),
    onSuccess: () => {
      void qc.invalidateQueries({ queryKey: ["drive"] });
    },
  });
}

export function useDriveFileUrl() {
  return useMutation({
    mutationFn: (fileId: string) => fetchDriveFileUrl(fileId),
  });
}

export function useDriveSignedUrl(
  fileId?: string | null,
  options?: { enabled?: boolean },
) {
  return useQuery({
    queryKey: ["drive", "file-url", fileId],
    queryFn: () => fetchDriveFileUrl(fileId!),
    enabled: Boolean(fileId) && (options?.enabled ?? true),
    staleTime: 50_000,
  });
}

export type BulkImportCompositionsParams = {
  files: File[];
  folderId?: string | null;
  rasterize?: boolean;
};

export async function bulkImportCompositions(
  params: BulkImportCompositionsParams,
): Promise<DocumentImportJob[]> {
  const { files, folderId, rasterize } = params;

  if (files.length === 0) {
    throw new Error("At least one file is required");
  }

  const form = new FormData();
  for (const file of files) {
    form.append("files[]", file);
  }
  if (folderId) form.append("folder_id", folderId);
  if (rasterize) form.append("rasterize", "true");

  const res = await apiPost<{ data: DocumentImportJob[] }>(
    "/api/v1/composer/compositions/import",
    form,
    {
      headers: { "Content-Type": "multipart/form-data" },
      skipForbiddenRedirect: true,
    },
  );
  return res.data;
}

export async function fetchComposerImportStatus(
  importId: string,
): Promise<DocumentImportJob> {
  const res = await apiGet<{ data: DocumentImportJob }>(
    `/api/v1/composer/imports/${importId}`,
  );
  return res.data;
}

export function useAddDriveFileTag() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: ({ fileId, tagId }: { fileId: string; tagId: string }) =>
      apiPost<unknown>(`/api/v1/drive/files/${fileId}/tags`, { tag_id: tagId }),
    onSuccess: () => {
      void qc.invalidateQueries({ queryKey: ["drive"] });
    },
  });
}

export function useRemoveDriveFileTag() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: ({ fileId, tagId }: { fileId: string; tagId: string }) =>
      apiDelete<void>(`/api/v1/drive/files/${fileId}/tags/${tagId}`),
    onSuccess: () => {
      void qc.invalidateQueries({ queryKey: ["drive"] });
    },
  });
}

export function useFolderShares(folderId: string | null | undefined) {
  return useQuery<{ data: FolderShare[]; meta: { count: number } }>({
    queryKey: ["drive", "folder-shares", folderId],
    queryFn: () =>
      apiGet<{ data: FolderShare[]; meta: { count: number } }>(
        `/api/v1/drive/folders/${folderId}/shares`,
      ),
    enabled: Boolean(folderId),
  });
}

export function useShareFolder() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: ({
      folderId,
      grantee_user_id,
      level,
    }: {
      folderId: string;
      grantee_user_id: string;
      level: "read" | "write";
    }) =>
      apiPost<{ data: FolderShare }>(
        `/api/v1/drive/folders/${folderId}/shares`,
        { grantee_user_id, level },
      ),
    onSuccess: (_data, variables) => {
      void qc.invalidateQueries({
        queryKey: ["drive", "folder-shares", variables.folderId],
      });
    },
  });
}

export function useNodeShares(type: string, nodeId: string | undefined) {
  return useQuery<{ data: NodeShare[] }>({
    queryKey: ["drive", "node-shares", type, nodeId],
    queryFn: () =>
      apiGet<{ data: NodeShare[] }>(
        `/api/v1/drive/nodes/${type}/${nodeId}/shares`,
      ),
    enabled: Boolean(nodeId),
  });
}

export function useShareNode() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: ({
      type,
      nodeId,
      granteeGroupId,
      level,
    }: {
      type: string;
      nodeId: string;
      granteeGroupId: string;
      level: "read" | "write";
    }) =>
      apiPost<{ data: NodeShare }>(
        `/api/v1/drive/nodes/${type}/${nodeId}/shares`,
        { grantee_group_id: granteeGroupId, level },
      ),
    onSuccess: (_data, variables) => {
      void qc.invalidateQueries({
        queryKey: ["drive", "node-shares", variables.type, variables.nodeId],
      });
    },
  });
}

export function useRevokeNodeShare() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: ({
      type,
      nodeId,
      shareId,
    }: {
      type: string;
      nodeId: string;
      shareId: string;
    }) =>
      apiDelete<void>(
        `/api/v1/drive/nodes/${type}/${nodeId}/shares/${shareId}`,
      ),
    onSuccess: (_data, variables) => {
      void qc.invalidateQueries({
        queryKey: ["drive", "node-shares", variables.type, variables.nodeId],
      });
    },
  });
}

export function useRevokeShare() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: ({
      folderId,
      shareId,
    }: {
      folderId: string;
      shareId: string;
    }) =>
      apiDelete<void>(`/api/v1/drive/folders/${folderId}/shares/${shareId}`),
    onSuccess: (_data, variables) => {
      void qc.invalidateQueries({
        queryKey: ["drive", "folder-shares", variables.folderId],
      });
    },
  });
}

export function useCreateDriveSymlink() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: ({
      targetFolderId,
      name,
      parentId,
    }: {
      targetFolderId: string;
      name: string;
      parentId?: string | null;
    }) =>
      apiPost<{ data: DriveFolder }>(
        `/api/v1/drive/folders/${targetFolderId}/symlink`,
        { name, parent_id: parentId ?? null },
      ),
    onSuccess: () => {
      void qc.invalidateQueries({ queryKey: ["drive"] });
    },
  });
}

export function useUpdateDriveFolder() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: ({
      id,
      cardAccent,
      cardMessage,
    }: {
      id: string;
      cardAccent: string | null;
      cardMessage: string | null;
    }) =>
      apiPatch<{ data: DriveFolder }>(`/api/v1/drive/folders/${id}`, {
        card_accent: cardAccent,
        card_message: cardMessage,
      }),
    onSuccess: () => {
      void qc.invalidateQueries({ queryKey: ["drive"] });
    },
  });
}

export function useRenameDriveFolder() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: ({ id, name }: { id: string; name: string }) =>
      apiPatch<{ data: DriveFolder }>(`/api/v1/drive/folders/${id}`, { name }),
    onSuccess: () => {
      void qc.invalidateQueries({ queryKey: ["drive"] });
    },
  });
}

export function useSetDriveFolderHomeNode() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: ({
      folderId,
      homeNodeId,
      homeNodeType,
    }: {
      folderId: string;
      homeNodeId: string;
      homeNodeType: "composition" | "folder" | "project";
    }) =>
      apiPatch<{ data: DriveFolder }>(`/api/v1/drive/folders/${folderId}`, {
        home_node_id: homeNodeId,
        home_node_type: homeNodeType,
      }),
    onSuccess: () => {
      void qc.invalidateQueries({ queryKey: ["drive"] });
    },
  });
}

export function useRenameDriveFile() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: ({ id, name }: { id: string; name: string }) =>
      apiPatch<{ data: unknown }>(`/api/v1/drive/files/${id}`, { name }),
    onSuccess: () => {
      void qc.invalidateQueries({ queryKey: ["drive"] });
    },
  });
}

export type PrefabAsset = {
  id: string;
  asset_type: string;
  current_version_id: string | null;
  file_name: string | null;
  file_url: string | null;
};

export function useCloneDriveNode() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: ({ type, id }: { type: DriveNode["type"]; id: string }) =>
      apiPost<{ data: DriveNode }>(
        `/api/v1/drive/nodes/${encodeURIComponent(type)}/${id}/clone`,
      ),
    onSuccess: () => {
      void qc.invalidateQueries({ queryKey: ["drive"] });
    },
  });
}

export type FactsheetField = {
  id: string;
  key: string;
  label: string;
  type: "text" | "number";
  required: boolean;
  position: number;
};

export type FactsheetType = {
  id: string;
  slug: string;
  name: string;
};

export type Factsheet = {
  id: string;
  name: string;
  folder_id: string | null;
  values: Record<string, string | number | null>;
  fields: FactsheetField[];
  factsheet_type?: FactsheetType;
  permissions?: { can_write: boolean; can_delete: boolean; can_move: boolean };
};

export function useFactsheetTypes() {
  return useQuery<FactsheetType[]>({
    queryKey: ["drive", "factsheet-types"],
    queryFn: async () => {
      const res = await apiGet<{ data: FactsheetType[] }>(
        "/api/v1/drive/factsheet-types",
      );
      return res.data;
    },
  });
}

export function useCreateDriveFactsheet() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (payload: {
      name: string;
      folder_id?: string | null;
      factsheet_type_id: string;
    }) =>
      apiPost<{ data: DriveNode }>("/api/v1/drive/nodes/factsheets", payload),
    onSuccess: () => {
      void qc.invalidateQueries({ queryKey: ["drive"] });
    },
  });
}

export type FactsheetSummary = Pick<
  Factsheet,
  "id" | "name" | "folder_id" | "values"
>;

const FACTSHEET_PICKER_PAGE_SIZE = 100;

export async function fetchFactsheet(id: string) {
  const res = await apiGet<{ data: Factsheet }>(
    `/api/v1/drive/factsheets/${id}`,
  );
  return res.data;
}

export function useDriveFactsheet(
  id?: string | null,
  options?: { refetchOnWindowFocus?: boolean | "always" },
) {
  return useQuery<Factsheet>({
    queryKey: ["drive", "factsheet", id],
    queryFn: () => fetchFactsheet(id as string),
    enabled: Boolean(id),
    ...options,
  });
}

/**
 * The project's factsheet as the Game Engine reads it: refetched whenever the
 * editor regains focus, so values edited in Drive in another tab show up
 * without a reload (the app-wide default skips focus refetches).
 */
export function useProjectFactsheet(id?: string | null) {
  return useDriveFactsheet(id, { refetchOnWindowFocus: "always" });
}

/** First page of factsheets matching `search`, sorted by name (picker use). */
export function useFactsheets(search = "") {
  return useQuery({
    queryKey: ["drive", "factsheets", search],
    queryFn: async () => {
      const params = new URLSearchParams({
        "page[size]": String(FACTSHEET_PICKER_PAGE_SIZE),
        sort: "name",
      });
      if (search.trim()) {
        params.set("filter[name][ilike]", search.trim());
      }
      return apiGet<{ data: FactsheetSummary[]; meta?: PaginationMeta }>(
        `/api/v1/drive/factsheets?${params.toString()}`,
      );
    },
  });
}

export function useUpdateFactsheetValues() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: ({
      id,
      values,
    }: {
      id: string;
      values: Record<string, string | number | null>;
    }) =>
      apiPatch<{ data: Factsheet }>(
        `/api/v1/drive/factsheets/${id}`,
        { values },
        { skipForbiddenRedirect: true },
      ),
    onSuccess: (_data, variables) => {
      void qc.invalidateQueries({
        queryKey: ["drive", "factsheet", variables.id],
      });
    },
  });
}

export function useFactsheetFields(typeId?: string) {
  return useQuery<FactsheetField[]>({
    queryKey: ["drive", "factsheet-fields", typeId],
    enabled: Boolean(typeId),
    queryFn: async () => {
      const res = await apiGet<{ data: FactsheetField[] }>(
        `/api/v1/drive/factsheet-types/${typeId}/fields`,
      );
      return res.data;
    },
  });
}

export function useCreateFactsheetField(typeId?: string) {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (payload: {
      key: string;
      label: string;
      field_type: "text" | "number";
      required: boolean;
      position: number;
    }) =>
      apiPost<{ data: FactsheetField }>(
        `/api/v1/drive/factsheet-types/${typeId}/fields`,
        payload,
      ),
    onSuccess: () => {
      void qc.invalidateQueries({ queryKey: ["drive", "factsheet"] });
      void qc.invalidateQueries({ queryKey: ["drive", "factsheet-fields"] });
    },
  });
}

export function useUpdateFactsheetField() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: ({
      id,
      ...payload
    }: {
      id: string;
      label?: string;
      required?: boolean;
      position?: number;
    }) =>
      apiPatch<{ data: FactsheetField }>(
        `/api/v1/drive/factsheet-fields/${id}`,
        payload,
      ),
    onSuccess: () => {
      void qc.invalidateQueries({ queryKey: ["drive", "factsheet"] });
      void qc.invalidateQueries({ queryKey: ["drive", "factsheet-fields"] });
    },
  });
}

export function useDeleteFactsheetField() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (id: string) =>
      apiDelete<void>(`/api/v1/drive/factsheet-fields/${id}`),
    onSuccess: () => {
      void qc.invalidateQueries({ queryKey: ["drive", "factsheet"] });
      void qc.invalidateQueries({ queryKey: ["drive", "factsheet-fields"] });
    },
  });
}

export function useCreatePrefab() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (params: { name: string; folderId?: string | null }) =>
      apiPost<{ data: PrefabAsset }>("/api/v1/cms/assets/prefabs", {
        name: params.name,
        folder_id: params.folderId ?? null,
      }),
    onSuccess: () => {
      void qc.invalidateQueries({ queryKey: ["drive"] });
    },
  });
}
