import { Box3, OrthographicCamera, PerspectiveCamera, Vector3 } from "three";
export type ViewCamera = PerspectiveCamera | OrthographicCamera;
export type ProjectionMode = "perspective" | "orthographic";
export type ViewAxis = "X" | "Y" | "Z" | "-X" | "-Y" | "-Z";
export interface ViewState {
  position: number[];
  target: number[];
  projection?: ProjectionMode;
  height?: number;
  zoom?: number;
}
export interface NavigationState {
  projection: ProjectionMode;
  axes: { id: ViewAxis; x: number; y: number; depth: number }[];
}
export const axisDirections: Record<ViewAxis, [number, number, number]> = {
  X: [1, 0, 0],
  Y: [0, 1, 0],
  Z: [0, 0, 1],
  "-X": [-1, 0, 0],
  "-Y": [0, -1, 0],
  "-Z": [0, 0, -1],
};
export function navigationState(camera: ViewCamera): NavigationState {
  const inverse = camera.quaternion.clone().invert();
  return {
    projection:
      camera instanceof OrthographicCamera ? "orthographic" : "perspective",
    axes: (
      Object.entries(axisDirections) as [ViewAxis, [number, number, number]][]
    ).map(([id, direction]) => {
      const v = new Vector3(...direction).applyQuaternion(inverse);
      return { id, x: v.x, y: -v.y, depth: v.z };
    }),
  };
}
export function viewHeight(camera: ViewCamera, target: Vector3) {
  return camera instanceof OrthographicCamera
    ? (camera.top - camera.bottom) / camera.zoom
    : (2 *
        camera.position.distanceTo(target) *
        Math.tan((camera.fov * Math.PI) / 360)) /
        camera.zoom;
}

/** Switching projection from a close perspective pose must not put ground behind the ortho near plane.
 * Translating along the viewing direction changes depth only, preserving screen X/Y and zoom. */
export function fitOrthographicDepth(
  camera: OrthographicCamera,
  bounds: Box3,
): boolean {
  if (bounds.isEmpty()) return false;
  const forward = camera.getWorldDirection(new Vector3());
  let nearest = Infinity,
    farthest = -Infinity;
  const point = new Vector3();
  for (const x of [bounds.min.x, bounds.max.x])
    for (const y of [bounds.min.y, bounds.max.y])
      for (const z of [bounds.min.z, bounds.max.z]) {
        const depth = point.set(x, y, z).sub(camera.position).dot(forward);
        nearest = Math.min(nearest, depth);
        farthest = Math.max(farthest, depth);
      }
  const padding = Math.max(1, bounds.getSize(point).length() * 0.01);
  const retreat = Math.max(0, padding - nearest);
  if (retreat > 1e-6) camera.position.addScaledVector(forward, -retreat);
  const far = Math.max(1000, farthest + retreat + padding);
  const projectionChanged =
    camera.near !== 0.001 || Math.abs(camera.far - far) > 1e-6;
  camera.near = 0.001;
  camera.far = far;
  if (projectionChanged) camera.updateProjectionMatrix();
  camera.updateMatrixWorld(true);
  return retreat > 1e-6;
}
