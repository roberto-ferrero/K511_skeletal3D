import {
  BackSide,
  Color,
  Mesh,
  PMREMGenerator,
  Scene,
  ShaderMaterial,
  SphereGeometry,
  type Texture,
  type WebGLRenderer,
} from "three";
import type { EnvironmentPresetName } from "@shared/types/pageGraph";

/**
 * Image-based lighting (IBL) for the scene environment, shared by the editor
 * viewport and the game-player so both render the same ambience (#422 AC1).
 *
 * The presets are generated procedurally — a sky/horizon/ground gradient dome
 * pre-filtered with {@link PMREMGenerator} — instead of downloading HDRIs.
 * Exported games and the editor therefore need no network round-trip, and the
 * two runtimes are guaranteed to produce byte-identical environments because
 * they run this exact code.
 */

interface SkyPalette {
  /** Zenith colour. */
  sky: string;
  /** Colour at the horizon line. */
  horizon: string;
  /** Colour below the horizon (bounce light). */
  ground: string;
}

export const ENVIRONMENT_PRESET_PALETTES: Record<
  EnvironmentPresetName,
  SkyPalette
> = {
  apartment: { sky: "#d8cfc4", horizon: "#b9a893", ground: "#6b5b4a" },
  city: { sky: "#9fb3c8", horizon: "#c3ccd4", ground: "#3d4450" },
  dawn: { sky: "#7a8bbf", horizon: "#f2b07a", ground: "#4a4038" },
  forest: { sky: "#8fb08a", horizon: "#6f8f66", ground: "#2f3d28" },
  lobby: { sky: "#efe7db", horizon: "#d6c9b6", ground: "#7d7267" },
  night: { sky: "#0b1030", horizon: "#1c2450", ground: "#05060f" },
  park: { sky: "#8ec5ff", horizon: "#d6ecff", ground: "#4f6b3a" },
  studio: { sky: "#ffffff", horizon: "#d9d9d9", ground: "#808080" },
  sunset: { sky: "#2f3f73", horizon: "#ff9a5c", ground: "#3a2a22" },
  warehouse: { sky: "#c8c8c8", horizon: "#9a9a9a", ground: "#4a4a4a" },
};

const VERTEX_SHADER = /* glsl */ `
  varying vec3 vWorldDirection;
  void main() {
    vWorldDirection = normalize(position);
    gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
  }
`;

const FRAGMENT_SHADER = /* glsl */ `
  uniform vec3 skyColor;
  uniform vec3 horizonColor;
  uniform vec3 groundColor;
  varying vec3 vWorldDirection;

  void main() {
    float h = normalize(vWorldDirection).y;
    // Tight blend around the horizon, wide fade towards zenith/nadir.
    vec3 color = h > 0.0
      ? mix(horizonColor, skyColor, pow(clamp(h, 0.0, 1.0), 0.6))
      : mix(horizonColor, groundColor, pow(clamp(-h, 0.0, 1.0), 0.4));
    gl_FragColor = vec4(color, 1.0);
  }
`;

/**
 * Build the pre-filtered environment map for `preset`.
 *
 * The caller owns the returned texture and must dispose it when replacing it or
 * tearing the scene down.
 */
export function createEnvironmentMap(
  renderer: WebGLRenderer,
  preset: EnvironmentPresetName,
): Texture {
  const palette =
    ENVIRONMENT_PRESET_PALETTES[preset] ?? ENVIRONMENT_PRESET_PALETTES.studio;

  const geometry = new SphereGeometry(1, 32, 16);
  const material = new ShaderMaterial({
    side: BackSide,
    depthWrite: false,
    uniforms: {
      skyColor: { value: new Color(palette.sky) },
      horizonColor: { value: new Color(palette.horizon) },
      groundColor: { value: new Color(palette.ground) },
    },
    vertexShader: VERTEX_SHADER,
    fragmentShader: FRAGMENT_SHADER,
  });

  const scene = new Scene();
  scene.add(new Mesh(geometry, material));

  const pmrem = new PMREMGenerator(renderer);
  const target = pmrem.fromScene(scene);

  pmrem.dispose();
  geometry.dispose();
  material.dispose();

  return target.texture;
}

/** Whether `value` names a preset this module can build. */
export function isEnvironmentPreset(
  value: string,
): value is EnvironmentPresetName {
  return value in ENVIRONMENT_PRESET_PALETTES;
}
