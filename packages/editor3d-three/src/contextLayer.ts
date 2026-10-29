import { Matrix4, Mesh, Plane, Vector3 } from "three";
import type { ProjectDocument } from "@k511/core";
import { SceneGraph, type SceneTarget } from "./sceneGraph";
import type { ResourceModels } from "./resourceModels";
export interface ViewportContext {
  document: ProjectDocument;
  target: SceneTarget;
}
export class ContextLayer {
  readonly graph: SceneGraph;
  readonly matrix = new Matrix4();
  constructor(context: ViewportContext, models?: ResourceModels) {
    this.graph = new SceneGraph(context.document, models);
    const target = this.graph.lookup(context.target);
    if (!target) {
      this.graph.dispose();
      throw new Error("Editing context no longer exists");
    }
    this.graph.root.updateMatrixWorld(true);
    this.matrix.copy(target.matrixWorld);
    if (Math.abs(this.matrix.determinant()) < 1e-12) {
      this.graph.dispose();
      throw new Error("Singular editing context");
    }
    // Hide only the active asset content; independently parented scene/definition siblings remain context.
    if (target.children[0]) target.children[0].visible = false;
    this.graph.root.traverse((object) => {
      if (!(object instanceof Mesh)) return;
      for (const material of Array.isArray(object.material)
        ? object.material
        : [object.material]) {
        material.transparent = true;
        material.opacity *= 0.18;
        material.depthWrite = false;
      }
    });
  }
  dispose() {
    this.graph.dispose();
  }
}
export function contextAllowsGizmo(matrix: Matrix4): boolean {
  const x = new Vector3().setFromMatrixColumn(matrix, 0),
    y = new Vector3().setFromMatrixColumn(matrix, 1),
    z = new Vector3().setFromMatrixColumn(matrix, 2);
  return (
    matrix.determinant() > 0 &&
    Math.abs(x.length() - y.length()) < 1e-7 &&
    Math.abs(x.length() - z.length()) < 1e-7 &&
    Math.abs(x.dot(y)) < 1e-7 &&
    Math.abs(x.dot(z)) < 1e-7 &&
    Math.abs(y.dot(z)) < 1e-7
  );
}
export function editingPlane(matrix: Matrix4): Plane {
  return new Plane(new Vector3(0, 1, 0), 0).applyMatrix4(matrix);
}
