export const NOCODE_SCENE_SAVED_EVENT = "nocode:scene-saved";

export interface NoCodeSceneSavedDetail {
  projectId: string;
  pageClientId: string;
  source: "hat" | "graph";
}
