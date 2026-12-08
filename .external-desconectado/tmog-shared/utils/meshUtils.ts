import { Box3, Vector3, Object3D, Mesh, BufferGeometry } from "three";

const DEFAULT_TARGET_SIZE = 1;

export interface MeshInfo {
  vertices: number;
  triangles: number;
  boundingBox: { width: number; height: number; depth: number };
}

/**
 * Scales an Object3D uniformly so its bounding box fits within `targetSize` units.
 * Returns the scale factor applied.
 */
export function scaleToFit(
  object: Object3D,
  targetSize: number = DEFAULT_TARGET_SIZE,
): number {
  const box = new Box3().setFromObject(object);
  const size = new Vector3();
  box.getSize(size);

  const maxDimension = Math.max(size.x, size.y, size.z);
  if (maxDimension === 0) return 1;

  const scaleFactor = targetSize / maxDimension;
  object.scale.setScalar(scaleFactor);

  // Re-center the object so its bounding box center is at the origin
  const center = new Vector3();
  box.getCenter(center);
  object.position.sub(center.multiplyScalar(scaleFactor));

  return scaleFactor;
}

/**
 * Computes mesh statistics for an Object3D tree (GLTF scene).
 */
export function getMeshInfo(object: Object3D): MeshInfo {
  let vertices = 0;
  let triangles = 0;

  object.traverse((child) => {
    if (!("isMesh" in child) || !child.isMesh) {
      return;
    }
    const mesh = child as Mesh;
    const geometry = mesh.geometry as BufferGeometry;
    const positionAttr = geometry.getAttribute("position");
    if (positionAttr) {
      vertices += positionAttr.count;
    }
    if (geometry.index) {
      triangles += geometry.index.count / 3;
    } else if (positionAttr) {
      triangles += positionAttr.count / 3;
    }
  });

  const box = new Box3().setFromObject(object);
  const size = new Vector3();
  box.getSize(size);

  return {
    vertices,
    triangles: Math.floor(triangles),
    boundingBox: {
      width: Math.round(size.x * 100) / 100,
      height: Math.round(size.y * 100) / 100,
      depth: Math.round(size.z * 100) / 100,
    },
  };
}
