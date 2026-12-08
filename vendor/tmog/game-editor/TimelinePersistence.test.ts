import { describe, expect, it, vi } from "vitest";
import { Matrix4 } from "three";
import type { Block, Graph } from "@shared/types/pageGraph";

import { TimelineSession } from "./TimelineSession";
import type { TimelineSnapshotRepository } from "./timelineSnapshotApi";

const cube = (x = 10): Extract<Block, { type: "object3d" }> => ({
  client_id: "cube",
  type: "object3d",
  name: "Cube",
  metadata: { matrix: new Matrix4().makeTranslation(x, 0, 0).toArray() },
});
function graph(): Graph {
  return {
    id: "project",
    page_client_id: "level",
    blocks: new Map([["cube", cube()]]),
    block_ids: ["cube"],
    block_children: new Map(),
    selected_block_client_id: "cube",
    multiselected_block_client_ids: new Set(),
  } as unknown as Graph;
}
function deferred<T>() {
  let resolve!: (value: T) => void;
  let reject!: (error: unknown) => void;
  const promise = new Promise<T>((res, rej) => {
    resolve = res;
    reject = rej;
  });
  return { resolve, reject, promise };
}
function setup(repository?: Partial<TimelineSnapshotRepository>) {
  const api = {
    load: vi.fn<TimelineSnapshotRepository["load"]>().mockResolvedValue(null),
    save: vi
      .fn<TimelineSnapshotRepository["save"]>()
      .mockResolvedValue({ revision: 1, saved_at: "2026-10-12T10:00:00Z" }),
    ...repository,
  };
  const session = new TimelineSession(api);
  const model = graph();
  session.syncGraph(model);
  const level = session.getLevel(model.id, model.page_client_id);
  const state = () => session.getPersistence(model.id, model.page_client_id);
  const load = () => session.ensureLoaded(model.id, model.page_client_id);
  return { api, session, level, model, state, load };
}

describe("timeline explicit persistence", () => {
  it("loads once, adds a binding, saves with null revision and becomes clean", async () => {
    const { api, session, level, model, state, load } = setup();
    await Promise.all([load(), load()]);
    await load();
    expect(api.load).toHaveBeenCalledTimes(1);
    expect(state()).toMatchObject({ status: "ready", dirty: false });
    session.addSelection(model);
    expect(state().dirty).toBe(true);
    expect(await session.saveAll()).toBe(true);
    expect(api.save).toHaveBeenCalledWith(level.snapshot(), null);
    expect(state()).toMatchObject({ dirty: false, saving: false });
    level.timeline.editor.transaction((tx) => tx.setDuration("level", 8));
    await session.saveAll();
    expect(api.save).toHaveBeenLastCalledWith(level.snapshot(), 1);
    session.dispose();
  });

  it("ignores preview and playback, and undo to the baseline becomes clean", async () => {
    const { session, level, state, load } = setup();
    await load();
    const gesture = level.timeline.store.beginGesture("duration");
    gesture.update((tx) => tx.setLength("level", 12));
    level.timeline.player.seek(1);
    expect(state().dirty).toBe(false);
    gesture.commit();
    expect(state().dirty).toBe(true);
    level.timeline.editor.history.undo();
    expect(state().dirty).toBe(false);
    expect(session.hasUnsavedChanges()).toBe(false);
    level.timeline.editor.history.redo();
    expect(state().dirty).toBe(true);
    session.dispose();
  });

  it("undoing an added object is clean even though its runtime binding remains", async () => {
    const { session, level, model, state, load } = setup();
    await load();
    session.addSelection(model);
    level.timeline.editor.history.undo();
    expect(state().dirty).toBe(false);
    expect(level.snapshot().bindings).toEqual({});
    session.dispose();
  });

  it("hydrates bindings and tracks and discard restores the same timeline instance", async () => {
    const source = setup();
    await source.load();
    source.session.addSelection(source.model);
    const object = source.level.bindings.get("cube")!.object;
    const track = source.level.timeline.editor.transaction((tx) =>
      tx.sequence(object.props.position.x),
    );
    source.level.timeline.editor.transaction((tx) =>
      tx.addKeyframe(track, { position: 2, value: 30 }),
    );
    const snapshot = source.level.snapshot();
    source.session.dispose();
    const loaded = setup({
      load: vi
        .fn()
        .mockResolvedValue({ snapshot, revision: 7, saved_at: "now" }),
    });
    await loaded.load();
    loaded.level.setVisible(true);
    loaded.level.timeline.player.seek(1);
    expect(loaded.session.getPreviewMatrix("cube")?.[12]).toBeCloseTo(20);
    expect(loaded.level.bindings.get("cube")?.name).toBe("Cube");
    const timeline = loaded.level.timeline;
    loaded.level.timeline.editor.transaction((tx) =>
      tx.setDuration("level", 20),
    );
    loaded.session.discardAll();
    expect(loaded.level.timeline).toBe(timeline);
    expect(loaded.level.snapshot()).toEqual(snapshot);
    expect(loaded.state().dirty).toBe(false);
    expect(timeline.store.history.canUndo).toBe(false);
    loaded.session.dispose();
  });

  it("keeps persisted defaults stable while the graph's free transform changes", async () => {
    const { session, level, model, state, load } = setup();
    await load();
    session.addSelection(model);
    await session.saveAll();
    model.blocks.set("cube", cube(100));
    session.syncGraph(model);
    expect(state().dirty).toBe(false);
    expect(level.bindings.get("cube")!.object.value.position.x).toBe(100);
    expect(level.snapshot().bindings.cube.defaults.position.x).toBe(10);
    session.dispose();
  });

  it("preserves changes made during a save and does not allow navigation", async () => {
    const pending = deferred<{ revision: number; saved_at: string }>();
    const { session, level, api, state, load } = setup({
      save: vi.fn().mockReturnValue(pending.promise),
    });
    await load();
    level.timeline.editor.transaction((tx) => tx.setDuration("level", 5));
    const save = session.saveAll();
    const sameSave = session.save("project", "level");
    level.timeline.editor.transaction((tx) => tx.setDuration("level", 9));
    expect(api.save).toHaveBeenCalledTimes(1);
    pending.resolve({ revision: 1, saved_at: "now" });
    expect(await save).toBe(false);
    expect(await sameSave).toBe(true);
    expect(state()).toMatchObject({ saving: false, dirty: true });
    session.discardAll();
    expect(level.timeline.getDuration("level")).toBe(5);
    session.dispose();
  });

  it.each([
    [409, "conflict"],
    [403, "forbidden"],
    [413, "too_large"],
    [500, "save"],
  ])(
    "retains draft and revision after save failure %s",
    async (status, error) => {
      const { session, level, api, state, load } = setup({
        save: vi.fn().mockRejectedValue({ response: { status } }),
      });
      await load();
      level.timeline.editor.transaction((tx) => tx.setDuration("level", 9));
      expect(await session.saveAll()).toBe(false);
      expect(level.timeline.getDuration("level")).toBe(9);
      expect(state()).toMatchObject({ dirty: true, saving: false, error });
      await session.saveAll();
      expect(api.save).toHaveBeenLastCalledWith(level.snapshot(), null);
      session.dispose();
    },
  );

  it("load failure is not an empty timeline and can be retried", async () => {
    const request = vi
      .fn()
      .mockRejectedValueOnce(new Error("offline"))
      .mockResolvedValue(null);
    const { session, state, load } = setup({ load: request });
    await load();
    expect(state()).toMatchObject({ status: "error", error: "load" });
    expect(await session.save("project", "level")).toBe(false);
    await load();
    expect(state()).toMatchObject({ status: "ready", dirty: false });
    session.dispose();
  });

  it("ignores stale responses after dispose and permits the StrictMode remount", async () => {
    const stale = deferred<null>();
    const request = vi
      .fn()
      .mockReturnValueOnce(stale.promise)
      .mockResolvedValue(null);
    const { session, load } = setup({ load: request });
    const pending = load();
    session.dispose();
    await session.ensureLoaded("project", "level");
    const level = session.getLevel("project", "level");
    level.timeline.editor.transaction((tx) => tx.setDuration("level", 8));
    stale.resolve(null);
    await pending;
    expect(level.timeline.getDuration("level")).toBe(8);
    expect(session.getPersistence("project", "level").dirty).toBe(true);
    session.dispose();
  });

  it("keeps a draft made while loading and never hydrates it into another level", async () => {
    const pending =
      deferred<Awaited<ReturnType<TimelineSnapshotRepository["load"]>>>();
    const { session, level, model, load, state } = setup({
      load: vi.fn().mockReturnValue(pending.promise),
    });
    const loading = load();
    const stored = level.snapshot();
    stored.document.sheetsById.level.sequence!.length = 12;
    level.timeline.editor.transaction((tx) => tx.setDuration("level", 9));
    const next = { ...model, page_client_id: "other" };
    session.syncGraph(next);
    const other = session.getLevel("project", "other");
    pending.resolve({ snapshot: stored, revision: 4, saved_at: "now" });
    await loading;
    expect(level.timeline.getDuration("level")).toBe(9);
    expect(other.timeline.getDuration("other")).toBe(3);
    expect(state().dirty).toBe(true);
    session.discardAll();
    expect(level.timeline.getDuration("level")).toBe(12);
    session.dispose();
  });

  it("does not discard an in-flight save or lose the warning if undo makes the draft clean", async () => {
    const pending = deferred<{ revision: number; saved_at: string }>();
    const { session, level, state, load } = setup({
      save: vi.fn().mockReturnValue(pending.promise),
    });
    await load();
    level.timeline.editor.transaction((tx) => tx.setDuration("level", 9));
    const save = session.saveAll();
    level.timeline.editor.history.undo();
    expect(state().dirty).toBe(false);
    expect(session.isSaving()).toBe(true);
    expect(session.hasUnsavedChanges()).toBe(true);
    session.discardAll();
    pending.resolve({ revision: 1, saved_at: "now" });
    expect(await save).toBe(false);
    expect(state().dirty).toBe(true);
    expect(session.isSaving()).toBe(false);
    session.dispose();
  });

  it("retains event families while restoring snapshots without object bindings", async () => {
    const { session, level, load } = setup();
    await load();
    level.timeline.store.transaction("event", (tx) => {
      const family = tx.addEventFamily("level", "Jump");
      tx.addEventCue(family, {
        position: 1,
        label: "Start",
        payload: { value: 5 },
      });
    });
    await session.saveAll();
    level.timeline.editor.transaction((tx) => tx.setDuration("level", 9));
    session.discardAll();
    expect(level.timeline.getEventFamilies("level")[0].cues[0]).toMatchObject({
      label: "Start",
      position: 1,
      payload: { value: 5 },
    });
    session.dispose();
  });

  it("keeps levels isolated and cancels registered view gestures before discarding", async () => {
    const { session, level, load } = setup();
    await load();
    await session.ensureLoaded("project", "other");
    const other = session.getLevel("project", "other");
    level.timeline.editor.transaction((tx) => tx.setDuration("level", 6));
    const gesture = level.timeline.store.beginGesture("duration");
    gesture.update((tx) => tx.setLength("level", 7));
    const unregister = session.registerViewEditCanceller(() => {
      if (gesture.active) gesture.cancel();
    });
    session.discardAll();
    unregister();
    expect(level.timeline.getDuration("level")).toBe(3);
    expect(other.timeline.getDuration("other")).toBe(3);
    session.dispose();
  });
});
