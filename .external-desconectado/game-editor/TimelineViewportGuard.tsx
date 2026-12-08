import { useEffect } from "react";

import { useOptionalTimelineSession } from "./timelineContext";

/** Camera navigation preserves the evaluated pose; interrupted gestures roll back. */
export function TimelineViewportGuard() {
  const session = useOptionalTimelineSession();
  useEffect(() => {
    const cancel = () => session?.cancelEdit();
    const escape = (event: KeyboardEvent) => {
      if (event.key === "Escape") cancel();
    };
    window.addEventListener("blur", cancel);
    window.addEventListener("pointercancel", cancel);
    window.addEventListener("keydown", escape);
    return () => {
      window.removeEventListener("blur", cancel);
      window.removeEventListener("pointercancel", cancel);
      window.removeEventListener("keydown", escape);
    };
  }, [session]);
  return null;
}
