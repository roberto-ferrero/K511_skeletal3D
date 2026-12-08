import { useCallback, useEffect, useRef } from "react";
import { ENTITY_DEFS, type WorldEntity } from "@tmog/nocode";
import {
  clientToEditorCoords,
  pickEntityAt,
} from "@shared/lib/noCode/stageCoords";

const DRAG_THRESHOLD_PX = 5;

type PendingPointer = {
  entityId: string;
  offsetX: number;
  offsetY: number;
  startClientX: number;
  startClientY: number;
  dragging: boolean;
};

type Props = {
  canvasWidth: number;
  canvasHeight: number;
  entities: WorldEntity[];
  selectedId: string | null;
  playMode: boolean;
  onSelect: (id: string) => void;
  onStartMove: (id: string, offsetX: number, offsetY: number) => void;
  onMoveDrag: (x: number, y: number) => void;
  onEndDrag: (x: number, y: number) => void;
  onCanvasClick: () => void;
};

export function NoCodeStageInteraction({
  canvasWidth,
  canvasHeight,
  entities,
  selectedId,
  playMode,
  onSelect,
  onStartMove,
  onMoveDrag,
  onEndDrag,
  onCanvasClick,
}: Props) {
  const pendingRef = useRef<PendingPointer | null>(null);
  const cleanupRef = useRef<(() => void) | null>(null);

  const detachListeners = useCallback(() => {
    cleanupRef.current?.();
    cleanupRef.current = null;
    pendingRef.current = null;
  }, []);

  useEffect(() => () => detachListeners(), [detachListeners]);

  const attachPointerListeners = useCallback(
    (pending: PendingPointer) => {
      detachListeners();
      pendingRef.current = pending;

      const onPointerMove = (e: PointerEvent) => {
        const current = pendingRef.current;
        if (!current) return;

        const dx = e.clientX - current.startClientX;
        const dy = e.clientY - current.startClientY;

        if (!current.dragging && Math.hypot(dx, dy) < DRAG_THRESHOLD_PX) return;

        const pos = clientToEditorCoords(
          e.clientX,
          e.clientY,
          canvasWidth,
          canvasHeight,
        );
        if (!pos) return;

        if (!current.dragging) {
          current.dragging = true;
          onStartMove(current.entityId, current.offsetX, current.offsetY);
        }
        onMoveDrag(pos.x, pos.y);
      };

      const onPointerUp = (e: PointerEvent) => {
        const current = pendingRef.current;
        if (!current) {
          detachListeners();
          return;
        }

        if (current.dragging) {
          const pos = clientToEditorCoords(
            e.clientX,
            e.clientY,
            canvasWidth,
            canvasHeight,
          );
          if (pos) onEndDrag(pos.x, pos.y);
        }

        detachListeners();
      };

      window.addEventListener("pointermove", onPointerMove);
      window.addEventListener("pointerup", onPointerUp);
      window.addEventListener("pointercancel", onPointerUp);

      cleanupRef.current = () => {
        window.removeEventListener("pointermove", onPointerMove);
        window.removeEventListener("pointerup", onPointerUp);
        window.removeEventListener("pointercancel", onPointerUp);
      };
    },
    [
      canvasWidth,
      canvasHeight,
      detachListeners,
      onEndDrag,
      onMoveDrag,
      onStartMove,
    ],
  );

  const handlePointerDown = (e: React.PointerEvent<HTMLDivElement>) => {
    if (e.button !== 0) return;

    const pos = clientToEditorCoords(
      e.clientX,
      e.clientY,
      canvasWidth,
      canvasHeight,
    );
    if (!pos) return;

    const hit = pickEntityAt(pos.x, pos.y, entities, selectedId);
    if (hit) {
      const def = ENTITY_DEFS[hit.type];
      if (playMode) {
        if (hit.type !== "hero") return;
      } else if (def.selectable === false) {
        return;
      }

      e.stopPropagation();
      e.currentTarget.setPointerCapture(e.pointerId);

      if (!playMode) onSelect(hit.id);

      attachPointerListeners({
        entityId: hit.id,
        offsetX: pos.x - hit.x,
        offsetY: pos.y - hit.y,
        startClientX: e.clientX,
        startClientY: e.clientY,
        dragging: false,
      });
      return;
    }

    if (!playMode) {
      e.stopPropagation();
      onCanvasClick();
    }
  };

  return (
    <div
      className="pointer-events-auto absolute inset-0 z-[15] touch-none"
      onPointerDown={handlePointerDown}
      onClick={(e) => e.stopPropagation()}
    />
  );
}
