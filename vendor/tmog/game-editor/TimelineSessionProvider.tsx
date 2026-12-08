import { useEffect, useState } from "react";
import type { ReactNode } from "react";
import { useGameEditorStore } from "@stores/useGameEditorStore";

import { TimelineSession } from "./TimelineSession";
import { TimelineSessionContext } from "./timelineContext";

export function TimelineSessionProvider({ children }: { children: ReactNode }) {
  const [session] = useState(() => new TimelineSession());
  useEffect(() => {
    session.syncGraph(useGameEditorStore.getState().graph);
    const graph = useGameEditorStore.subscribe((state) =>
      session.syncGraph(state.graph),
    );
    const cancelOutsideCanvas = (event: PointerEvent) => {
      if (!(event.target instanceof HTMLCanvasElement)) session.cancelEdit();
    };
    window.addEventListener("pointerdown", cancelOutsideCanvas, true);
    return () => {
      graph();
      window.removeEventListener("pointerdown", cancelOutsideCanvas, true);
      session.dispose();
    };
  }, [session]);
  return (
    <TimelineSessionContext.Provider value={session}>
      {children}
    </TimelineSessionContext.Provider>
  );
}
