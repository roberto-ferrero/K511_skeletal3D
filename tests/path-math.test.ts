import { describe, expect, it } from "vitest";
import {
  PathSampler,
  followPath,
  identityTransform,
  midPathPoint,
  movePathHandle,
  nextPathPoint,
  parseProject,
  pathOrientation,
  quatRotate,
  type PathAsset,
  type PathPoint,
} from "@k511/core";

const point = (
  id: string,
  position: [number, number, number],
  handle: [number, number, number] = [1, 0, 0],
  tilt = 0,
): PathPoint => ({
  id,
  position,
  in: [-handle[0], -handle[1], -handle[2]],
  out: handle,
  mode: "smooth",
  tilt,
});
const line: Pick<PathAsset, "points" | "closed"> = {
  closed: false,
  points: [point("a", [0, 0, 0]), point("b", [6, 0, 0])],
};
const close = (a: number[], b: number[], digits = 4) =>
  a.forEach((v, i) => expect(v).toBeCloseTo(b[i], digits));

describe("path geometry", () => {
  it("travels at even speed along a straight segment", () => {
    const sampler = new PathSampler(line);
    expect(sampler.length).toBeCloseTo(6, 3);
    close(sampler.sample(0).position, [0, 0, 0]);
    close(sampler.sample(0.25).position, [1.5, 0, 0], 2);
    close(sampler.sample(1).position, [6, 0, 0]);
    close(sampler.sample(0.5).tangent, [1, 0, 0]);
    // Open paths clamp.
    close(sampler.sample(2).position, [6, 0, 0]);
  });
  it("wraps closed paths and interpolates tilt", () => {
    const loop = {
      closed: true,
      points: [
        point("a", [0, 0, 0], [0, 0, 1], 0),
        point("b", [4, 0, 4], [1, 0, 0], 40),
      ],
    };
    const sampler = new PathSampler(loop);
    close(sampler.sample(1.25).position, sampler.sample(0.25).position);
    const tilt = sampler.sample(0.4).tilt;
    expect(tilt).toBeGreaterThan(0);
    expect(tilt).toBeLessThanOrEqual(40);
    expect(new PathSampler(line).sample(0.5).tilt).toBe(0);
  });
  it("points the forward axis along the curve and keeps up as up", () => {
    const q = pathOrientation([1, 0, 0], 0, "+Z");
    close(quatRotate(q, [0, 0, 1]), [1, 0, 0]);
    close(quatRotate(q, [0, 1, 0]), [0, 1, 0]);
    const x = pathOrientation([0, 0, -1], 0, "+X");
    close(quatRotate(x, [1, 0, 0]), [0, 0, -1]);
    // Banking 90° lays the up axis on its side.
    const banked = pathOrientation([0, 0, 1], 90, "+Z");
    close(quatRotate(banked, [0, 1, 0]), [-1, 0, 0]);
    // Straight up still gives a valid frame.
    const up = pathOrientation([0, 1, 0], 0, "+Z");
    close(quatRotate(up, [0, 0, 1]), [0, 1, 0]);
  });
  it("follows the path's placement and adds the object's offset", () => {
    const placement = {
      ...identityTransform(),
      position: [0, 2, 0] as [number, number, number],
    };
    const at = followPath(
      line,
      placement,
      0.5,
      "+Z",
      {
        position: [0, 1, 0],
        rotation: null,
      },
      [1, 1, 1],
    );
    close(at.position, [3, 3, 0], 2);
    close(quatRotate(at.rotation as never, [0, 0, 1]), [1, 0, 0]);
  });
  it("adds points and keeps smooth handles aligned", () => {
    const next = nextPathPoint(line.points, 1, "c");
    close(next.position, [8, 0, 0]);
    const middle = midPathPoint(line, 0, "m");
    close(middle.position, [3, 0, 0]);
    const moved = movePathHandle(line.points[0], "out", [0, 0, 2]);
    close(moved.in, [0, 0, -1]);
    const corner = movePathHandle(
      { ...line.points[0], mode: "corner" },
      "out",
      [0, 0, 2],
    );
    close(corner.in, [-1, 0, 0]);
  });
  it("validates path assets in a project", () => {
    const asset: PathAsset = {
      version: 1,
      id: "path-1",
      name: "Path",
      revision: 1,
      kind: "path",
      closed: false,
      points: line.points.map((p) => ({ ...p })),
    };
    const project = {
      version: 1 as const,
      id: "p",
      name: "P",
      assets: [asset],
      resources: [],
      instances: [],
    };
    expect(parseProject(project).assets[0].kind).toBe("path");
    expect(() =>
      parseProject({
        ...project,
        assets: [{ ...asset, points: [line.points[0], line.points[0]] }],
      }),
    ).toThrow();
  });
});
