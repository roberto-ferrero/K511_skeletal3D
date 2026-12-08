import {
  BufferGeometry,
  Path,
  RingGeometry,
  Shape,
  ShapeGeometry,
} from "three";
import type { MeshMetadata } from "@shared/types/pageGraph";

// 2D shape mesh types that support a border outline.
const SHAPE_TYPES = ["rectangle", "circle", "triangle", "polygon"] as const;

export function isShapeMesh(metadata: MeshMetadata): boolean {
  return (SHAPE_TYPES as readonly string[]).includes(metadata.type);
}

// Flat meshes that should render double-sided (planes + 2D shapes).
const FLAT_MESH_TYPES = ["plane", ...SHAPE_TYPES];

export function isFlatMeshType(meshType?: string): boolean {
  return !!meshType && FLAT_MESH_TYPES.includes(meshType);
}

function rectPath(
  w: number,
  h: number,
  reverse = false,
): Array<[number, number]> {
  const x = w / 2;
  const y = h / 2;
  const pts: Array<[number, number]> = [
    [-x, -y],
    [x, -y],
    [x, y],
    [-x, y],
  ];
  return reverse ? pts.reverse() : pts;
}

function trianglePath(
  w: number,
  h: number,
  reverse = false,
): Array<[number, number]> {
  const pts: Array<[number, number]> = [
    [-w / 2, -h / 2],
    [w / 2, -h / 2],
    [0, h / 2],
  ];
  return reverse ? pts.reverse() : pts;
}

function frameFromContours(
  outer: Array<[number, number]>,
  hole: Array<[number, number]>,
): ShapeGeometry {
  const shape = new Shape();
  shape.moveTo(outer[0][0], outer[0][1]);
  for (let i = 1; i < outer.length; i++) shape.lineTo(outer[i][0], outer[i][1]);
  shape.closePath();

  const path = new Path();
  path.moveTo(hole[0][0], hole[0][1]);
  for (let i = 1; i < hole.length; i++) path.lineTo(hole[i][0], hole[i][1]);
  path.closePath();
  shape.holes.push(path);

  return new ShapeGeometry(shape);
}

/**
 * Builds a flat BORDER FRAME geometry (an outline ring with a hole) for a 2D
 * shape, coplanar with the fill. Unlike a solid enlarged shape, a frame never
 * overlaps or occludes the fill, so it reads correctly from BOTH sides.
 * Returns null for non-shape meshes or non-positive border widths.
 */
export function createBorderGeometry(
  metadata: MeshMetadata,
  borderWidth: number,
): BufferGeometry | null {
  if (borderWidth <= 0 || !isShapeMesh(metadata)) {
    return null;
  }

  switch (metadata.type) {
    case "rectangle":
      return frameFromContours(
        rectPath(
          metadata.width + borderWidth * 2,
          metadata.height + borderWidth * 2,
        ),
        rectPath(metadata.width, metadata.height, true),
      );
    case "triangle":
      return frameFromContours(
        trianglePath(
          metadata.width + borderWidth * 2,
          metadata.height + borderWidth * 2,
        ),
        trianglePath(metadata.width, metadata.height, true),
      );
    case "circle":
      // RingGeometry(inner, outer, segments) — inner edge matches the fill.
      return new RingGeometry(
        metadata.radius,
        metadata.radius + borderWidth,
        48,
      );
    case "polygon":
      return new RingGeometry(
        metadata.radius,
        metadata.radius + borderWidth,
        Math.max(3, metadata.sides),
      );
    default:
      return null;
  }
}
