import { useEffect, useState } from "react";
import { NOCODE_VIEWPORT_ZOOM } from "@shared/lib/noCode/stageCoords";

export function useViewportFitScale(canvasWidth: number, canvasHeight: number) {
  const [container, setContainer] = useState<HTMLDivElement | null>(null);
  const [scale, setScale] = useState(1);

  useEffect(() => {
    if (!container) return;

    const update = () => {
      const w = container.clientWidth;
      const h = container.clientHeight;
      if (w <= 0 || h <= 0) return;
      const fit = Math.min(w / canvasWidth, h / canvasHeight);
      setScale(fit * NOCODE_VIEWPORT_ZOOM);
    };

    update();
    const observer = new ResizeObserver(update);
    observer.observe(container);
    return () => observer.disconnect();
  }, [canvasWidth, canvasHeight, container]);

  return {
    containerRef: setContainer,
    scale,
    displayWidth: canvasWidth * scale,
    displayHeight: canvasHeight * scale,
  };
}
