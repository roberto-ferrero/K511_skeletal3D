import { useLayoutEffect } from "react";
import { OrthographicCamera as DreiOrthographicCamera } from "@react-three/drei";
import { OrthographicCamera as ThreeOrthographicCamera } from "three";
import { useThree } from "@react-three/fiber";
import {
  getDefaultCameraPosition,
  getOrthoBounds,
} from "@shared/constants/sceneDefaults";
import type { SceneMode } from "@shared/types/pageGraph";

type Props = {
  canvasWidth: number;
  canvasHeight: number;
  sceneMode: SceneMode;
};

function applyOrthoFrustum(
  camera: ThreeOrthographicCamera,
  canvasWidth: number,
  canvasHeight: number,
  viewWidthPx: number,
  viewHeightPx: number,
): void {
  const bounds = getOrthoBounds(canvasWidth, canvasHeight);
  const worldAspect = canvasWidth / canvasHeight;
  const viewAspect = viewWidthPx / viewHeightPx;

  let frustumWidth = bounds.right - bounds.left;
  let frustumHeight = bounds.top - bounds.bottom;

  if (viewAspect > worldAspect) {
    frustumWidth = frustumHeight * viewAspect;
  } else {
    frustumHeight = frustumWidth / viewAspect;
  }

  const centerX = (bounds.left + bounds.right) / 2;
  const centerY = (bounds.bottom + bounds.top) / 2;

  camera.left = centerX - frustumWidth / 2;
  camera.right = centerX + frustumWidth / 2;
  camera.top = centerY + frustumHeight / 2;
  camera.bottom = centerY - frustumHeight / 2;
  camera.zoom = 1;
  camera.updateProjectionMatrix();
}

export function NoCodeOrthographicCamera({
  canvasWidth,
  canvasHeight,
  sceneMode,
}: Props) {
  const { camera, size } = useThree();
  const position = getDefaultCameraPosition(sceneMode);

  useLayoutEffect(() => {
    if (!(camera instanceof ThreeOrthographicCamera)) return;

    applyOrthoFrustum(
      camera,
      canvasWidth,
      canvasHeight,
      size.width,
      size.height,
    );
    camera.position.set(position.x, position.y, position.z);
    camera.lookAt(0, 0, 0);
    camera.updateMatrixWorld();
  }, [
    camera,
    canvasWidth,
    canvasHeight,
    position.x,
    position.y,
    position.z,
    size.height,
    size.width,
  ]);

  const bounds = getOrthoBounds(canvasWidth, canvasHeight);

  return (
    <DreiOrthographicCamera
      makeDefault
      manual
      position={[position.x, position.y, position.z]}
      left={bounds.left}
      right={bounds.right}
      top={bounds.top}
      bottom={bounds.bottom}
      near={0.1}
      far={1000}
      zoom={1}
    />
  );
}
