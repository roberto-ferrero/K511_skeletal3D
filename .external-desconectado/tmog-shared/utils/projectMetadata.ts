import type { ProjectMetadata } from "@shared/types/pageGraph";

export const DEFAULT_PROJECT_WIDTH = 1920;
export const DEFAULT_PROJECT_HEIGHT = 1080;

/**
 * Projects created before the backend gained the metadata embed come back from
 * the API as `metadata: null`, which crashed the editor and the player on the
 * first `metadata.width` read. Every entry point that receives a raw `Project`
 * funnels it through here so the rest of the app can treat metadata as present.
 */
export const normalizeProjectMetadata = (
  metadata: ProjectMetadata | null | undefined,
): ProjectMetadata => ({
  ...metadata,
  keep_proportions: metadata?.keep_proportions ?? false,
  width: metadata?.width ?? DEFAULT_PROJECT_WIDTH,
  height: metadata?.height ?? DEFAULT_PROJECT_HEIGHT,
  ratio: metadata?.ratio ?? "16:9",
  tags: metadata?.tags ?? [],
  command_mappings: metadata?.command_mappings ?? [],
  axis_mappings: metadata?.axis_mappings ?? [],
});
