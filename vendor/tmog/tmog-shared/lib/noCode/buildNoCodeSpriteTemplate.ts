import { ENTITY_DEFS, ENTITY_TYPE_MAP, type EntityType } from "@tmog/nocode";
import { getNoCodeSpriteUrl } from "@shared/constants/noCodeSprites";
import type { ElementTemplate } from "@shared/types/element";

const IDENTITY_MATRIX: number[] = [
  1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1,
];

export function buildNoCodeSpriteTemplate(
  entityType: EntityType,
): ElementTemplate {
  const def = ENTITY_DEFS[entityType];
  const mapping = ENTITY_TYPE_MAP[entityType];
  const width = def.w;
  const height = def.h;

  const components: ElementTemplate["components"] = [
    {
      type: "mesh",
      metadata: {
        mesh: { type: "plane", width, height },
      },
    },
    {
      type: "material",
      metadata: {
        material: {
          type: "basic",
          color: "#ffffff",
          opacity: 1,
          transparent: true,
          textureUrl: getNoCodeSpriteUrl(entityType),
          textureFiltering: "nearest",
        },
      },
    },
  ];

  if (def.hasBehaviour || entityType === "hero") {
    components.push(
      {
        type: "collider",
        metadata: {
          collider: {
            shape: "cuboid",
            width,
            height,
            depth: 5,
            radius: 0.5,
            trigger: false,
            friction: 0.5,
            restitution: 0,
          },
        },
      },
      {
        type: "rigidbody",
        metadata: {
          rigidbody: {
            rigidbodyType: "kinematic_position_based",
            mass: 1,
            linearDamping: 0,
            angularDamping: 0,
            lockTranslation: false,
            lockRotation: true,
            ccd: false,
          },
        },
      },
    );
  }

  return {
    type: "object3d",
    name: mapping.elementName,
    metadata: {
      object3d: { matrix: IDENTITY_MATRIX },
    },
    components,
  };
}
