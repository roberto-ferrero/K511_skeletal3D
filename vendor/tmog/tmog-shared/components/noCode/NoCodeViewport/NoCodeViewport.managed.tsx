import type { ReactNode } from "react";
import { Canvas } from "@react-three/fiber";
import type { SceneMode } from "@shared/types/pageGraph";
import type { EntityType, WorldEntity } from "@tmog/nocode";
import { NOCODE_STAGE_ID } from "@shared/lib/noCode/stageCoords";

import { NoCodeViewportScene } from "./NoCodeViewportScene.managed";
import { useViewportFitScale } from "./useViewportFitScale";

export type NoCodeViewportProps = {
  entities: WorldEntity[];
  canvasWidth?: number;
  canvasHeight?: number;
  sceneMode?: SceneMode;
  showGrid?: boolean;
  ghost?: { x: number; y: number; type: EntityType } | null;
  className?: string;
  fitToContainer?: boolean;
  children?: ReactNode;
};

const DEFAULT_WIDTH = 1920;
const DEFAULT_HEIGHT = 1080;

export function NoCodeViewport({
  entities,
  canvasWidth = DEFAULT_WIDTH,
  canvasHeight = DEFAULT_HEIGHT,
  sceneMode = "2d",
  showGrid = true,
  ghost = null,
  className,
  fitToContainer = true,
  children,
}: NoCodeViewportProps) {
  const { containerRef, scale, displayWidth, displayHeight } =
    useViewportFitScale(canvasWidth, canvasHeight);

  const sceneProps = {
    entities,
    canvasWidth,
    canvasHeight,
    sceneMode,
    showGrid,
    ghost,
  };

  if (!fitToContainer) {
    return (
      <div
        className={className}
        style={{
          width: canvasWidth,
          height: canvasHeight,
          position: "relative",
        }}
      >
        <Canvas
          className="nocode-viewport-canvas absolute inset-0"
          gl={{ alpha: true, antialias: true }}
          style={{ background: "transparent", pointerEvents: "none" }}
          onCreated={({ events }) => events.disconnect?.()}
        >
          <NoCodeViewportScene {...sceneProps} />
        </Canvas>
        {children}
      </div>
    );
  }

  return (
    <div
      ref={containerRef}
      className={`relative h-full w-full ${className ?? ""}`}
    >
      <div
        id={NOCODE_STAGE_ID}
        data-canvas-width={canvasWidth}
        data-canvas-height={canvasHeight}
        className="absolute left-1/2 top-1/2 -translate-x-1/2 -translate-y-1/2"
        style={{ width: displayWidth, height: displayHeight }}
      >
        <Canvas
          className="nocode-viewport-canvas absolute inset-0 z-0 h-full w-full"
          gl={{ alpha: true, antialias: true }}
          style={{ background: "transparent", pointerEvents: "none" }}
          onCreated={({ events }) => events.disconnect?.()}
        >
          <NoCodeViewportScene {...sceneProps} />
        </Canvas>

        <div
          className="pointer-events-none absolute left-0 top-0 z-20 origin-top-left overflow-visible"
          style={{
            width: canvasWidth,
            height: canvasHeight,
            transform: `scale(${scale})`,
          }}
        >
          {children}
        </div>
      </div>
    </div>
  );
}
