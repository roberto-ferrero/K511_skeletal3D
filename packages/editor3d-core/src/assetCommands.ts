import {
  assetSchema,
  identityTransform,
  type AssetDefinition,
  type ResourceRecord,
} from "./model";
import type { EditorCommand } from "./history";

export type MeshAsset = Extract<AssetDefinition, { kind: "mesh" }>;
export type PrimitiveShape = Extract<
  MeshAsset["source"],
  { type: "primitive" }
>["shape"];
export function primitiveAsset(
  id: string,
  name: string,
  shape: PrimitiveShape,
  material: MeshAsset["material"],
): MeshAsset {
  return assetSchema.parse({
    version: 1,
    kind: "mesh",
    id,
    name,
    revision: 1,
    source: { type: "primitive", shape },
    material,
  }) as MeshAsset;
}
/** The asset, metadata and first editable placement enter history atomically. */
export function addAsset(
  asset: AssetDefinition,
  instanceId: string,
  resource?: ResourceRecord,
): EditorCommand {
  return {
    label: "Add asset",
    apply(document) {
      const names = new Set(
        document.instances
          .filter((i) => i.parentId === null)
          .map((i) => i.name),
      );
      let name = asset.name;
      for (let suffix = 2; names.has(name); suffix++)
        name = asset.name.slice(0, 145) + " " + suffix;
      return {
        ...document,
        assets: [...document.assets, asset],
        resources: resource
          ? [...document.resources, resource]
          : document.resources,
        instances: [
          ...document.instances,
          {
            id: instanceId,
            name,
            assetId: asset.id,
            parentId: null,
            transform: identityTransform(),
            visible: true,
            overrides: [],
          },
        ],
      };
    },
  };
}
/** A new path: one point at the origin, ready to grow from there. */
export function pathAsset(id: string, name: string) {
  return assetSchema.parse({
    version: 1,
    kind: "path",
    id,
    name,
    revision: 1,
    closed: false,
    points: [
      {
        id: "point-1",
        position: [0, 0, 0],
        in: [-0.7, 0, 0],
        out: [0.7, 0, 0],
        mode: "smooth",
        tilt: 0,
      },
    ],
  }) as Extract<AssetDefinition, { kind: "path" }>;
}
