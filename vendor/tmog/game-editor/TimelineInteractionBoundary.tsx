import type { ReactNode } from "react";

import { useOptionalTimelineSession } from "./timelineContext";

/** Cancel an unfinished drag before editing another surface, keeping its pose. */
export function TimelineInteractionBoundary({
  children,
  className = "h-full",
}: {
  children: ReactNode;
  className?: string;
}) {
  const session = useOptionalTimelineSession();
  const restore = () => {
    session?.cancelEdit();
  };
  return (
    <div
      className={className}
      onPointerDownCapture={restore}
      onKeyDownCapture={restore}
    >
      {children}
    </div>
  );
}
