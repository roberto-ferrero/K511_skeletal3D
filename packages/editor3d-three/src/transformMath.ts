import {
  Box3,
  Euler,
  MathUtils,
  Object3D,
  PerspectiveCamera,
  OrthographicCamera,
  Quaternion,
  Vector3,
} from "three";
import type { ProjectDocument, Transform } from "@k511/core";
export type TransformChannel = "position" | "rotation" | "scale";
export function readObjectTransform(object: Object3D): Transform {
  return {
    position: object.position.toArray(),
    rotation: object.quaternion.clone().normalize().toArray(),
    scale: object.scale.toArray(),
  };
}
export function displayedTransform(
  transform: Transform,
): Record<TransformChannel, [number, number, number]> {
  const rotation = new Euler().setFromQuaternion(
    new Quaternion().fromArray(transform.rotation),
    "XYZ",
  );
  return {
    position: [...transform.position],
    rotation: [rotation.x, rotation.y, rotation.z].map(MathUtils.radToDeg) as [
      number,
      number,
      number,
    ],
    scale: [...transform.scale],
  };
}
export function changeTransformComponent(
  baseline: Transform,
  channel: TransformChannel,
  axis: number,
  value: number,
): Transform {
  const copy: Transform = {
    position: [...baseline.position],
    rotation: [...baseline.rotation],
    scale: [...baseline.scale],
  };
  if (channel === "rotation") {
    const degrees = displayedTransform(baseline).rotation;
    degrees[axis] = value;
    copy.rotation = new Quaternion()
      .setFromEuler(
        new Euler(
          ...(degrees.map(MathUtils.degToRad) as [number, number, number]),
          "XYZ",
        ),
      )
      .normalize()
      .toArray();
  } else copy[channel][axis] = value;
  return copy;
}
/** TransformControls cannot reliably represent shear from non-uniformly scaled ancestors. */
export function supportsGizmo(document: ProjectDocument, id: string) {
  const byId = new Map(
    document.instances.map((instance) => [instance.id, instance]),
  );
  let parentId = byId.get(id)?.parentId;
  while (parentId) {
    const parent = byId.get(parentId)!;
    if (
      parent.transform.scale.some(
        (value) =>
          value <= 0 || Math.abs(value - parent.transform.scale[0]) > 1e-8,
      )
    )
      return false;
    parentId = parent.parentId;
  }
  return true;
}
/** Changes only view state; returns the new orbit target. */
export function frameBounds(
  camera: PerspectiveCamera | OrthographicCamera,
  orbitTarget: Vector3,
  bounds: Box3,
): Vector3 | null {
  if (bounds.isEmpty()) return null;
  const center = bounds.getCenter(new Vector3());
  const radius = Math.max(bounds.getSize(new Vector3()).length() / 2, 0.1);
  if (camera instanceof OrthographicCamera) {
    const aspect = (camera.right - camera.left) / (camera.top - camera.bottom);
    const halfHeight = (radius * 1.15) / Math.min(1, aspect);
    camera.top = halfHeight;
    camera.bottom = -halfHeight;
    camera.left = -halfHeight * aspect;
    camera.right = halfHeight * aspect;
    camera.zoom = 1;
    const direction = camera.position.clone().sub(orbitTarget).normalize();
    if (direction.lengthSq() < 1e-9) direction.set(1, 0.8, 1).normalize();
    const distance = Math.max(radius * 3, 1);
    camera.position.copy(center).addScaledVector(direction, distance);
    camera.near = Math.max(0.001, distance / 1000);
    camera.far = Math.max(1000, distance * 100);
    camera.lookAt(center);
    camera.updateProjectionMatrix();
    camera.updateMatrixWorld(true);
    return center;
  }
  const vertical = MathUtils.degToRad(camera.fov);
  const horizontal = 2 * Math.atan(Math.tan(vertical / 2) * camera.aspect);
  const distance =
    (radius / Math.sin(Math.min(vertical, horizontal) / 2)) * 1.15;
  const direction = camera.position.clone().sub(orbitTarget);
  if (direction.lengthSq() < 1e-9) direction.set(1, 0.8, 1);
  camera.position
    .copy(center)
    .add(direction.normalize().multiplyScalar(distance));
  camera.near = Math.max(0.001, distance / 1000);
  camera.far = Math.max(1000, distance * 100);
  camera.lookAt(center);
  camera.updateProjectionMatrix();
  camera.updateMatrixWorld(true);
  return center;
}
