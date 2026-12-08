import { apiGet, apiPut } from "@shared/api/client";

export type SceneJson = Record<string, unknown>;

export interface NoCodeSceneResponse {
  scene: SceneJson | null;
}

export async function fetchNoCodeScene(
  projectId: string,
  pageClientId: string,
): Promise<NoCodeSceneResponse> {
  return apiGet<NoCodeSceneResponse>(
    `/api/v1/projects/${projectId}/pages/${pageClientId}/nocode-scene`,
  );
}

export async function saveNoCodeScene(
  projectId: string,
  pageClientId: string,
  scene: SceneJson,
): Promise<NoCodeSceneResponse> {
  return apiPut<NoCodeSceneResponse>(
    `/api/v1/projects/${projectId}/pages/${pageClientId}/nocode-scene`,
    { scene },
  );
}
