import { describe, expect, it } from "vitest";
import { Matrix4 } from "three";
import type { Block, Graph } from "@shared/types/pageGraph";

import { TimelineSession } from "./TimelineSession";
import { readTimelineTransform } from "./timelineTransforms";

const cube = (id: string, x = 10): Extract<Block, { type: "object3d" }> => ({
  client_id: id,
  type: "object3d",
  name: "Cube",
  metadata: { matrix: new Matrix4().makeTranslation(x, 0, 0).toArray() },
});
function setup() {
  const a = cube("a");
  const b = cube("b", 20);
  const graph = {
    id: "project",
    page_client_id: "level-1",
    blocks: new Map([
      [a.client_id, a],
      [b.client_id, b],
    ]),
    block_ids: ["a", "b"],
    block_children: new Map(),
    multiselected_block_client_ids: new Set(["a", "b"]),
    selected_block_client_id: "a",
  } as unknown as Graph;
  const session = new TimelineSession();
  session.syncGraph(graph);
  const level = session.getLevel(graph.id, graph.page_client_id);
  level.setVisible(true);
  session.addSelection(graph);
  return { graph, session, level };
}

describe("level preview integration", () => {
  it("adds multiple stable IDs once, previews without graph writes and restores on hiding", () => {
    const { graph, session, level } = setup();
    const before = JSON.stringify([...graph.blocks]);
    session.addSelection(graph);
    expect(level.count).toBe(2);
    const object = level.bindings.get("a")!.object;
    const track = level.timeline.editor.transaction((tx) =>
      tx.sequence(object.props.position.x),
    );
    level.timeline.editor.transaction((tx) =>
      tx.addKeyframe(track, { position: 2, value: 30 }),
    );
    level.timeline.player.seek(1);
    expect(session.getPreviewMatrix("a")?.[12]).toBeCloseTo(20);
    level.timeline.player.pause();
    expect(session.getPreviewMatrix("a")?.[12]).toBeCloseTo(20);
    expect(JSON.stringify([...graph.blocks])).toBe(before);
    level.setVisible(false);
    expect(session.getPreviewMatrix("a")).toBeUndefined();
    expect(level.timeline.player.playing).toBe(false);
    level.setVisible(true);
    expect(session.getPreviewMatrix("a")?.[12]).toBeCloseTo(20);
    session.dispose();
  });

  it("preserves tracks on rename/delete/undo and does not animate duplicates", () => {
    const { graph, session, level } = setup();
    const object = level.bindings.get("a")!.object;
    level.timeline.editor.transaction((tx) =>
      tx.sequence(object.props.rotation.z),
    );
    const document = JSON.stringify(level.timeline.document);
    graph.blocks.set("a", { ...cube("a"), name: "Renamed" });
    session.syncGraph(graph);
    expect(level.bindings.get("a")?.name).toBe("Renamed");
    graph.blocks.set("a", { ...cube("a"), deleted: true });
    session.syncGraph(graph);
    level.timeline.player.seek(1);
    expect(level.bindings.get("a")?.status).toBe("missing");
    expect(session.getPreviewMatrix("a")).toBeUndefined();
    expect(JSON.stringify(level.timeline.document)).toBe(document);
    graph.blocks.set("a", cube("a"));
    graph.blocks.set("copy", cube("copy"));
    graph.block_ids.push("copy");
    session.syncGraph(graph);
    expect(level.bindings.get("a")?.object).toBe(object);
    expect(level.bindings.has("copy")).toBe(false);
    session.dispose();
  });

  it("refreshes free values when the base changes and never restores over a newer graph matrix", () => {
    const { graph, session, level } = setup();
    level.timeline.player.seek(1);
    expect(session.isPreviewing()).toBe(true);
    graph.blocks.set("a", cube("a", 150));
    session.syncGraph(graph);
    expect(session.isPreviewing()).toBe(true);
    expect(graph.blocks.get("a")?.metadata.matrix[12]).toBe(150);
    level.timeline.player.seek(2);
    expect(session.getPreviewMatrix("a")?.[12]).toBe(150);
    session.stopPreview();
    expect(graph.blocks.get("a")?.metadata.matrix[12]).toBe(150);
    session.dispose();
  });

  it("isolates page documents and deactivates the previous page clock", () => {
    const { graph, session, level } = setup();
    level.timeline.player.play();
    graph.page_client_id = "level-2";
    graph.block_ids = [];
    session.syncGraph(graph);
    expect(level.timeline.player.playing).toBe(false);
    expect(session.getPreviewMatrix("a")).toBeUndefined();
    const second = session.getLevel(graph.id, graph.page_client_id);
    expect(second.count).toBe(0);
    expect(session.addSelection(graph)).toEqual([]);
    expect(second.count).toBe(0);
    session.dispose();
  });

  it("rejects shear and degenerate transforms and stops preview when an object is undone", () => {
    const shear = new Matrix4().toArray();
    shear[4] = 0.5;
    expect(() => readTimelineTransform(shear)).toThrow();
    expect(() =>
      readTimelineTransform(new Matrix4().makeScale(0, 1, 1).toArray()),
    ).toThrow();
    const { session, level } = setup();
    level.timeline.player.seek(1);
    level.timeline.editor.history.undo();
    expect(level.hasObject("b")).toBe(false);
    expect(session.getPreviewMatrix("b")).toBeUndefined();
    session.dispose();
  });
});
