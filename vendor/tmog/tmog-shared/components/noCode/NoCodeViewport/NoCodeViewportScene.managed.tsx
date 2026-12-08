import { useEffect, useMemo } from "react";
import { Grid } from "@react-three/drei";
import { GRID } from "@tmog/nocode";
import { PIXELS_PER_UNIT } from "@shared/constants/sceneDefaults";
import type { SceneMode } from "@shared/types/pageGraph";
import type { EntityType, WorldEntity } from "@tmog/nocode";
import { getNoCodeSpriteUrl } from "@shared/constants/noCodeSprites";
import { preloadNoCodeSpriteTexture } from "@shared/utils/loadNoCodeSpriteTexture";

import { NoCodeEntitySprite } from "./NoCodeEntitySprite.managed";
import { NoCodeOrthographicCamera } from "./NoCodeOrthographicCamera.managed";

export type NoCodeViewportSceneProps = {
  entities: WorldEntity[];
  canvasWidth: number;
  canvasHeight: number;
  sceneMode: SceneMode;
  showGrid?: boolean;
  ghost?: { x: number; y: number; type: EntityType } | null;
};

export function NoCodeViewportScene({
  entities,
  canvasWidth,
  canvasHeight,
  sceneMode,
  showGrid = true,
  ghost = null,
}: NoCodeViewportSceneProps) {
  const preloadUrls = useMemo(() => {
    const urls = entities.map((entity) => getNoCodeSpriteUrl(entity.type));
    if (ghost) urls.push(getNoCodeSpriteUrl(ghost.type));
    return urls;
  }, [entities, ghost]);

  useEffect(() => {
    for (const url of preloadUrls) preloadNoCodeSpriteTexture(url);
  }, [preloadUrls]);

  const gridCellSize = GRID / PIXELS_PER_UNIT;
  const gridWorldWidth = canvasWidth / PIXELS_PER_UNIT;
  const gridWorldHeight = canvasHeight / PIXELS_PER_UNIT;

  return (
    <>
      <ambientLight intensity={1} />
      <NoCodeOrthographicCamera
        canvasWidth={canvasWidth}
        canvasHeight={canvasHeight}
        sceneMode={sceneMode}
      />
      {showGrid && (
        <Grid
          cellSize={gridCellSize}
          cellColor="#6e9ec4"
          sectionSize={gridCellSize * 4}
          sectionColor="#3584c1"
          fadeDistance={Math.max(gridWorldWidth, gridWorldHeight) * 2}
          fadeStrength={1}
          infiniteGrid={false}
          position={[0, 0, sceneMode === "3d" ? 0 : -0.01]}
          rotation={[sceneMode === "3d" ? -Math.PI / 2 : 0, 0, 0]}
        />
      )}
      {entities.map((entity) => (
        <NoCodeEntitySprite
          key={entity.id}
          entity={entity}
          canvasWidth={canvasWidth}
          canvasHeight={canvasHeight}
          sceneMode={sceneMode}
        />
      ))}
      {ghost && (
        <NoCodeEntitySprite
          key="ghost"
          entity={{ id: "__ghost__", type: ghost.type, x: ghost.x, y: ghost.y }}
          canvasWidth={canvasWidth}
          canvasHeight={canvasHeight}
          sceneMode={sceneMode}
          opacity={0.55}
        />
      )}
    </>
  );
}
