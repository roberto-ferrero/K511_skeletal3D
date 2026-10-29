import {
  BoxGeometry,
  BufferGeometry,
  CylinderGeometry,
  PlaneGeometry,
  SphereGeometry,
} from "three";
import type { PrimitiveShape } from "@k511/core";
/** One immutable geometry per used shape; sweep only after scene reconciliation. */
export class PrimitiveGeometryPool {
  private geometries = new Map<PrimitiveShape, BufferGeometry>();
  get(shape: PrimitiveShape) {
    let geometry = this.geometries.get(shape);
    if (!geometry) {
      switch (shape) {
        case "sphere":
          geometry = new SphereGeometry(0.5, 24, 16);
          break;
        case "cylinder":
          geometry = new CylinderGeometry(0.5, 0.5, 1, 24);
          break;
        case "plane":
          geometry = new PlaneGeometry(1, 1);
          break;
        default:
          geometry = new BoxGeometry(1, 1, 1);
      }
      this.geometries.set(shape, geometry);
    }
    return geometry;
  }
  sweep(used: Set<BufferGeometry>) {
    for (const [shape, geometry] of this.geometries)
      if (!used.has(geometry)) {
        geometry.dispose();
        this.geometries.delete(shape);
      }
  }
  dispose() {
    this.sweep(new Set());
  }
}
