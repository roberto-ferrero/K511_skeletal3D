import { createContext, useContext, useSyncExternalStore } from "react";

import type { TimelineSession } from "./TimelineSession";

export const TimelineSessionContext = createContext<TimelineSession | null>(
  null,
);

export function useTimelineSession() {
  const session = useOptionalTimelineSession();
  if (!session) throw new Error("TimelineSessionProvider is required");
  return session;
}

export function useOptionalTimelineSession() {
  return useContext(TimelineSessionContext);
}

const subscribeNothing = () => () => {};
const noMatrix = () => undefined;
const notPreviewing = () => false;
const zero = () => 0;

export function useTimelinePoseRevision() {
  const session = useOptionalTimelineSession();
  return useSyncExternalStore(
    session?.subscribe ?? subscribeNothing,
    session?.getPoseRevision ?? zero,
  );
}

export function useTimelineMatrix(blockId: string) {
  const session = useOptionalTimelineSession();
  return useSyncExternalStore(
    session?.subscribe ?? subscribeNothing,
    session ? () => session.getPreviewMatrix(blockId) : noMatrix,
  );
}

export function useTimelinePreviewing() {
  const session = useOptionalTimelineSession();
  return useSyncExternalStore(
    session?.subscribe ?? subscribeNothing,
    session?.isPreviewing ?? notPreviewing,
  );
}
