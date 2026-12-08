import {
  quaternionToEuler,
  eulerToQuaternion,
  matrixToTransform,
  transformToMatrix,
  transformToMatrixLookAt,
  computeWorldMatrix,
  worldToLocalMatrix,
} from "./math";
import type { Quat, Vec3, Matrix4Tuple } from "@/types/math";
import type { Block } from "@/types/pageGraph";
import { Matrix4 } from "three";

describe("math utils", () => {
  describe("quaternionToEuler", () => {
    it("should convert identity quaternion to zero euler angles", () => {
      const quat: Quat = { w: 1, x: 0, y: 0, z: 0 };
      const euler = quaternionToEuler(quat);

      expect(euler.x).toBeCloseTo(0, 5);
      expect(euler.y).toBeCloseTo(0, 5);
      expect(euler.z).toBeCloseTo(0, 5);
    });

    it("should convert 90-degree X rotation quaternion correctly", () => {
      const quat: Quat = {
        w: Math.cos(Math.PI / 4),
        x: Math.sin(Math.PI / 4),
        y: 0,
        z: 0,
      };
      const euler = quaternionToEuler(quat);

      expect(euler.x).toBeCloseTo(90, 1);
      expect(euler.y).toBeCloseTo(0, 1);
      expect(euler.z).toBeCloseTo(0, 1);
    });

    it("should convert 90-degree Y rotation quaternion correctly", () => {
      const quat: Quat = {
        w: Math.cos(Math.PI / 4),
        x: 0,
        y: Math.sin(Math.PI / 4),
        z: 0,
      };
      const euler = quaternionToEuler(quat);

      expect(euler.x).toBeCloseTo(0, 1);
      expect(euler.y).toBeCloseTo(90, 1);
      expect(euler.z).toBeCloseTo(0, 1);
    });

    it("should convert 90-degree Z rotation quaternion correctly", () => {
      const quat: Quat = {
        w: Math.cos(Math.PI / 4),
        x: 0,
        y: 0,
        z: Math.sin(Math.PI / 4),
      };
      const euler = quaternionToEuler(quat);

      expect(euler.x).toBeCloseTo(0, 1);
      expect(euler.y).toBeCloseTo(0, 1);
      expect(euler.z).toBeCloseTo(90, 1);
    });

    it("should handle gimbal lock case (pitch = 90 degrees)", () => {
      const quat: Quat = {
        w: Math.cos(Math.PI / 4),
        x: 0,
        y: Math.sin(Math.PI / 4),
        z: 0,
      };
      const euler = quaternionToEuler(quat);

      expect(euler.y).toBeCloseTo(90, 1);
    });
  });

  describe("eulerToQuaternion", () => {
    it("should convert zero euler angles to identity quaternion", () => {
      const euler: Vec3 = { x: 0, y: 0, z: 0 };
      const quat = eulerToQuaternion(euler);

      expect(quat.w).toBeCloseTo(1, 5);
      expect(quat.x).toBeCloseTo(0, 5);
      expect(quat.y).toBeCloseTo(0, 5);
      expect(quat.z).toBeCloseTo(0, 5);
    });

    it("should convert 90-degree X rotation euler correctly", () => {
      const euler: Vec3 = { x: 90, y: 0, z: 0 };
      const quat = eulerToQuaternion(euler);

      expect(quat.w).toBeCloseTo(Math.cos(Math.PI / 4), 5);
      expect(quat.x).toBeCloseTo(Math.sin(Math.PI / 4), 5);
      expect(quat.y).toBeCloseTo(0, 5);
      expect(quat.z).toBeCloseTo(0, 5);
    });

    it("should convert 90-degree Y rotation euler correctly", () => {
      const euler: Vec3 = { x: 0, y: 90, z: 0 };
      const quat = eulerToQuaternion(euler);

      expect(quat.w).toBeCloseTo(Math.cos(Math.PI / 4), 5);
      expect(quat.x).toBeCloseTo(0, 5);
      expect(quat.y).toBeCloseTo(Math.sin(Math.PI / 4), 5);
      expect(quat.z).toBeCloseTo(0, 5);
    });

    it("should convert 90-degree Z rotation euler correctly", () => {
      const euler: Vec3 = { x: 0, y: 0, z: 90 };
      const quat = eulerToQuaternion(euler);

      expect(quat.w).toBeCloseTo(Math.cos(Math.PI / 4), 5);
      expect(quat.x).toBeCloseTo(0, 5);
      expect(quat.y).toBeCloseTo(0, 5);
      expect(quat.z).toBeCloseTo(Math.sin(Math.PI / 4), 5);
    });

    it("should convert 180-degree rotations correctly", () => {
      const euler: Vec3 = { x: 180, y: 0, z: 0 };
      const quat = eulerToQuaternion(euler);

      expect(quat.w).toBeCloseTo(0, 5);
      expect(quat.x).toBeCloseTo(1, 5);
    });

    it("should convert 360-degree rotation (equivalent to zero)", () => {
      const euler: Vec3 = { x: 360, y: 0, z: 0 };
      const quat = eulerToQuaternion(euler);

      expect(Math.abs(quat.w)).toBeCloseTo(1, 5);
      expect(Math.abs(quat.x)).toBeCloseTo(0, 5);
      expect(Math.abs(quat.y)).toBeCloseTo(0, 5);
      expect(Math.abs(quat.z)).toBeCloseTo(0, 5);
    });
  });

  describe("round-trip conversions", () => {
    it("should preserve values through euler -> quat -> euler conversion", () => {
      const originalEuler: Vec3 = { x: 45, y: 30, z: 60 };
      const quat = eulerToQuaternion(originalEuler);
      const resultEuler = quaternionToEuler(quat);

      expect(resultEuler.x).toBeCloseTo(originalEuler.x, 1);
      expect(resultEuler.y).toBeCloseTo(originalEuler.y, 1);
      expect(resultEuler.z).toBeCloseTo(originalEuler.z, 1);
    });

    it("should preserve zero angles through round-trip", () => {
      const originalEuler: Vec3 = { x: 0, y: 0, z: 0 };
      const quat = eulerToQuaternion(originalEuler);
      const resultEuler = quaternionToEuler(quat);

      expect(resultEuler.x).toBeCloseTo(0, 5);
      expect(resultEuler.y).toBeCloseTo(0, 5);
      expect(resultEuler.z).toBeCloseTo(0, 5);
    });

    it("should preserve 90-degree angles through round-trip", () => {
      const testCases: Vec3[] = [
        { x: 90, y: 0, z: 0 },
        { x: 0, y: 90, z: 0 },
        { x: 0, y: 0, z: 90 },
      ];

      testCases.forEach((originalEuler) => {
        const quat = eulerToQuaternion(originalEuler);
        const resultEuler = quaternionToEuler(quat);

        expect(resultEuler.x).toBeCloseTo(originalEuler.x, 1);
        expect(resultEuler.y).toBeCloseTo(originalEuler.y, 1);
        expect(resultEuler.z).toBeCloseTo(originalEuler.z, 1);
      });
    });

    it("should preserve combined rotations through round-trip", () => {
      const testCases: Vec3[] = [
        { x: 30, y: 45, z: 60 },
        { x: -30, y: -45, z: -60 },
        { x: 15, y: 75, z: 30 },
      ];

      testCases.forEach((originalEuler) => {
        const quat = eulerToQuaternion(originalEuler);
        const resultEuler = quaternionToEuler(quat);

        expect(resultEuler.x).toBeCloseTo(originalEuler.x, 1);
        expect(resultEuler.y).toBeCloseTo(originalEuler.y, 1);
        expect(resultEuler.z).toBeCloseTo(originalEuler.z, 1);
      });
    });

    it("should handle negative angles correctly", () => {
      const originalEuler: Vec3 = { x: -45, y: -30, z: -60 };
      const quat = eulerToQuaternion(originalEuler);
      const resultEuler = quaternionToEuler(quat);

      expect(resultEuler.x).toBeCloseTo(originalEuler.x, 1);
      expect(resultEuler.y).toBeCloseTo(originalEuler.y, 1);
      expect(resultEuler.z).toBeCloseTo(originalEuler.z, 1);
    });
  });

  describe("edge cases", () => {
    it("should handle small angles correctly", () => {
      const euler: Vec3 = { x: 0.1, y: 0.1, z: 0.1 };
      const quat = eulerToQuaternion(euler);
      const resultEuler = quaternionToEuler(quat);

      expect(resultEuler.x).toBeCloseTo(euler.x, 2);
      expect(resultEuler.y).toBeCloseTo(euler.y, 2);
      expect(resultEuler.z).toBeCloseTo(euler.z, 2);
    });

    it("should handle very small angles near zero", () => {
      const euler: Vec3 = { x: 0.001, y: 0.001, z: 0.001 };
      const quat = eulerToQuaternion(euler);
      const resultEuler = quaternionToEuler(quat);

      expect(resultEuler.x).toBeCloseTo(euler.x, 3);
      expect(resultEuler.y).toBeCloseTo(euler.y, 3);
      expect(resultEuler.z).toBeCloseTo(euler.z, 3);
    });
  });

  describe("matrixToTransform", () => {
    it("should decompose identity matrix to zero position, rotation, and unit scale", () => {
      const identityMatrix = new Matrix4().identity().toArray();
      const transform = matrixToTransform(identityMatrix);

      expect(transform.position.x).toBeCloseTo(0, 5);
      expect(transform.position.y).toBeCloseTo(0, 5);
      expect(transform.position.z).toBeCloseTo(0, 5);
      expect(transform.rotation.x).toBeCloseTo(0, 5);
      expect(transform.rotation.y).toBeCloseTo(0, 5);
      expect(transform.rotation.z).toBeCloseTo(0, 5);
      expect(transform.scale.x).toBeCloseTo(1, 5);
      expect(transform.scale.y).toBeCloseTo(1, 5);
      expect(transform.scale.z).toBeCloseTo(1, 5);
    });

    it("should decompose translation correctly", () => {
      const matrix = new Matrix4().makeTranslation(5, 10, 15).toArray();
      const transform = matrixToTransform(matrix);

      expect(transform.position.x).toBeCloseTo(5, 5);
      expect(transform.position.y).toBeCloseTo(10, 5);
      expect(transform.position.z).toBeCloseTo(15, 5);
    });

    it("should decompose rotation correctly", () => {
      const matrix = new Matrix4().makeRotationY(Math.PI / 2).toArray();
      const transform = matrixToTransform(matrix);

      expect(transform.rotation.y).toBeCloseTo(90, 1);
    });

    it("should decompose scale correctly", () => {
      const matrix = new Matrix4().makeScale(2, 3, 4).toArray();
      const transform = matrixToTransform(matrix);

      expect(transform.scale.x).toBeCloseTo(2, 5);
      expect(transform.scale.y).toBeCloseTo(3, 5);
      expect(transform.scale.z).toBeCloseTo(4, 5);
    });
  });

  describe("transformToMatrix", () => {
    it("should compose identity transform to identity matrix", () => {
      const position: Vec3 = { x: 0, y: 0, z: 0 };
      const rotation: Vec3 = { x: 0, y: 0, z: 0 };
      const scale: Vec3 = { x: 1, y: 1, z: 1 };

      const matrix = transformToMatrix(position, rotation, scale);
      const identityMatrix = new Matrix4().identity().toArray();

      matrix.forEach((value, index) => {
        expect(value).toBeCloseTo(identityMatrix[index], 5);
      });
    });

    it("should compose translation correctly", () => {
      const position: Vec3 = { x: 5, y: 10, z: 15 };
      const rotation: Vec3 = { x: 0, y: 0, z: 0 };
      const scale: Vec3 = { x: 1, y: 1, z: 1 };

      const matrix = transformToMatrix(position, rotation, scale);
      const expectedMatrix = new Matrix4().makeTranslation(5, 10, 15).toArray();

      matrix.forEach((value, index) => {
        expect(value).toBeCloseTo(expectedMatrix[index], 5);
      });
    });

    it("should compose rotation correctly", () => {
      const position: Vec3 = { x: 0, y: 0, z: 0 };
      const rotation: Vec3 = { x: 0, y: 90, z: 0 };
      const scale: Vec3 = { x: 1, y: 1, z: 1 };

      const matrix = transformToMatrix(position, rotation, scale);
      const expectedMatrix = new Matrix4().makeRotationY(Math.PI / 2).toArray();

      matrix.forEach((value, index) => {
        expect(value).toBeCloseTo(expectedMatrix[index], 5);
      });
    });

    it("should compose scale correctly", () => {
      const position: Vec3 = { x: 0, y: 0, z: 0 };
      const rotation: Vec3 = { x: 0, y: 0, z: 0 };
      const scale: Vec3 = { x: 2, y: 3, z: 4 };

      const matrix = transformToMatrix(position, rotation, scale);
      const expectedMatrix = new Matrix4().makeScale(2, 3, 4).toArray();

      matrix.forEach((value, index) => {
        expect(value).toBeCloseTo(expectedMatrix[index], 5);
      });
    });
  });

  describe("matrix round-trip conversions", () => {
    it("should preserve values through transform -> matrix -> transform conversion", () => {
      const originalPosition: Vec3 = { x: 5, y: 10, z: 15 };
      const originalRotation: Vec3 = { x: 45, y: 30, z: 60 };
      const originalScale: Vec3 = { x: 2, y: 3, z: 4 };

      const matrix = transformToMatrix(
        originalPosition,
        originalRotation,
        originalScale,
      );
      const result = matrixToTransform(matrix);

      expect(result.position.x).toBeCloseTo(originalPosition.x, 5);
      expect(result.position.y).toBeCloseTo(originalPosition.y, 5);
      expect(result.position.z).toBeCloseTo(originalPosition.z, 5);
      expect(result.rotation.x).toBeCloseTo(originalRotation.x, 1);
      expect(result.rotation.y).toBeCloseTo(originalRotation.y, 1);
      expect(result.rotation.z).toBeCloseTo(originalRotation.z, 1);
      expect(result.scale.x).toBeCloseTo(originalScale.x, 5);
      expect(result.scale.y).toBeCloseTo(originalScale.y, 5);
      expect(result.scale.z).toBeCloseTo(originalScale.z, 5);
    });

    it("should preserve identity through round-trip", () => {
      const originalPosition: Vec3 = { x: 0, y: 0, z: 0 };
      const originalRotation: Vec3 = { x: 0, y: 0, z: 0 };
      const originalScale: Vec3 = { x: 1, y: 1, z: 1 };

      const matrix = transformToMatrix(
        originalPosition,
        originalRotation,
        originalScale,
      );
      const result = matrixToTransform(matrix);

      expect(result.position.x).toBeCloseTo(0, 5);
      expect(result.position.y).toBeCloseTo(0, 5);
      expect(result.position.z).toBeCloseTo(0, 5);
      expect(result.rotation.x).toBeCloseTo(0, 5);
      expect(result.rotation.y).toBeCloseTo(0, 5);
      expect(result.rotation.z).toBeCloseTo(0, 5);
      expect(result.scale.x).toBeCloseTo(1, 5);
      expect(result.scale.y).toBeCloseTo(1, 5);
      expect(result.scale.z).toBeCloseTo(1, 5);
    });
  });

  describe("transformToMatrixLookAt", () => {
    it("should create a matrix looking at origin from positive Z", () => {
      const position: Vec3 = { x: 0, y: 0, z: 10 };
      const target: Vec3 = { x: 0, y: 0, z: 0 };
      const up: Vec3 = { x: 0, y: 1, z: 0 };
      const scale: Vec3 = { x: 1, y: 1, z: 1 };

      const matrix = transformToMatrixLookAt(position, target, up, scale);
      const transform = matrixToTransform(matrix);

      expect(transform.position.x).toBeCloseTo(0, 5);
      expect(transform.position.y).toBeCloseTo(0, 5);
      expect(transform.position.z).toBeCloseTo(10, 5);
    });

    it("should create a matrix with correct scale", () => {
      const position: Vec3 = { x: 0, y: 0, z: 10 };
      const target: Vec3 = { x: 0, y: 0, z: 0 };
      const up: Vec3 = { x: 0, y: 1, z: 0 };
      const scale: Vec3 = { x: 2, y: 3, z: 4 };

      const matrix = transformToMatrixLookAt(position, target, up, scale);
      const transform = matrixToTransform(matrix);

      expect(transform.scale.x).toBeCloseTo(2, 5);
      expect(transform.scale.y).toBeCloseTo(3, 5);
      expect(transform.scale.z).toBeCloseTo(4, 5);
    });

    it("should look at target from offset position", () => {
      const position: Vec3 = { x: 5, y: 5, z: 5 };
      const target: Vec3 = { x: 0, y: 0, z: 0 };
      const up: Vec3 = { x: 0, y: 1, z: 0 };
      const scale: Vec3 = { x: 1, y: 1, z: 1 };

      const matrix = transformToMatrixLookAt(position, target, up, scale);
      const transform = matrixToTransform(matrix);

      expect(transform.position.x).toBeCloseTo(5, 5);
      expect(transform.position.y).toBeCloseTo(5, 5);
      expect(transform.position.z).toBeCloseTo(5, 5);
    });
  });

  describe("computeWorldMatrix", () => {
    const createBlock = (
      clientId: string,
      matrix: Matrix4Tuple,
      parentId?: string,
    ): Block => ({
      type: "object3d",
      name: `Block ${clientId}`,
      client_id: clientId,
      metadata: { matrix },
      parent_block_client_id: parentId,
    });

    it("should return identity matrix for non-existent block", () => {
      const blocks = new Map<string, Block>();
      const result = computeWorldMatrix("non-existent", blocks);

      const identity = new Matrix4().identity();
      expect(result.equals(identity)).toBe(true);
    });

    it("should return local matrix for root block (no parent)", () => {
      const translation = new Matrix4().makeTranslation(5, 10, 15);
      const block = createBlock(
        "block-1",
        translation.toArray() as Matrix4Tuple,
      );

      const blocks = new Map<string, Block>();
      blocks.set("block-1", block);

      const result = computeWorldMatrix("block-1", blocks);

      expect(result.elements[12]).toBeCloseTo(5, 5);
      expect(result.elements[13]).toBeCloseTo(10, 5);
      expect(result.elements[14]).toBeCloseTo(15, 5);
    });

    it("should compute world matrix for single-level hierarchy", () => {
      const parentTranslation = new Matrix4().makeTranslation(10, 0, 0);
      const childTranslation = new Matrix4().makeTranslation(5, 0, 0);

      const parent = createBlock(
        "parent",
        parentTranslation.toArray() as Matrix4Tuple,
      );
      const child = createBlock(
        "child",
        childTranslation.toArray() as Matrix4Tuple,
        "parent",
      );

      const blocks = new Map<string, Block>();
      blocks.set("parent", parent);
      blocks.set("child", child);

      const result = computeWorldMatrix("child", blocks);

      // World position should be parent(10) + child(5) = 15
      expect(result.elements[12]).toBeCloseTo(15, 5);
      expect(result.elements[13]).toBeCloseTo(0, 5);
      expect(result.elements[14]).toBeCloseTo(0, 5);
    });

    it("should compute world matrix for multi-level hierarchy", () => {
      const grandparentTranslation = new Matrix4().makeTranslation(10, 0, 0);
      const parentTranslation = new Matrix4().makeTranslation(5, 5, 0);
      const childTranslation = new Matrix4().makeTranslation(2, 2, 2);

      const grandparent = createBlock(
        "grandparent",
        grandparentTranslation.toArray() as Matrix4Tuple,
      );
      const parent = createBlock(
        "parent",
        parentTranslation.toArray() as Matrix4Tuple,
        "grandparent",
      );
      const child = createBlock(
        "child",
        childTranslation.toArray() as Matrix4Tuple,
        "parent",
      );

      const blocks = new Map<string, Block>();
      blocks.set("grandparent", grandparent);
      blocks.set("parent", parent);
      blocks.set("child", child);

      const result = computeWorldMatrix("child", blocks);

      // World position: grandparent(10,0,0) + parent(5,5,0) + child(2,2,2) = (17,7,2)
      expect(result.elements[12]).toBeCloseTo(17, 5);
      expect(result.elements[13]).toBeCloseTo(7, 5);
      expect(result.elements[14]).toBeCloseTo(2, 5);
    });

    it("should handle rotation in hierarchy", () => {
      // Parent rotated 90 degrees around Y
      const parentRotation = new Matrix4().makeRotationY(Math.PI / 2);
      // Child translated 10 units along X (local)
      const childTranslation = new Matrix4().makeTranslation(10, 0, 0);

      const parent = createBlock(
        "parent",
        parentRotation.toArray() as Matrix4Tuple,
      );
      const child = createBlock(
        "child",
        childTranslation.toArray() as Matrix4Tuple,
        "parent",
      );

      const blocks = new Map<string, Block>();
      blocks.set("parent", parent);
      blocks.set("child", child);

      const result = computeWorldMatrix("child", blocks);

      // Child's local X becomes world Z after 90-degree Y rotation
      expect(result.elements[12]).toBeCloseTo(0, 5);
      expect(result.elements[13]).toBeCloseTo(0, 5);
      expect(result.elements[14]).toBeCloseTo(-10, 5);
    });
  });

  describe("worldToLocalMatrix", () => {
    const createBlock = (
      clientId: string,
      matrix: Matrix4Tuple,
      parentId?: string,
    ): Block => ({
      type: "object3d",
      name: `Block ${clientId}`,
      client_id: clientId,
      metadata: { matrix },
      parent_block_client_id: parentId,
    });

    it("should return same matrix when no parent (root block)", () => {
      const worldMatrix = new Matrix4().makeTranslation(5, 10, 15);
      const blocks = new Map<string, Block>();

      const result = worldToLocalMatrix(worldMatrix, null, blocks);

      expect(result.elements[12]).toBeCloseTo(5, 5);
      expect(result.elements[13]).toBeCloseTo(10, 5);
      expect(result.elements[14]).toBeCloseTo(15, 5);
    });

    it("should return same matrix when parentId is undefined", () => {
      const worldMatrix = new Matrix4().makeTranslation(5, 10, 15);
      const blocks = new Map<string, Block>();

      const result = worldToLocalMatrix(worldMatrix, undefined, blocks);

      expect(result.elements[12]).toBeCloseTo(5, 5);
      expect(result.elements[13]).toBeCloseTo(10, 5);
      expect(result.elements[14]).toBeCloseTo(15, 5);
    });

    it("should compute local matrix relative to parent", () => {
      const parentTranslation = new Matrix4().makeTranslation(10, 0, 0);
      const parent = createBlock(
        "parent",
        parentTranslation.toArray() as Matrix4Tuple,
      );

      const blocks = new Map<string, Block>();
      blocks.set("parent", parent);

      // World position is (15, 5, 0), parent is at (10, 0, 0)
      // Local should be (5, 5, 0)
      const worldMatrix = new Matrix4().makeTranslation(15, 5, 0);
      const result = worldToLocalMatrix(worldMatrix, "parent", blocks);

      expect(result.elements[12]).toBeCloseTo(5, 5);
      expect(result.elements[13]).toBeCloseTo(5, 5);
      expect(result.elements[14]).toBeCloseTo(0, 5);
    });

    it("should compute local matrix with rotated parent", () => {
      // Parent rotated 90 degrees around Y
      const parentRotation = new Matrix4().makeRotationY(Math.PI / 2);
      const parent = createBlock(
        "parent",
        parentRotation.toArray() as Matrix4Tuple,
      );

      const blocks = new Map<string, Block>();
      blocks.set("parent", parent);

      // World position at (0, 0, -10) with parent rotated 90 degrees
      // Local should be (10, 0, 0) - reversing the rotation effect
      const worldMatrix = new Matrix4().makeTranslation(0, 0, -10);
      const result = worldToLocalMatrix(worldMatrix, "parent", blocks);

      expect(result.elements[12]).toBeCloseTo(10, 5);
      expect(result.elements[13]).toBeCloseTo(0, 5);
      expect(result.elements[14]).toBeCloseTo(0, 5);
    });

    it("should be inverse of computeWorldMatrix", () => {
      const parentTranslation = new Matrix4().makeTranslation(10, 5, 3);
      const childLocal = new Matrix4().makeTranslation(5, 2, 1);

      const parent = createBlock(
        "parent",
        parentTranslation.toArray() as Matrix4Tuple,
      );
      const child = createBlock(
        "child",
        childLocal.toArray() as Matrix4Tuple,
        "parent",
      );

      const blocks = new Map<string, Block>();
      blocks.set("parent", parent);
      blocks.set("child", child);

      // Get world matrix
      const worldMatrix = computeWorldMatrix("child", blocks);

      // Convert back to local
      const recoveredLocal = worldToLocalMatrix(worldMatrix, "parent", blocks);

      // Should match original local matrix
      expect(recoveredLocal.elements[12]).toBeCloseTo(
        childLocal.elements[12],
        5,
      );
      expect(recoveredLocal.elements[13]).toBeCloseTo(
        childLocal.elements[13],
        5,
      );
      expect(recoveredLocal.elements[14]).toBeCloseTo(
        childLocal.elements[14],
        5,
      );
    });

    it("should handle multi-level hierarchy correctly", () => {
      const grandparentTranslation = new Matrix4().makeTranslation(10, 0, 0);
      const parentTranslation = new Matrix4().makeTranslation(5, 5, 0);

      const grandparent = createBlock(
        "grandparent",
        grandparentTranslation.toArray() as Matrix4Tuple,
      );
      const parent = createBlock(
        "parent",
        parentTranslation.toArray() as Matrix4Tuple,
        "grandparent",
      );

      const blocks = new Map<string, Block>();
      blocks.set("grandparent", grandparent);
      blocks.set("parent", parent);

      // World position is (20, 10, 5)
      // Parent's world position is (15, 5, 0)
      // Local relative to parent should be (5, 5, 5)
      const worldMatrix = new Matrix4().makeTranslation(20, 10, 5);
      const result = worldToLocalMatrix(worldMatrix, "parent", blocks);

      expect(result.elements[12]).toBeCloseTo(5, 5);
      expect(result.elements[13]).toBeCloseTo(5, 5);
      expect(result.elements[14]).toBeCloseTo(5, 5);
    });
  });
});
