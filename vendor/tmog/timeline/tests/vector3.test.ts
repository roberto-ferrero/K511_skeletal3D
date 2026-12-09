import { describe, expect, it } from "vitest";
import { createTimeline } from "../core/timeline";
import { timelineTypes as types } from "../core/propTypes";
import {
  eulerDegreesToQuaternion,
  quaternionToEulerDegrees,
} from "../core/quaternion";
import { Timeline411HtmlView } from "../view/htmlView";

describe("vector3 properties", () => {
  it("keys x, y and z together on one track and interpolates each component", () => {
    const timeline = createTimeline({ id: "vector3" });
    const box = timeline
      .composition("clip")
      .object("box", { position: types.vector3({ x: 1, y: 2, z: 3 }) });
    timeline.editor.transaction((tx) => {
      const property = box.getProperty(["position"])!;
      tx.addKeyframeAt(property, { position: 0, value: { x: 0, y: 0, z: 0 } });
      tx.addKeyframeAt(property, {
        position: 1,
        value: { x: 10, y: 20, z: -10 },
      });
    });
    const tracks =
      timeline.document.sheetsById.clip.sequence!.tracksByObject.box;
    expect(Object.keys(tracks.trackIdByPropPath)).toEqual(['["position"]']);
    expect(timeline.evaluate("clip", 0.5).objects.box.position).toEqual({
      x: 5,
      y: 10,
      z: -5,
    });
    expect(types.vector3().sanitize({ x: 1, y: Number.NaN, z: 0 })).toBe(
      undefined,
    );
    expect(types.vector3().sanitize({ x: 1, y: 2 })).toBe(undefined);
    timeline.dispose();
  });
  it("edits the three values in one field of the row", () => {
    const timeline = createTimeline({ id: "vector3-ui" });
    const box = timeline
      .composition("clip")
      .object("box", { scale: types.vector3({ x: 1, y: 1, z: 1 }) });
    timeline.editor.transaction((tx) => tx.sequence(box.props.scale));
    const host = document.createElement("div");
    document.body.append(host);
    const view = new Timeline411HtmlView(timeline, "clip", {});
    view.mount(host);
    const field = () =>
      host.querySelector<HTMLInputElement>(
        '[aria-label="Editar valor de scale"]',
      )!;
    expect(field().value).toBe("1, 1, 1");
    field().value = "2, 0.5, 3";
    field().dispatchEvent(new Event("input", { bubbles: true }));
    field().dispatchEvent(
      new KeyboardEvent("keydown", { key: "Enter", bubbles: true }),
    );
    expect(box.value.scale).toEqual({ x: 2, y: 0.5, z: 3 });
    view.dispose();
    timeline.dispose();
    host.remove();
  });
  it("converts rotations to XYZ Euler degrees and back", () => {
    for (const euler of [
      { x: 30, y: -45, z: 60 },
      { x: 0, y: 90, z: 0 },
      { x: -120, y: 10, z: 170 },
    ]) {
      const back = quaternionToEulerDegrees(eulerDegreesToQuaternion(euler));
      expect(back.x).toBeCloseTo(euler.x, 6);
      expect(back.y).toBeCloseTo(euler.y, 6);
      expect(back.z).toBeCloseTo(euler.z, 6);
    }
  });
});
