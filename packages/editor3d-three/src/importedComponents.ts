import { Bone, Mesh, MeshStandardMaterial, type Object3D } from "three";
import {
  transformSchema,
  type Transform,
  type ImportedComponentOverride,
} from "@k511/core";
export type ImportedComponent = {
  id: string;
  name: string;
  nodePath: number[];
  parentId: string | null;
  kind: "mesh" | "bone" | "group";
  transform: Transform;
  visible: boolean;
  material?: NonNullable<ImportedComponentOverride["material"]>;
};
export const importedNodeId = (path: readonly number[]) =>
  "node" + path.map((i) => "-" + i).join("");
export function importedNode(
  root: Object3D,
  path: readonly number[],
): Object3D | undefined {
  let node: Object3D | undefined = root;
  for (const index of path) node = node?.children[index];
  return node;
}
export function importedComponents(
  root: Object3D,
  overrides: readonly ImportedComponentOverride[] = [],
): ImportedComponent[] {
  const result: ImportedComponent[] = [];
  function visit(node: Object3D, nodePath: number[], parentId: string | null) {
    const id = importedNodeId(nodePath);
    const override = overrides.find((o) => importedNodeId(o.nodePath) === id);
    const surface =
      node instanceof Mesh
        ? ((Array.isArray(node.material)
            ? node.material[0]
            : node.material) as MeshStandardMaterial)
        : null;
    result.push({
      id,
      name: node.name || id,
      nodePath,
      parentId,
      kind:
        node instanceof Bone ? "bone" : node instanceof Mesh ? "mesh" : "group",
      transform:
        override?.transform ??
        transformSchema.parse({
          position: node.position.toArray(),
          rotation: node.quaternion.toArray(),
          scale: node.scale.toArray(),
        }),
      visible: override?.visible ?? node.visible,
      ...(surface
        ? {
            material: override?.material ?? {
              color: surface.color
                ? "#" + surface.color.getHexString()
                : "#ffffff",
              ...(typeof surface.roughness === "number"
                ? { roughness: surface.roughness }
                : {}),
              ...(typeof surface.metalness === "number"
                ? { metalness: surface.metalness }
                : {}),
            },
          }
        : {}),
    });
    node.children.forEach((child, i) => visit(child, [...nodePath, i], id));
  }
  root.children.forEach((node, i) => visit(node, [i], null));
  return result;
}
export function applyImportedOverrides(
  root: Object3D,
  overrides: readonly ImportedComponentOverride[],
) {
  for (const override of overrides) {
    const node = importedNode(root, override.nodePath);
    if (!node) throw new Error("Imported component no longer exists.");
    if (override.transform) {
      node.position.fromArray(override.transform.position);
      node.quaternion.fromArray(override.transform.rotation);
      node.scale.fromArray(override.transform.scale);
      node.updateMatrix();
    }
    if (override.visible !== undefined) node.visible = override.visible;
    if (override.material && node instanceof Mesh) {
      for (const material of Array.isArray(node.material)
        ? node.material
        : [node.material]) {
        const surface = material as MeshStandardMaterial;
        surface.color?.set(override.material.color);
        if (override.material.roughness !== undefined)
          surface.roughness = override.material.roughness;
        if (override.material.metalness !== undefined)
          surface.metalness = override.material.metalness;
      }
    }
  }
  root.updateMatrixWorld(true);
}
