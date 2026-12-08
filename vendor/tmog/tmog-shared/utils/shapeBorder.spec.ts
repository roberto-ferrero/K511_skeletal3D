import { BufferGeometry } from "three";
import type { MeshMetadata } from "../types/pageGraph";
import {
  createBorderGeometry,
  isShapeMesh,
  isFlatMeshType,
} from "./shapeBorder";

describe("shapeBorder", () => {
  describe("isShapeMesh", () => {
    it("is true for 2D shapes and false for primitives", () => {
      expect(isShapeMesh({ type: "rectangle", width: 1, height: 1 })).toBe(
        true,
      );
      expect(isShapeMesh({ type: "circle", radius: 1 })).toBe(true);
      expect(isShapeMesh({ type: "triangle", width: 1, height: 1 })).toBe(true);
      expect(isShapeMesh({ type: "polygon", radius: 1, sides: 5 })).toBe(true);
      expect(isShapeMesh({ type: "plane", width: 1, height: 1 })).toBe(false);
      expect(isShapeMesh({ type: "cube", width: 1, height: 1, depth: 1 })).toBe(
        false,
      );
    });
  });

  describe("isFlatMeshType", () => {
    it("includes plane and all 2D shapes", () => {
      ["plane", "rectangle", "circle", "triangle", "polygon"].forEach((t) =>
        expect(isFlatMeshType(t)).toBe(true),
      );
      expect(isFlatMeshType("cube")).toBe(false);
      expect(isFlatMeshType("sphere")).toBe(false);
      expect(isFlatMeshType(undefined)).toBe(false);
    });
  });

  describe("createBorderGeometry", () => {
    it("builds a frame geometry for every 2D shape", () => {
      const shapes: MeshMetadata[] = [
        { type: "rectangle", width: 100, height: 60 },
        { type: "triangle", width: 100, height: 100 },
        { type: "circle", radius: 50 },
        { type: "polygon", radius: 50, sides: 6 },
      ];
      for (const s of shapes) {
        expect(createBorderGeometry(s, 4)).toBeInstanceOf(BufferGeometry);
      }
    });

    it("returns null for non-positive width or non-shape meshes", () => {
      expect(
        createBorderGeometry({ type: "rectangle", width: 1, height: 1 }, 0),
      ).toBeNull();
      expect(
        createBorderGeometry({ type: "plane", width: 1, height: 1 }, 5),
      ).toBeNull();
    });
  });
});
