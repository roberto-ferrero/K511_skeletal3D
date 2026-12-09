import { describe, expect, it, vi } from "vitest";
import { types } from "../core/propTypes";
import { createTimeline, Timeline411 } from "../core/timeline";
import { Timeline411HtmlView } from "../view/htmlView";

describe("atomic quaternion animation", () => {
  it("normalizes rotations, rejects invalid values and interpolates the shortest arc", () => {
    const type = types.quaternion();
    expect(type.sanitize({ x: 0, y: 2, z: 0, w: 2 })?.y).toBeCloseTo(
      Math.SQRT1_2,
    );
    expect(type.sanitize({ x: 0, y: 0, z: 0, w: 0 })).toBeUndefined();
    expect(type.sanitize({ x: NaN, y: 0, z: 0, w: 1 })).toBeUndefined();
    const identity = { x: 0, y: 0, z: 0, w: 1 };
    const halfway = type.interpolate(
      identity,
      { x: 0, y: Math.sqrt(3) / 2, z: 0, w: 0.5 },
      0.5,
    );
    expect(halfway.y).toBeCloseTo(0.5);
    expect(halfway.w).toBeCloseTo(Math.sqrt(3) / 2);
    expect(
      type.interpolate(identity, { x: 0, y: 0, z: 0, w: -1 }, 0.5),
    ).toEqual(identity);
    expect(
      Math.hypot(
        ...Object.values(
          type.interpolate(identity, { x: 0, y: 1e-9, z: 0, w: 1 }, 0.5),
        ),
      ),
    ).toBeCloseTo(1);
  });

  it("registers persisted schemas without document transactions and retains reversible editing", () => {
    const source = createTimeline({ id: "source" });
    source.composition("clip").object("bone", { rotation: types.quaternion() });
    const restored = new Timeline411(source.document);
    const changed = vi.fn();
    const off = restored.on("document:change", changed);
    const document = restored.document;
    const object = restored
      .composition("clip")
      .object("bone", { rotation: types.quaternion() });
    expect(restored.document).toBe(document);
    expect(changed).not.toHaveBeenCalled();
    restored.editor.transaction((tx) =>
      tx.set(object.props.rotation, { x: 0, y: 1, z: 0, w: 0 }),
    );
    expect(object.value.rotation.y).toBe(1);
    restored.editor.history.undo();
    expect(object.value.rotation.w).toBe(1);
    off();
    restored.dispose();
    source.dispose();
  });

  it("edits all four components as one normalized value and optionally hides event rows", () => {
    const timeline = createTimeline({ id: "ui-quaternion" });
    const bone = timeline
      .composition("clip")
      .object("bone", { rotation: types.quaternion() });
    timeline.editor.transaction((tx) => tx.sequence(bone.props.rotation));
    const host = document.createElement("div");
    document.body.append(host);
    const view = new Timeline411HtmlView(timeline, "clip", {
      showEvents: false,
    });
    view.mount(host);
    expect(host.textContent).not.toContain("Eventos");
    const input = host.querySelector<HTMLInputElement>(
      '[aria-label="Editar valor de rotation"]',
    )!;
    // Shown and typed as XYZ Euler degrees; four numbers are a quaternion.
    expect(input.title).toContain("grados: x, y, z");
    expect(input.value).toBe("0, 0, 0");
    const enter = (text: string) => {
      const field = host.querySelector<HTMLInputElement>(
        '[aria-label="Editar valor de rotation"]',
      )!;
      field.value = text;
      field.dispatchEvent(new Event("input", { bubbles: true }));
      field.dispatchEvent(
        new KeyboardEvent("keydown", { key: "Enter", bubbles: true }),
      );
    };
    enter("0, 90, 0");
    expect(bone.value.rotation.y).toBeCloseTo(Math.SQRT1_2);
    expect(bone.value.rotation.w).toBeCloseTo(Math.SQRT1_2);
    expect(
      host.querySelector<HTMLInputElement>(
        '[aria-label="Editar valor de rotation"]',
      )!.value,
    ).toBe("0, 90, 0");
    timeline.editor.history.undo();
    enter("0, 2, 0, 2");
    expect(bone.value.rotation.y).toBeCloseTo(Math.SQRT1_2);
    timeline.editor.history.undo();
    expect(bone.value.rotation.w).toBe(1);
    view.dispose();
    timeline.dispose();
    host.remove();
  });
});
