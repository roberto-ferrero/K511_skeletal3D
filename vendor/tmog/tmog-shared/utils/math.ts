import { Euler, Matrix4, Object3D, Quaternion, Vector3 } from "three";

import { Matrix4Tuple, Quat, Vec3 } from "@/types/math";
import type { Block, ClientId } from "@/types/pageGraph";

export function quaternionToEuler(q: Quat): Vec3 {
  const { x, y, z, w } = q;

  const sinr_cosp = 2 * (w * x + y * z);
  const cosr_cosp = 1 - 2 * (x * x + y * y);
  const roll = Math.atan2(sinr_cosp, cosr_cosp);

  const sinp = 2 * (w * y - z * x);
  const pitch =
    Math.abs(sinp) >= 1 ? (Math.sign(sinp) * Math.PI) / 2 : Math.asin(sinp);

  const siny_cosp = 2 * (w * z + x * y);
  const cosy_cosp = 1 - 2 * (y * y + z * z);
  const yaw = Math.atan2(siny_cosp, cosy_cosp);

  return {
    x: roll * (180 / Math.PI),
    y: pitch * (180 / Math.PI),
    z: yaw * (180 / Math.PI),
  };
}

export function eulerToQuaternion(euler: Vec3): Quat {
  const roll = euler.x * (Math.PI / 180);
  const pitch = euler.y * (Math.PI / 180);
  const yaw = euler.z * (Math.PI / 180);

  const cy = Math.cos(yaw * 0.5);
  const sy = Math.sin(yaw * 0.5);
  const cp = Math.cos(pitch * 0.5);
  const sp = Math.sin(pitch * 0.5);
  const cr = Math.cos(roll * 0.5);
  const sr = Math.sin(roll * 0.5);

  return {
    w: cr * cp * cy + sr * sp * sy,
    x: sr * cp * cy - cr * sp * sy,
    y: cr * sp * cy + sr * cp * sy,
    z: cr * cp * sy - sr * sp * cy,
  };
}

/**
 * Decompose a Matrix4Tuple into position, rotation (euler), and scale
 * for display in the InspectorPanel
 */
export function matrixToTransform(matrix: Matrix4Tuple): {
  position: Vec3;
  rotation: Vec3; // Euler angles in degrees
  scale: Vec3;
} {
  const mat4 = new Matrix4().fromArray(matrix);
  const position = new Vector3();
  const quaternion = new Quaternion();
  const scale = new Vector3();

  mat4.decompose(position, quaternion, scale);

  const euler = new Euler().setFromQuaternion(quaternion);

  return {
    position: { x: position.x, y: position.y, z: position.z },
    rotation: {
      x: euler.x * (180 / Math.PI),
      y: euler.y * (180 / Math.PI),
      z: euler.z * (180 / Math.PI),
    },
    scale: { x: scale.x, y: scale.y, z: scale.z },
  };
}

/**
 * Compose a Matrix4Tuple from position, rotation (euler), and scale
 * from InspectorPanel edits
 */
export function transformToMatrix(
  position: Vec3,
  rotation: Vec3, // Euler angles in degrees
  scale: Vec3,
): Matrix4Tuple {
  const mat4 = new Matrix4();
  const positionVec = new Vector3(position.x, position.y, position.z);
  const quaternion = new Quaternion().setFromEuler(
    new Euler(
      rotation.x * (Math.PI / 180),
      rotation.y * (Math.PI / 180),
      rotation.z * (Math.PI / 180),
    ),
  );
  const scaleVec = new Vector3(scale.x, scale.y, scale.z);

  mat4.compose(positionVec, quaternion, scaleVec);

  return mat4.toArray();
}

export function transformToMatrixLookAt(
  position: Vec3,
  target: Vec3,
  up: Vec3,
  scale: Vec3,
): Matrix4Tuple {
  const obj = new Object3D();
  obj.position.set(position.x, position.y, position.z);
  obj.up.set(up.x, up.y, up.z);

  obj.lookAt(target.x, target.y, target.z);
  obj.scale.set(scale.x, scale.y, scale.z);

  obj.updateMatrix();

  return obj.matrix.toArray();
}

/**
 * Compute world matrix by traversing parent hierarchy in store data.
 * world = parent_world * local
 *
 * @param blockId - The block to compute the world matrix for
 * @param blocks - Map of all blocks
 * @returns The world matrix for the block
 */
export function computeWorldMatrix(
  blockId: ClientId,
  blocks: Map<ClientId, Block>,
): Matrix4 {
  const block = blocks.get(blockId);
  if (!block) {
    return new Matrix4();
  }

  const localMatrix = new Matrix4().fromArray(block.metadata.matrix);

  if (!block.parent_block_client_id) {
    // Root block: local = world
    return localMatrix;
  }

  const parentWorld = computeWorldMatrix(block.parent_block_client_id, blocks);
  return parentWorld.multiply(localMatrix);
}

/**
 * Convert world matrix to local space given parent block.
 * local = inverse(parentWorld) * world
 *
 * @param worldMatrix - The world matrix to convert
 * @param parentBlockId - The parent block's client ID (null if root)
 * @param blocks - Map of all blocks
 * @returns The local matrix relative to the parent
 */
export function worldToLocalMatrix(
  worldMatrix: Matrix4,
  parentBlockId: ClientId | null | undefined,
  blocks: Map<ClientId, Block>,
): Matrix4 {
  if (!parentBlockId) {
    // No parent: local = world
    return worldMatrix.clone();
  }

  const parentWorld = computeWorldMatrix(parentBlockId, blocks);
  const parentInverse = parentWorld.clone().invert();
  return parentInverse.multiply(worldMatrix.clone());
}
