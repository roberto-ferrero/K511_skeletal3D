import { DoubleSide } from "three";
import {
  ENTITY_DEFS,
  editorSizeToWorld,
  editorSpriteCenterToWorld,
  type EntityType,
  type SceneMode,
  type WorldEntity,
} from "@tmog/nocode";
import { getNoCodeSpriteUrl } from "@shared/constants/noCodeSprites";

import { useNoCodeSpriteTexture } from "./useNoCodeSpriteTexture";

type Props = {
  entity: WorldEntity;
  canvasWidth: number;
  canvasHeight: number;
  sceneMode: SceneMode;
  opacity?: number;
};

export function NoCodeEntitySprite({
  entity,
  canvasWidth,
  canvasHeight,
  sceneMode,
  opacity = 1,
}: Props) {
  const def = ENTITY_DEFS[entity.type];
  // Hook must run even when def is missing (stable hook order).
  const { texture, failed } = useNoCodeSpriteTexture(
    def ? getNoCodeSpriteUrl(entity.type as EntityType) : "",
  );

  if (!def) return null;

  const world = editorSpriteCenterToWorld(
    entity.x,
    entity.y,
    def.w,
    def.h,
    canvasWidth,
    canvasHeight,
    sceneMode,
  );

  const scaleX = editorSizeToWorld(def.w);
  const scaleY = editorSizeToWorld(def.h);
  const rotationX = sceneMode === "3d" ? -Math.PI / 2 : 0;

  return (
    <mesh
      name={`nocode-entity:${entity.id}`}
      position={[world.x, world.y, world.z]}
      rotation={[rotationX, 0, 0]}
      scale={[scaleX, scaleY, 1]}
    >
      <planeGeometry args={[1, 1]} />
      <meshBasicMaterial
        map={failed ? undefined : (texture ?? undefined)}
        color={failed || !texture ? def.placeholderColor : "#ffffff"}
        side={DoubleSide}
        transparent
        toneMapped={false}
        alphaTest={failed || !texture ? undefined : 0.02}
        opacity={failed || !texture ? 0.9 * opacity : opacity}
      />
    </mesh>
  );
}
