import { describe, expect, it, vi } from "vitest";

import { TimelineSession } from "./TimelineSession";

describe("TimelineSession", () => {
  it("starts each level empty, without demo objects, tracks or initialization undo", () => {
    const session = new TimelineSession();
    for (const pageId of ["level-1", "level-2"]) {
      const timeline = session.getTimeline("project", pageId);
      expect(Object.keys(timeline.document.sheetsById)).toEqual([pageId]);
      expect(
        timeline.document.sheetsById[pageId].staticOverrides.byObject,
      ).toEqual({});
      expect(
        timeline.document.sheetsById[pageId].sequence?.tracksByObject,
      ).toEqual({});
      expect(timeline.store.history.canUndo).toBe(false);
    }
    session.dispose();
  });

  it("retains edits by project/page and starts fresh for another editor visit", () => {
    const session = new TimelineSession();
    const first = session.getTimeline("project-a", "level-1");
    first.editor.transaction((tx) => tx.setDuration(first.firstSheetId, 9));
    expect(
      session
        .getTimeline("project-a", "level-1")
        .getDuration(first.firstSheetId),
    ).toBe(9);
    expect(
      session.getTimeline("project-a", "level-2").getDuration("level-2"),
    ).toBe(3);
    expect(
      session
        .getTimeline("project-b", "level-1")
        .getDuration(first.firstSheetId),
    ).toBe(3);
    session.dispose();
    expect(
      session
        .getTimeline("project-a", "level-1")
        .getDuration(first.firstSheetId),
    ).toBe(3);
    session.dispose();
  });

  it("stops and disposes every page player when leaving the editor", () => {
    const session = new TimelineSession();
    const timeline = session.getTimeline("project", "level");
    const player = timeline.player;
    const dispose = vi.spyOn(timeline, "dispose");
    player.play();
    expect(player.playing).toBe(true);
    session.dispose();
    expect(player.playing).toBe(false);
    expect(dispose).toHaveBeenCalledOnce();
    session.dispose();
    expect(dispose).toHaveBeenCalledOnce();
  });
});
