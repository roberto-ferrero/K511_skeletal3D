import { describe, expect, it } from "vitest";
import { Matrix4 } from "three";
import { getTimelineObjectPropertyCatalog } from "@features/timeline/core/propertyCatalog";
import type { Graph, Block } from "@shared/types/pageGraph";
import { TimelineSession } from "./TimelineSession";
import { gizmoSnapshot } from "./gizmoSnapshot";
import { keyboardChannels } from "./keyboardChannels";

const cube = (id: string, x = 10): Extract<Block, { type: "object3d" }> => ({
  client_id: id,
  name: id,
  type: "object3d",
  metadata: { matrix: new Matrix4().makeTranslation(x, 0, 0).toArray() },
});
function setup(animated = true) {
  const graph = {
    id: "project",
    page_client_id: "level",
    block_ids: ["a", "b"],
    blocks: new Map([
      ["a", cube("a")],
      ["b", cube("b", 20)],
    ]),
    block_children: new Map(),
    selected_block_client_id: "a",
    multiselected_block_client_ids: new Set(["a", "b"]),
  } as unknown as Graph;
  const session = new TimelineSession();
  session.addSelection(graph);
  const level = session.getLevel(graph.id, graph.page_client_id);
  level.setVisible(true);
  const object = level.bindings.get("a")!.object;
  const track = animated
    ? level.timeline.editor.transaction((tx) =>
        tx.sequence(object.props.position.x),
      )
    : undefined;
  if (track)
    level.timeline.editor.transaction((tx) =>
      tx.addKeyframe(track, { position: 2, value: 30 }),
    );
  return { graph, session, level, object, track };
}
const target = [{ id: "a", channels: ["position.x" as const] }];
const move = (x: number, y = 0) =>
  new Map([["a", new Matrix4().makeTranslation(x, y, 0).toArray()]]);

describe("channel ownership and gestures", () => {
  it("unlocks only initial-only Inspector axes, independently of the gizmo and cursor", () => {
    const { session, level, graph, object } = setup(false);
    expect(session.inspectorEditable("a", "position.x")).toBe(true);
    const catalog = getTimelineObjectPropertyCatalog(object)!;
    catalog.activate(catalog.entries[0].id);
    const key = session.inspectorInitialKey("a", "position.y")!;
    const later = level.timeline.editor.transaction((tx) =>
      tx.addKeyframeAt(object.props.position.x, { position: 2, value: 30 }),
    );
    level.timeline.player.seek(1);
    expect(session.inspectorEditable("a", "position.x")).toBe(false);
    expect(session.inspectorEditable("a", "position.y")).toBe(true);
    expect(session.inspectorEditable("a", "position.z")).toBe(true);
    expect(session.channel("a", "position.y").editable).toBe(false);
    expect(session.setInspectorInitialValue("a", "position.y", key, 50)).toBe(
      true,
    );
    expect(session.getPreviewMatrix("a")?.[12]).toBe(20);
    expect(session.getPreviewMatrix("a")?.[13]).toBe(50);
    expect(graph.blocks.get("a")!.metadata.matrix[13]).toBe(0);
    expect(level.timeline.player.position).toBe(1);
    expect(
      level.timeline.editor.getTrackFor(object.props.position.y)!.snapshot
        .keyframes,
    ).toMatchObject([{ position: 0, initial: true, value: 50 }]);
    level.timeline.store.undo();
    expect(session.getPreviewMatrix("a")?.[13]).toBe(0);
    level.timeline.store.redo();
    expect(session.getPreviewMatrix("a")?.[13]).toBe(50);
    level.timeline.editor.transaction((tx) => tx.removeKeyframe(later));
    expect(session.inspectorEditable("a", "position.x")).toBe(true);
    level.setVisible(false);
    expect(session.inspectorEditable("a", "position.x")).toBe(true);
    expect(session.inspectorInitialKey("a", "position.y")).toBeUndefined();
    session.dispose();
  });
  it("rejects stale Inspector edits after keys, channels or levels change", () => {
    const { session, level, object, graph } = setup(false);
    const catalog = getTimelineObjectPropertyCatalog(object)!;
    catalog.activate(catalog.entries[0].id);
    const key = session.inspectorInitialKey("a", "position.x")!;
    const later = level.timeline.editor.transaction((tx) =>
      tx.addKeyframeAt(object.props.position.x, { position: 2, value: 30 }),
    );
    expect(session.setInspectorInitialValue("a", "position.x", key, 90)).toBe(
      false,
    );
    level.timeline.editor.transaction((tx) => tx.removeKeyframe(later));
    expect(session.setInspectorInitialValue("a", "position.x", key, NaN)).toBe(
      false,
    );
    catalog.deactivate(catalog.entries[0].id);
    catalog.activate(catalog.entries[0].id);
    expect(session.setInspectorInitialValue("a", "position.x", key, 90)).toBe(
      false,
    );
    const current = session.inspectorInitialKey("a", "position.x")!;
    session.syncGraph({ ...graph, page_client_id: "other" });
    expect(
      session.setInspectorInitialValue("a", "position.x", current, 90),
    ).toBe(false);
    session.dispose();
  });
  it("edits initial rotation in degrees and scale without writing the base", () => {
    const { session, level, object, graph } = setup(false);
    const catalog = getTimelineObjectPropertyCatalog(object)!;
    for (const property of ["rotation", "scale"] as const) {
      catalog.activate(
        catalog.entries.find((entry) => entry.path[0] === property)!.id,
      );
      level.timeline.player.seek(1.5);
      const key = session.inspectorInitialKey("a", `${property}.x`)!;
      expect(
        session.setInspectorInitialValue(
          "a",
          `${property}.x`,
          key,
          property === "rotation" ? 720 : 3,
        ),
      ).toBe(true);
    }
    expect(session.evaluatedValue("a")?.rotation.x).toBe(720);
    expect(session.evaluatedValue("a")?.scale.x).toBe(3);
    expect(graph.blocks.get("a")!.metadata.matrix[0]).toBe(1);
    session.dispose();
  });
  it("distinguishes keyboard parent axes from local pivot axes", () => {
    const matrix = new Matrix4().makeRotationZ(Math.PI / 4).toArray();
    expect(keyboardChannels(matrix, "position", "x")).toEqual(["position.x"]);
    expect(keyboardChannels(matrix, "rotation", "x")).toEqual(["rotation.x"]);
    expect(keyboardChannels(matrix, "scale", "y")).toEqual(["scale.y"]);
  });
  it("converts a multiple-selection world delta back through the parent", () => {
    const { graph, session } = setup(false);
    graph.blocks.set("parent", cube("parent", 100));
    for (const id of ["a", "b"])
      graph.blocks.set(id, {
        ...graph.blocks.get(id)!,
        parent_block_client_id: "parent",
      });
    const snapshot = gizmoSnapshot(graph, session, ["a", "b"], false);
    const next = snapshot.pivot.clone();
    next.elements[12] += 25;
    const result = snapshot.matrices(next);
    expect(result.get("a")![12]).toBeCloseTo(35);
    expect(result.get("b")![12]).toBeCloseTo(45);
    session.dispose();
  });
  it("creates initial keys and edits them only at frame zero with one undo", () => {
    const { session, level, graph, object } = setup(false);
    const catalog = getTimelineObjectPropertyCatalog(object)!;
    catalog.activate(catalog.entries[0].id);
    level.timeline.player.seek(1.1);
    expect(session.channel("a", "position.x")).toEqual({
      controlled: true,
      editable: false,
    });
    expect(session.beginEdit(target)).toBeUndefined();
    level.timeline.player.seek(0);
    const before = JSON.stringify(level.timeline.document.sheetsById);
    const edit = session.beginEdit(target)!;
    expect(edit.update(move(50))).toBe(true);
    expect(session.getPreviewMatrix("a")?.[12]).toBe(50);
    edit.update(move(70));
    expect(edit.commit()).toBeUndefined();
    expect(graph.blocks.get("a")!.metadata.matrix[12]).toBe(10);
    expect(
      level.timeline.editor.getTrackFor(object.props.position.x)!.snapshot
        .keyframes,
    ).toMatchObject([{ position: 0, value: 70, initial: true }]);
    level.timeline.editor.history.undo();
    expect(JSON.stringify(level.timeline.document.sheetsById)).toBe(before);
    level.timeline.editor.history.redo();
    expect(session.getPreviewMatrix("a")?.[12]).toBe(70);
    session.dispose();
  });
  it("modifies existing keys only and gates each channel at the unrounded time", () => {
    const { session, level, track } = setup();
    level.timeline.player.seek(1);
    expect(session.beginEdit(target)).toBeUndefined();
    expect(session.channel("a", "position.y")).toEqual({
      controlled: false,
      editable: true,
    });
    level.timeline.player.seek(1.99999);
    expect(session.beginEdit(target)).toBeUndefined();
    level.timeline.player.seek(2);
    const edit = session.beginEdit(target)!;
    expect(edit.update(move(80, 5))).toBe(false);
    expect(edit.update(move(80))).toBe(true);
    edit.commit();
    expect(
      track!.snapshot.keyframes.map((key) => [key.position, key.value]),
    ).toEqual([
      [0, 10],
      [2, 80],
    ]);
    session.dispose();
  });
  it("routes free channels to base without copying the evaluated pose", () => {
    const { session, level, graph } = setup();
    level.timeline.player.seek(1);
    const edit = session.beginEdit([{ id: "a", channels: ["position.y"] }])!;
    edit.update(move(20, 15));
    expect(session.getPreviewMatrix("a")?.[13]).toBe(15);
    const result = edit.commit()!.get("a")!;
    expect(result[12]).toBe(10);
    expect(result[13]).toBe(15);
    graph.blocks.set("a", { ...cube("a"), metadata: { matrix: result } });
    session.syncGraph(graph);
    expect(session.getPreviewMatrix("a")?.[12]).toBe(20);
    expect(session.getPreviewMatrix("a")?.[13]).toBe(15);
    session.dispose();
  });
  it("blocks mixed destinations and commits multiple objects atomically", () => {
    const { session, level } = setup();
    const targets = [...target, { id: "b", channels: ["position.x" as const] }];
    expect(session.beginEdit(targets)).toBeUndefined();
    level.timeline.editor.transaction((tx) =>
      tx.sequence(level.bindings.get("b")!.object.props.position.x),
    );
    const before = JSON.stringify(level.timeline.document.sheetsById);
    const edit = session.beginEdit(targets)!;
    edit.update(
      new Map([
        ...move(60),
        ["b", new Matrix4().makeTranslation(70, 0, 0).toArray()],
      ]),
    );
    edit.commit();
    expect(session.getPreviewMatrix("b")?.[12]).toBe(70);
    level.timeline.editor.history.undo();
    expect(JSON.stringify(level.timeline.document.sheetsById)).toBe(before);
    session.dispose();
  });
  for (const action of ["hide", "seek", "play", "cancel", "dispose"] as const)
    it(`rolls back unfinished edits on ${action}`, () => {
      const { session, level } = setup();
      const before = JSON.stringify(level.timeline.document.sheetsById);
      const edit = session.beginEdit(target)!;
      edit.update(move(99));
      if (action === "hide") level.setVisible(false);
      if (action === "seek") level.timeline.player.seek(1);
      if (action === "play") level.timeline.player.play();
      if (action === "cancel") edit.cancel();
      if (action === "dispose") session.dispose();
      expect(edit.active).toBe(false);
      expect(JSON.stringify(level.timeline.document.sheetsById)).toBe(before);
      if (action === "play")
        expect(session.channel("a", "scale.z").editable).toBe(false);
      session.dispose();
    });
  it("detects coupled channels in rotated translation", () => {
    const { session, level, graph } = setup();
    graph.blocks.set("a", {
      ...cube("a"),
      metadata: {
        matrix: new Matrix4()
          .makeRotationZ(Math.PI / 4)
          .setPosition(10, 0, 0)
          .toArray(),
      },
    });
    session.syncGraph(graph);
    const targets = gizmoSnapshot(graph, session, ["a"], true).targets({
      kind: "Arrow",
      axis: 0,
    });
    expect(targets[0].channels).toEqual(["position.x", "position.y"]);
    expect(session.destination(targets)).toBeUndefined();
    level.setVisible(false);
    expect(session.destination(targets)).toBe("editor");
    session.dispose();
  });
});
