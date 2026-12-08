import type { ElementTemplate } from "@shared/types/element";
import { apiGet, apiPost, apiDelete } from "@shared/api/client";

const PREFAB_MIME = "application/vnd.tmog.prefab+json";
const PREFAB_EXTENSION = ".prefab.json";

interface AssetResponse {
  id: string;
  asset_type: string;
  current_version_id: string;
  file_name: string;
  file_url: string;
  file_type: string;
  metadata: Record<string, unknown>;
  inserted_at: string;
}

interface ListAssetsResponse {
  data: AssetResponse[];
  meta: Record<string, unknown>;
}

/**
 * Uploads a prefab template as a JSON asset to the backend.
 * Returns the created asset's id and file_url.
 */
export async function uploadPrefab(
  _projectId: string,
  name: string,
  template: ElementTemplate,
): Promise<{ assetId: string; fileUrl: string }> {
  const json = JSON.stringify(template);
  const blob = new Blob([json], { type: PREFAB_MIME });
  const file = new File([blob], `${name}${PREFAB_EXTENSION}`, {
    type: PREFAB_MIME,
  });

  const createData = await apiPost<{ data: { id: string } }>(
    `/api/v1/cms/assets/prefabs`,
    { name },
  );
  const assetId = createData.data?.id;
  if (!assetId) throw new Error("Upload returned no asset");

  const formData = new FormData();
  formData.append("file", file);

  try {
    const versionData = await apiPost<{
      data: { id: string; file_url?: string };
    }>(`/api/v1/cms/assets/${assetId}/versions`, formData);

    return { assetId, fileUrl: versionData.data?.file_url ?? "" };
  } catch (error) {
    // Clean up the orphan asset record if the version upload fails.
    await apiDelete(`/api/v1/cms/assets/${assetId}`).catch(() => undefined);
    throw error;
  }
}

/**
 * Fetches every prefab shared with the current user's groups (the team
 * library). These are resolved cross-project from a single source of truth;
 * the backend embeds their referenced assets in the project's shared_assets
 * resolution pool so instances render in any project.
 */
export async function fetchSharedPrefabAssets(): Promise<AssetResponse[]> {
  const data = await apiGet<ListAssetsResponse>(
    `/api/v1/cms/assets?asset_type=prefab&scope=group`,
  );
  return data.data ?? [];
}

/**
 * Shares a prefab and its referenced asset dependencies with a group.
 */
export async function sharePrefabWithGroup(
  assetId: string,
  groupId: string,
  dependencyAssetIds: string[] = [],
): Promise<void> {
  await apiPost(`/api/v1/cms/assets/${assetId}/share`, {
    group_id: groupId,
    dependency_asset_ids: dependencyAssetIds,
  });
}

/**
 * Fetches all prefab assets for a project.
 * Returns asset metadata; callers must fetch file_url to get the template JSON.
 */
export async function fetchPrefabAssets(
  projectId: string,
): Promise<AssetResponse[]> {
  const data = await apiGet<ListAssetsResponse>(
    `/api/v1/cms/assets?asset_type=prefab&project_id=${projectId}`,
  );
  return data.data ?? [];
}

/**
 * Downloads and parses the prefab template JSON from a file URL.
 */
export async function fetchPrefabTemplate(
  fileUrl: string,
): Promise<ElementTemplate> {
  const res = await fetch(fileUrl);
  if (!res.ok) throw new Error("Failed to fetch prefab template");
  return (await res.json()) as ElementTemplate;
}

/**
 * Deletes a prefab asset from the backend.
 */
export async function deletePrefabAsset(assetId: string): Promise<void> {
  await apiDelete(`/api/v1/cms/assets/${assetId}`);
}

/**
 * Updates a prefab template by uploading a new version to the existing asset.
 */
export async function updatePrefabAsset(
  projectId: string,
  assetId: string,
  name: string,
  template: ElementTemplate,
): Promise<void> {
  const json = JSON.stringify(template);
  const blob = new Blob([json], { type: PREFAB_MIME });
  const file = new File([blob], `${name}${PREFAB_EXTENSION}`, {
    type: PREFAB_MIME,
  });

  const formData = new FormData();
  formData.append("file", file);

  await apiPost(
    `/api/v1/projects/${projectId}/assets/${assetId}/versions`,
    formData,
  );
}
