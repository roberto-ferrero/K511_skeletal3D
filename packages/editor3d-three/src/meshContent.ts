import { MeshStandardMaterial, type Object3D } from "three";
import {
  identityTransform,
  type MeshAsset,
  type MeshElement,
} from "@k511/core";
import { glbPartsToAssembly, resourcePart } from "./assemblyComposition";

/** Static topology becomes private editable elements, never library instances. */
export function meshElements(
  asset: MeshAsset,
  source?: Object3D,
): MeshElement[] {
  if (asset.elements) return JSON.parse(JSON.stringify(asset.elements));
  if (asset.source.type !== "resource" || asset.source.part || !source)
    return [
      {
        id: "content",
        name: asset.name,
        source: asset.source,
        material: asset.material,
        transform: identityTransform(),
        visible: true,
        ...(asset.overrideMaterial === undefined
          ? {}
          : { overrideMaterial: asset.overrideMaterial }),
      },
    ];
  let next = 0;
  const parts = glbPartsToAssembly(
    source,
    asset.source.resourceId,
    "private-content",
    asset.name,
    () => "part-" + next++,
  );
  return parts.assembly.nodes.map((node, index) => {
    const part = parts.partAssets[index] as MeshAsset;
    const sourcePart =
      part.source.type === "resource" && part.source.part
        ? resourcePart(source, part.source.part)
        : null;
    const material =
      sourcePart &&
      (Array.isArray(sourcePart.material)
        ? sourcePart.material[0]
        : sourcePart.material);
    const surface = material as MeshStandardMaterial | null;
    return {
      id: node.id,
      name: node.name,
      source: part.source,
      material: {
        color: surface?.color ? "#" + surface.color.getHexString() : "#ffffff",
        ...(typeof surface?.roughness === "number"
          ? { roughness: surface.roughness }
          : {}),
        ...(typeof surface?.metalness === "number"
          ? { metalness: surface.metalness }
          : {}),
      },
      transform: node.transform,
      visible: node.visible,
    };
  });
}
