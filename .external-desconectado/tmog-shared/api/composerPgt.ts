import { apiGet, apiPatch, apiPost, apiPut } from "@shared/api/client";

export type ComposerPrefabDto = {
  id: string;
  name: string;
  folder_id: string | null;
  block_type: string;
  content: Record<string, unknown>;
  created_by_id: string;
  deleted_at?: string | null;
};

export type ComposerGroupDto = {
  id: string;
  name: string;
  folder_id: string | null;
  container_content: Record<string, unknown>;
  blocks: ComposerPgtBlockDto[];
  deleted_at?: string | null;
};

export type ComposerTemplateDto = {
  id: string;
  name: string;
  folder_id: string | null;
  page_metadata: Record<string, unknown>;
  blocks: ComposerPgtBlockDto[];
  deleted_at?: string | null;
};

export type ComposerPgtBlockDto = {
  id: string;
  parent_block_id: string | null;
  stable_child_id: string;
  block_type: string;
  content: Record<string, unknown>;
  position: number;
};

export async function createComposerPrefab(body: {
  name: string;
  folder_id?: string | null;
  block_type: string;
  content?: Record<string, unknown>;
}): Promise<ComposerPrefabDto> {
  const res = await apiPost<{ data: ComposerPrefabDto }>(
    "/api/v1/composer/prefabs",
    body,
  );
  return res.data;
}

export async function getComposerPrefab(
  id: string,
): Promise<ComposerPrefabDto> {
  const res = await apiGet<{ data: ComposerPrefabDto }>(
    `/api/v1/composer/prefabs/${id}`,
  );
  return res.data;
}

export async function updateComposerPrefab(
  id: string,
  body: Partial<{
    name: string;
    block_type: string;
    content: Record<string, unknown>;
  }>,
): Promise<ComposerPrefabDto> {
  const res = await apiPatch<{ data: ComposerPrefabDto }>(
    `/api/v1/composer/prefabs/${id}`,
    body,
  );
  return res.data;
}

export type PgtResourceKind = "prefab" | "group" | "template";

async function fetchConsumerCount(path: string): Promise<number> {
  const res = await apiGet<{ data: { consumer_count: number } }>(path);
  return res.data.consumer_count;
}

export function getComposerPrefabConsumerCount(id: string): Promise<number> {
  return fetchConsumerCount(`/api/v1/composer/prefabs/${id}/consumer_count`);
}

export function getComposerGroupConsumerCount(id: string): Promise<number> {
  return fetchConsumerCount(`/api/v1/composer/groups/${id}/consumer_count`);
}

export function getComposerTemplateConsumerCount(id: string): Promise<number> {
  return fetchConsumerCount(`/api/v1/composer/templates/${id}/consumer_count`);
}

export function fetchPgtConsumerCount(
  kind: PgtResourceKind,
  id: string,
): Promise<number> {
  switch (kind) {
    case "prefab":
      return getComposerPrefabConsumerCount(id);
    case "group":
      return getComposerGroupConsumerCount(id);
    case "template":
      return getComposerTemplateConsumerCount(id);
  }
}

export async function archiveComposerPrefab(
  id: string,
): Promise<{ resource: ComposerPrefabDto; consumer_count: number }> {
  const res = await apiPost<{
    data: { resource: ComposerPrefabDto; consumer_count: number };
  }>(`/api/v1/composer/prefabs/${id}/archive`, {});
  return res.data;
}

export async function createComposerGroup(body: {
  name: string;
  folder_id?: string | null;
  container_content?: Record<string, unknown>;
}): Promise<ComposerGroupDto> {
  const res = await apiPost<{ data: ComposerGroupDto }>(
    "/api/v1/composer/groups",
    body,
  );
  return res.data;
}

export async function getComposerGroup(id: string): Promise<ComposerGroupDto> {
  const res = await apiGet<{ data: ComposerGroupDto }>(
    `/api/v1/composer/groups/${id}`,
  );
  return res.data;
}

export async function updateComposerGroup(
  id: string,
  body: Partial<{
    name: string;
    container_content: Record<string, unknown>;
  }>,
): Promise<ComposerGroupDto> {
  const res = await apiPatch<{ data: ComposerGroupDto }>(
    `/api/v1/composer/groups/${id}`,
    body,
  );
  return res.data;
}

export async function archiveComposerGroup(
  id: string,
): Promise<{ resource: ComposerGroupDto; consumer_count: number }> {
  const res = await apiPost<{
    data: { resource: ComposerGroupDto; consumer_count: number };
  }>(`/api/v1/composer/groups/${id}/archive`, {});
  return res.data;
}

export async function createComposerTemplate(body: {
  name: string;
  folder_id?: string | null;
  page_metadata?: Record<string, unknown>;
}): Promise<ComposerTemplateDto> {
  const res = await apiPost<{ data: ComposerTemplateDto }>(
    "/api/v1/composer/templates",
    body,
  );
  return res.data;
}

export async function getComposerTemplate(
  id: string,
): Promise<ComposerTemplateDto> {
  const res = await apiGet<{ data: ComposerTemplateDto }>(
    `/api/v1/composer/templates/${id}`,
  );
  return res.data;
}

export async function updateComposerTemplate(
  id: string,
  body: Partial<{
    name: string;
    page_metadata: Record<string, unknown>;
  }>,
): Promise<ComposerTemplateDto> {
  const res = await apiPatch<{ data: ComposerTemplateDto }>(
    `/api/v1/composer/templates/${id}`,
    body,
  );
  return res.data;
}

export async function archiveComposerTemplate(
  id: string,
): Promise<{ resource: ComposerTemplateDto; consumer_count: number }> {
  const res = await apiPost<{
    data: { resource: ComposerTemplateDto; consumer_count: number };
  }>(`/api/v1/composer/templates/${id}/archive`, {});
  return res.data;
}

export async function syncComposerGroupBlocks(
  groupId: string,
  blocks: ComposerPgtBlockDto[],
): Promise<ComposerPgtBlockDto[]> {
  const res = await apiPut<{ data: ComposerPgtBlockDto[] }>(
    `/api/v1/composer/groups/${groupId}/blocks`,
    { blocks },
  );
  return res.data;
}

export async function syncComposerTemplateBlocks(
  templateId: string,
  blocks: ComposerPgtBlockDto[],
): Promise<ComposerPgtBlockDto[]> {
  const res = await apiPut<{ data: ComposerPgtBlockDto[] }>(
    `/api/v1/composer/templates/${templateId}/blocks`,
    { blocks },
  );
  return res.data;
}
