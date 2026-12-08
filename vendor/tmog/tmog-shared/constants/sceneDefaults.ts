import type { SceneMode } from "../types/pageGraph";

export const PIXELS_PER_UNIT = 100;

export const DEFAULT_GRAVITY = { x: 0, y: -9.81, z: 0 };

export const DEFAULT_OBJECT_SIZE = { width: 1, height: 1, depth: 1 };
export const DEFAULT_SPHERE_RADIUS = 0.5;
export const DEFAULT_COLLIDER_SIZE = {
  width: 1,
  height: 1,
  depth: 1,
  radius: 1,
};

export function getOrthoBounds(canvasWidth: number, canvasHeight: number) {
  const worldWidth = canvasWidth / PIXELS_PER_UNIT;
  const worldHeight = canvasHeight / PIXELS_PER_UNIT;
  return {
    left: -worldWidth / 2,
    right: worldWidth / 2,
    top: worldHeight / 2,
    bottom: -worldHeight / 2,
  };
}

export function getDefaultPerspective(
  canvasWidth: number,
  canvasHeight: number,
) {
  return {
    fov: 60,
    aspect: canvasWidth / canvasHeight,
    near: 0.1,
    far: 100,
  };
}

export function getDefaultCameraPosition(sceneMode: SceneMode) {
  if (sceneMode === "3d") {
    return { x: 0, y: 2, z: 5 };
  }
  return { x: 0, y: 0, z: 5 };
}

export const EDITOR_GRID = {
  cellSize: 1,
  sectionSize: 10,
  fadeDistance: 100,
};

export const EDITOR_CAMERA = {
  position: [2, 2, 20] as const,
  fov: 50,
  near: 0.01,
  far: 1000,
};

export const EDITOR_ORBIT = {
  minDistance: 0.5,
  maxDistance: 200,
};

export const EDITOR_LIGHT_POSITION = [10, 10, 5] as const;
