import { ENTITY_DEFS, type WorldEntity } from "@tmog/nocode";

export const NOCODE_STAGE_ID = "nocode-stage";

export const NOCODE_VIEWPORT_ZOOM = 2;

export function getNoCodeStage(): HTMLElement | null {
  return document.getElementById(NOCODE_STAGE_ID);
}

export function isPointInNoCodeStage(
  clientX: number,
  clientY: number,
): boolean {
  const stage = getNoCodeStage();
  if (!stage) {
    return false;
  }

  const rect = stage.getBoundingClientRect();
  return (
    clientX >= rect.left &&
    clientX <= rect.right &&
    clientY >= rect.top &&
    clientY <= rect.bottom
  );
}

export function clientToEditorCoords(
  clientX: number,
  clientY: number,
  canvasWidth: number,
  canvasHeight: number,
): { x: number; y: number } | null {
  const stage = getNoCodeStage();
  if (!stage) {
    return null;
  }

  const rect = stage.getBoundingClientRect();
  if (
    clientX < rect.left ||
    clientX > rect.right ||
    clientY < rect.top ||
    clientY > rect.bottom
  ) {
    return null;
  }

  return {
    x: ((clientX - rect.left) / rect.width) * canvasWidth,
    y: ((clientY - rect.top) / rect.height) * canvasHeight,
  };
}

export function pickEntityAt(
  editorX: number,
  editorY: number,
  entities: WorldEntity[],
  selectedId: string | null,
): WorldEntity | null {
  const ordered = entities
    .map((entity, index) => ({ entity, index }))
    .sort((a, b) => {
      if (a.entity.id === selectedId) return 1;
      if (b.entity.id === selectedId) return -1;
      return a.index - b.index;
    });

  for (let i = ordered.length - 1; i >= 0; i--) {
    const entity = ordered[i].entity;
    const def = ENTITY_DEFS[entity.type];
    if (!def) continue;
    if (
      editorX >= entity.x &&
      editorX <= entity.x + def.w &&
      editorY >= entity.y &&
      editorY <= entity.y + def.h
    ) {
      return entity;
    }
  }

  return null;
}
