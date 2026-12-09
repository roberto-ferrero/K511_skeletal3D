import { describe, expect, it } from "vitest";
import { Timeline411, parseTheatreProjectState } from "@tmog/timeline411/core";

/** glTF CUBICSPLINE segment, tangents in units per second. */
const hermite = (s: number, p0: number, m0: number, p1: number, m1: number, span: number) =>
  (2 * s ** 3 - 3 * s ** 2 + 1) * p0 +
  (s ** 3 - 2 * s ** 2 + s) * span * m0 +
  (-2 * s ** 3 + 3 * s ** 2) * p1 +
  (s ** 3 - s ** 2) * span * m1;

type Key = {
  id: string;
  position: number;
  value: unknown;
  type?: string;
  inTangent?: unknown;
  outTangent?: unknown;
};
function timeline(keys: Key[], path = ["x"]) {
  return new Timeline411({
    definitionVersion: "0.4.0",
    revisionHistory: [],
    sheetsById: {
      sheet: {
        staticOverrides: { byObject: { box: {} } },
        sequence: {
          type: "PositionalSequence",
          length: 4,
          subUnitsPerUnit: 30,
          tracksByObject: {
            box: {
              trackIdByPropPath: { [JSON.stringify(path)]: "track" },
              trackData: {
                track: {
                  type: "BasicKeyframedTrack",
                  keyframes: keys.map((key) => ({
                    handles: [0, 0, 1, 1],
                    connectedRight: true,
                    ...key,
                  })),
                },
              },
            },
          },
        },
      },
    },
  });
}
const valueAt = (line: Timeline411, time: number, key = "x") =>
  (line.evaluate("sheet", time).objects.box as Record<string, unknown>)[key];
const address = (keyframeId: string) => ({
  sheetId: "sheet",
  objectKey: "box",
  trackId: "track",
  keyframeId,
});

describe("CUBICSPLINE segments in Timeline411", () => {
  it("follow the keys' own tangents, scaled by the segment's length", () => {
    const line = timeline([
      { id: "a", position: 0, value: 1, type: "spline", outTangent: 2 },
      { id: "b", position: 2, value: 5, type: "spline", inTangent: -1 },
    ]);
    for (const time of [0, 0.3, 1, 1.7, 2])
      expect(valueAt(line, time)).toBeCloseTo(hermite(time / 2, 1, 2, 5, -1, 2), 9);
    line.dispose();
  });

  it("use automatic Catmull-Rom tangents when a key has none", () => {
    const line = timeline([
      { id: "a", position: 0, value: 0, type: "spline" },
      { id: "b", position: 1, value: 2, type: "spline" },
      { id: "c", position: 3, value: 2, type: "spline" },
    ]);
    // a: one-sided (2 - 0) / 1; b: (2 - 0) / (3 - 0); c: one-sided 0.
    expect(valueAt(line, 0.5)).toBeCloseTo(hermite(0.5, 0, 2, 2, 2 / 3, 1), 9);
    expect(valueAt(line, 2)).toBeCloseTo(hermite(0.5, 2, 2 / 3, 2, 0, 2), 9);
    // The curve passes through every key.
    expect(valueAt(line, 1)).toBeCloseTo(2, 9);
    line.dispose();
  });

  it("interpolates quaternion components and normalizes the result", () => {
    const s = Math.SQRT1_2;
    const line = timeline(
      [
        { id: "a", position: 0, value: { x: 0, y: 0, z: 0, w: 1 }, type: "spline" },
        { id: "b", position: 1, value: { x: 0, y: s, z: 0, w: s }, type: "spline" },
      ],
      ["rotation"],
    );
    const q = valueAt(line, 0.5, "rotation") as Record<string, number>;
    expect(Math.hypot(q.x!, q.y!, q.z!, q.w!)).toBeCloseTo(1, 9);
    expect(q.y! / q.w!).toBeGreaterThan(0);
    line.dispose();
  });

  it("is chosen per segment, and its tangents are edited and undone with the editor", () => {
    const line = timeline([
      { id: "a", position: 0, value: 0, type: "bezier" },
      { id: "b", position: 1, value: 1, type: "bezier" },
    ]);
    expect(valueAt(line, 0.5)).toBeCloseTo(0.5, 9);
    line.editor.transaction((tx) => tx.setInterpolation(address("a"), "spline"));
    // Automatic tangents on two keys are the straight slope: still 0.5.
    expect(valueAt(line, 0.5)).toBeCloseTo(0.5, 9);
    line.editor.transaction((tx) =>
      tx.setKeyframeTangents(address("a"), { outTangent: 0 }),
    );
    line.editor.transaction((tx) =>
      tx.setKeyframeTangents(address("b"), { inTangent: 0 }),
    );
    expect(valueAt(line, 0.25)).toBeCloseTo(hermite(0.25, 0, 0, 1, 0, 1), 9);
    expect(() =>
      line.editor.transaction((tx) =>
        tx.setKeyframeTangents(address("a"), { outTangent: { x: 1 } }),
      ),
    ).toThrow(/misma forma/);
    // Back to automatic: the key loses its own tangent.
    line.editor.transaction((tx) =>
      tx.setKeyframeTangents(address("b"), { inTangent: undefined }),
    );
    const b = line.document.sheetsById.sheet!.sequence!.tracksByObject.box!
      .trackData.track!.keyframes[1]!;
    expect(b).not.toHaveProperty("inTangent");
    line.store.undo();
    expect(valueAt(line, 0.25)).toBeCloseTo(hermite(0.25, 0, 0, 1, 0, 1), 9);
    line.dispose();
  });

  it("are part of the saved document format", () => {
    const line = timeline([
      { id: "a", position: 0, value: 0, type: "spline", outTangent: 1 },
      { id: "b", position: 1, value: 1, type: "spline" },
    ]);
    expect(() => parseTheatreProjectState(line.serialize())).not.toThrow();
    const broken = JSON.parse(line.stringify());
    broken.sheetsById.sheet.sequence.tracksByObject.box.trackData.track.keyframes[0].type =
      "cubic";
    expect(() => parseTheatreProjectState(broken)).toThrow(/spline/);
    line.dispose();
  });
});
