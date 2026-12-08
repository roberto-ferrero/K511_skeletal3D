import {
  ATMOSPHERE_PRESETS,
  DEFAULT_SCENE_ENVIRONMENT,
  getSceneEnvironment,
} from "./sceneEnvironmentPresets";

describe("getSceneEnvironment", () => {
  it("returns defaults when no settings provided", () => {
    expect(getSceneEnvironment()).toEqual(DEFAULT_SCENE_ENVIRONMENT);
  });

  it("returns defaults when settings is undefined", () => {
    expect(getSceneEnvironment(undefined)).toEqual(DEFAULT_SCENE_ENVIRONMENT);
  });

  it("merges partial overrides on top of defaults", () => {
    const result = getSceneEnvironment({
      ambientColor: "#1a1a3e",
      ambientIntensity: 0.1,
    } as never);

    expect(result.ambientColor).toBe("#1a1a3e");
    expect(result.ambientIntensity).toBe(0.1);
    expect(result.environmentPreset).toBe(
      DEFAULT_SCENE_ENVIRONMENT.environmentPreset,
    );
    expect(result.fogType).toBe(DEFAULT_SCENE_ENVIRONMENT.fogType);
  });

  it("does not mutate the defaults", () => {
    const original = { ...DEFAULT_SCENE_ENVIRONMENT };

    getSceneEnvironment({ ambientColor: "#000000" } as never);

    expect(DEFAULT_SCENE_ENVIRONMENT).toEqual(original);
  });
});

describe("ATMOSPHERE_PRESETS", () => {
  const REQUIRED_KEYS = [
    "ambientColor",
    "ambientIntensity",
    "environmentPreset",
    "environmentIntensity",
    "environmentEnabled",
    "fogType",
    "fogColor",
    "fogNear",
    "fogFar",
    "fogDensity",
  ] as const;

  it.each(Object.entries(ATMOSPHERE_PRESETS))(
    "preset %s has a label and complete settings",
    (_name, preset) => {
      expect(preset.label).toEqual(expect.any(String));
      for (const key of REQUIRED_KEYS) {
        expect(preset.settings[key]).not.toBeUndefined();
      }
    },
  );

  it("night preset uses exponential fog", () => {
    expect(ATMOSPHERE_PRESETS.night.settings.fogType).toBe("exponential");
  });

  it("studio preset matches the global defaults", () => {
    expect(ATMOSPHERE_PRESETS.studio.settings).toEqual(
      DEFAULT_SCENE_ENVIRONMENT,
    );
  });
});
