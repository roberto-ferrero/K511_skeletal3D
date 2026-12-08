import type { SceneEnvironmentSettings } from "../types/pageGraph";

export const DEFAULT_SCENE_ENVIRONMENT: SceneEnvironmentSettings = {
  ambientColor: "#ffffff",
  ambientIntensity: 0.3,
  environmentPreset: "studio",
  environmentIntensity: 0.15,
  environmentEnabled: true,
  fogType: "none",
  fogColor: "#ffffff",
  fogNear: 10,
  fogFar: 100,
  fogDensity: 0.01,
};

export type AtmospherePresetName =
  | "studio"
  | "day"
  | "sunset"
  | "night"
  | "dawn"
  | "neon"
  | "warehouse"
  | "forest";

export const ATMOSPHERE_PRESETS: Record<
  AtmospherePresetName,
  { label: string; settings: SceneEnvironmentSettings }
> = {
  studio: {
    label: "Estudio",
    settings: { ...DEFAULT_SCENE_ENVIRONMENT },
  },
  day: {
    label: "Día",
    settings: {
      ambientColor: "#f0f0ff",
      ambientIntensity: 0.5,
      environmentPreset: "park",
      environmentIntensity: 0.3,
      environmentEnabled: true,
      fogType: "none",
      fogColor: "#ffffff",
      fogNear: 10,
      fogFar: 100,
      fogDensity: 0.01,
    },
  },
  sunset: {
    label: "Atardecer",
    settings: {
      ambientColor: "#ffddaa",
      ambientIntensity: 0.4,
      environmentPreset: "sunset",
      environmentIntensity: 0.25,
      environmentEnabled: true,
      fogType: "none",
      fogColor: "#ffffff",
      fogNear: 10,
      fogFar: 100,
      fogDensity: 0.01,
    },
  },
  night: {
    label: "Noche",
    settings: {
      ambientColor: "#1a1a3e",
      ambientIntensity: 0.1,
      environmentPreset: "night",
      environmentIntensity: 0.08,
      environmentEnabled: true,
      fogType: "exponential",
      fogColor: "#0a0a1a",
      fogNear: 10,
      fogFar: 100,
      fogDensity: 0.02,
    },
  },
  dawn: {
    label: "Amanecer",
    settings: {
      ambientColor: "#ffeedd",
      ambientIntensity: 0.35,
      environmentPreset: "dawn",
      environmentIntensity: 0.2,
      environmentEnabled: true,
      fogType: "linear",
      fogColor: "#ccbbaa",
      fogNear: 20,
      fogFar: 120,
      fogDensity: 0.01,
    },
  },
  neon: {
    label: "Neón",
    settings: {
      ambientColor: "#220033",
      ambientIntensity: 0.05,
      environmentPreset: "city",
      environmentIntensity: 0.1,
      environmentEnabled: true,
      fogType: "exponential",
      fogColor: "#110022",
      fogNear: 10,
      fogFar: 100,
      fogDensity: 0.015,
    },
  },
  warehouse: {
    label: "Almacén",
    settings: {
      ambientColor: "#ffffff",
      ambientIntensity: 0.2,
      environmentPreset: "warehouse",
      environmentIntensity: 0.12,
      environmentEnabled: true,
      fogType: "none",
      fogColor: "#ffffff",
      fogNear: 10,
      fogFar: 100,
      fogDensity: 0.01,
    },
  },
  forest: {
    label: "Bosque",
    settings: {
      ambientColor: "#aaddaa",
      ambientIntensity: 0.25,
      environmentPreset: "forest",
      environmentIntensity: 0.2,
      environmentEnabled: true,
      fogType: "exponential",
      fogColor: "#335533",
      fogNear: 10,
      fogFar: 100,
      fogDensity: 0.025,
    },
  },
};

export function getSceneEnvironment(
  settings?: SceneEnvironmentSettings,
): SceneEnvironmentSettings {
  return { ...DEFAULT_SCENE_ENVIRONMENT, ...(settings ?? {}) };
}
