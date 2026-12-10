import type { PathAsset, PathPoint, Transform } from "./model";

/**
 * Geometry of a path asset: cubic Bézier segments between consecutive points
 * (and from the last back to the first when closed). Pure math, no renderer:
 * the viewport draws it and the timeline moves objects along it.
 */
export type Vec3 = [number, number, number];
export type Quat = [number, number, number, number];
/** The local axis of a follower that points along the path. */
export const PATH_FORWARD_AXES = ["+Z", "-Z", "+X", "-X", "+Y", "-Y"] as const;
export type PathForwardAxis = (typeof PATH_FORWARD_AXES)[number];

const add = (a: Vec3, b: Vec3): Vec3 => [a[0] + b[0], a[1] + b[1], a[2] + b[2]];
const sub = (a: Vec3, b: Vec3): Vec3 => [a[0] - b[0], a[1] - b[1], a[2] - b[2]];
const scale = (a: Vec3, s: number): Vec3 => [a[0] * s, a[1] * s, a[2] * s];
const length = (a: Vec3) => Math.hypot(a[0], a[1], a[2]);
const cross = (a: Vec3, b: Vec3): Vec3 => [
  a[1] * b[2] - a[2] * b[1],
  a[2] * b[0] - a[0] * b[2],
  a[0] * b[1] - a[1] * b[0],
];
const normalize = (a: Vec3, fallback: Vec3 = [0, 0, 1]): Vec3 => {
  const l = length(a);
  return l > 1e-9 ? scale(a, 1 / l) : fallback;
};

export interface PathSegment {
  /** Start point, its out handle, the end's in handle, end point. */
  controls: [Vec3, Vec3, Vec3, Vec3];
  tilt: [number, number];
}
export function pathSegments(path: Pick<PathAsset, "points" | "closed">) {
  const points = path.points;
  const segments: PathSegment[] = [];
  const count =
    points.length < 2 ? 0 : path.closed ? points.length : points.length - 1;
  for (let i = 0; i < count; i++) {
    const a = points[i],
      b = points[(i + 1) % points.length];
    segments.push({
      controls: [
        a.position,
        add(a.position, a.out),
        add(b.position, b.in),
        b.position,
      ],
      tilt: [a.tilt, b.tilt],
    });
  }
  return segments;
}
function bezier([p0, p1, p2, p3]: PathSegment["controls"], t: number): Vec3 {
  const u = 1 - t;
  const w = [u * u * u, 3 * u * u * t, 3 * u * t * t, t * t * t];
  return [0, 1, 2].map(
    (axis) =>
      w[0] * p0[axis] + w[1] * p1[axis] + w[2] * p2[axis] + w[3] * p3[axis],
  ) as Vec3;
}
function derivative(
  [p0, p1, p2, p3]: PathSegment["controls"],
  t: number,
): Vec3 {
  const u = 1 - t;
  return [0, 1, 2].map(
    (axis) =>
      3 * u * u * (p1[axis] - p0[axis]) +
      6 * u * t * (p2[axis] - p1[axis]) +
      3 * t * t * (p3[axis] - p2[axis]),
  ) as Vec3;
}

const STEPS = 48;
/** Arc-length table, so equal progress means equal distance travelled. */
export class PathSampler {
  readonly segments: PathSegment[];
  readonly length: number;
  private table: { segment: number; t: number; distance: number }[] = [];
  constructor(private readonly path: Pick<PathAsset, "points" | "closed">) {
    this.segments = pathSegments(path);
    let distance = 0;
    this.segments.forEach((segment, index) => {
      let previous = bezier(segment.controls, 0);
      if (index === 0) this.table.push({ segment: 0, t: 0, distance: 0 });
      for (let step = 1; step <= STEPS; step++) {
        const t = step / STEPS,
          point = bezier(segment.controls, t);
        distance += length(sub(point, previous));
        previous = point;
        this.table.push({ segment: index, t, distance });
      }
    });
    this.length = distance;
  }
  /** Segment and curve parameter at a fraction of the total length. */
  private locate(progress: number) {
    const target = progress * this.length;
    let low = 0,
      high = this.table.length - 1;
    while (high - low > 1) {
      const middle = (low + high) >> 1;
      if (this.table[middle].distance < target) low = middle;
      else high = middle;
    }
    const a = this.table[low],
      b = this.table[high];
    if (a.segment !== b.segment) return { segment: b.segment, t: 0 };
    const span = b.distance - a.distance;
    const f = span > 1e-12 ? (target - a.distance) / span : 0;
    return { segment: a.segment, t: a.t + (b.t - a.t) * f };
  }
  /**
   * Position, direction and tilt at `progress` (0 start, 1 end). Open paths
   * clamp; closed paths wrap, so 1.5 is half a lap past the start.
   */
  sample(progress: number): { position: Vec3; tangent: Vec3; tilt: number } {
    const first = this.path.points[0];
    if (!this.segments.length || this.length < 1e-9)
      return {
        position: [...first.position],
        tangent: [0, 0, 1],
        tilt: first.tilt,
      };
    const u = this.path.closed
      ? progress - Math.floor(progress)
      : Math.min(1, Math.max(0, progress));
    const { segment, t } = this.locate(u);
    const s = this.segments[segment];
    let tangent = derivative(s.controls, t);
    // A handle on its own point gives no direction there: look a bit ahead.
    if (length(tangent) < 1e-9)
      tangent = sub(
        bezier(s.controls, Math.min(1, t + 1e-3)),
        bezier(s.controls, Math.max(0, t - 1e-3)),
      );
    return {
      position: bezier(s.controls, t),
      tangent: normalize(tangent),
      tilt: s.tilt[0] + (s.tilt[1] - s.tilt[0]) * t,
    };
  }
  /** Points along the curve, for drawing it. */
  polyline(stepsPerSegment = 32): Vec3[] {
    if (!this.segments.length)
      return this.path.points.map((p) => [...p.position] as Vec3);
    const out: Vec3[] = [];
    this.segments.forEach((segment, index) => {
      for (let step = index ? 1 : 0; step <= stepsPerSegment; step++)
        out.push(bezier(segment.controls, step / stepsPerSegment));
    });
    return out;
  }
}

export function quatMultiply(a: Quat, b: Quat): Quat {
  const [ax, ay, az, aw] = a,
    [bx, by, bz, bw] = b;
  return [
    aw * bx + ax * bw + ay * bz - az * by,
    aw * by - ax * bz + ay * bw + az * bx,
    aw * bz + ax * by - ay * bx + az * bw,
    aw * bw - ax * bx - ay * by - az * bz,
  ];
}
export function quatAxisAngle(axis: Vec3, radians: number): Quat {
  const s = Math.sin(radians / 2);
  const n = normalize(axis);
  return [n[0] * s, n[1] * s, n[2] * s, Math.cos(radians / 2)];
}
export function quatRotate(q: Quat, v: Vec3): Vec3 {
  const u: Vec3 = [q[0], q[1], q[2]];
  const t = scale(cross(u, v), 2);
  return add(add(v, scale(t, q[3])), cross(u, t));
}
/** Rotation whose columns are the given orthonormal axes. */
function quatFromBasis(x: Vec3, y: Vec3, z: Vec3): Quat {
  const [m00, m10, m20] = x,
    [m01, m11, m21] = y,
    [m02, m12, m22] = z;
  const trace = m00 + m11 + m22;
  let q: Quat;
  if (trace > 0) {
    const s = 0.5 / Math.sqrt(trace + 1);
    q = [(m21 - m12) * s, (m02 - m20) * s, (m10 - m01) * s, 0.25 / s];
  } else if (m00 > m11 && m00 > m22) {
    const s = 2 * Math.sqrt(1 + m00 - m11 - m22);
    q = [0.25 * s, (m01 + m10) / s, (m02 + m20) / s, (m21 - m12) / s];
  } else if (m11 > m22) {
    const s = 2 * Math.sqrt(1 + m11 - m00 - m22);
    q = [(m01 + m10) / s, 0.25 * s, (m12 + m21) / s, (m02 - m20) / s];
  } else {
    const s = 2 * Math.sqrt(1 + m22 - m00 - m11);
    q = [(m02 + m20) / s, (m12 + m21) / s, 0.25 * s, (m10 - m01) / s];
  }
  const l = Math.hypot(...q);
  return q.map((v) => v / l) as Quat;
}
/** Turns the chosen local axis onto local +Z. */
const AXIS_TO_Z: Record<PathForwardAxis, Quat> = {
  "+Z": [0, 0, 0, 1],
  "-Z": quatAxisAngle([0, 1, 0], Math.PI),
  "+X": quatAxisAngle([0, 1, 0], -Math.PI / 2),
  "-X": quatAxisAngle([0, 1, 0], Math.PI / 2),
  "+Y": quatAxisAngle([1, 0, 0], Math.PI / 2),
  "-Y": quatAxisAngle([1, 0, 0], -Math.PI / 2),
};
/**
 * Orientation that points `forward` along the tangent, keeps the world up
 * (Y) as up as possible, then banks by `tilt` degrees around the tangent.
 */
export function pathOrientation(
  tangent: Vec3,
  tilt: number,
  forward: PathForwardAxis = "+Z",
): Quat {
  const z = normalize(tangent);
  let x = cross([0, 1, 0], z);
  // Going straight up or down: any horizontal side will do.
  if (length(x) < 1e-6) x = cross([0, 0, -1], z);
  x = normalize(x, [1, 0, 0]);
  const y = cross(z, x);
  const frame = quatFromBasis(x, y, z);
  const bank = quatAxisAngle([0, 0, 1], (tilt * Math.PI) / 180);
  return quatMultiply(
    quatMultiply(frame, bank),
    AXIS_TO_Z[forward] ?? AXIS_TO_Z["+Z"],
  );
}

/**
 * Where an object bound to a path is: the path's placement, then the point
 * at `progress` turned along the curve, then the object's own offset in
 * that frame (null keeps it on the curve with its forward axis ahead).
 */
export function followPath(
  path: Pick<PathAsset, "points" | "closed">,
  placement: Transform,
  progress: number,
  forward: PathForwardAxis,
  offset: { position: Vec3 | null; rotation: Quat | null },
  scaleValue: Vec3,
  sampler = new PathSampler(path),
): Transform {
  const sample = sampler.sample(progress);
  const frame = pathOrientation(sample.tangent, sample.tilt, forward);
  const local = offset.position
    ? add(sample.position, quatRotate(frame, offset.position))
    : sample.position;
  const scaled: Vec3 = [
    local[0] * placement.scale[0],
    local[1] * placement.scale[1],
    local[2] * placement.scale[2],
  ];
  const position = add(
    placement.position,
    quatRotate(placement.rotation as Quat, scaled),
  );
  let rotation = quatMultiply(placement.rotation as Quat, frame);
  if (offset.rotation) rotation = quatMultiply(rotation, offset.rotation);
  const l = Math.hypot(...rotation);
  return {
    position,
    rotation: rotation.map((v) => v / l) as Quat,
    scale: scaleValue,
  };
}

/** A new point after `index`, continuing the curve's direction. */
export function nextPathPoint(
  points: readonly PathPoint[],
  index: number,
  id: string,
): PathPoint {
  const point = points[index];
  const before = points[index - 1];
  const direction = before
    ? normalize(sub(point.position, before.position), [1, 0, 0])
    : ([1, 0, 0] as Vec3);
  const position = add(point.position, scale(direction, 2));
  return {
    id,
    position,
    in: scale(direction, -0.7),
    out: scale(direction, 0.7),
    mode: "smooth",
    tilt: point.tilt,
  };
}
/** A new point halfway along the segment that starts at `index`. */
export function midPathPoint(
  path: Pick<PathAsset, "points" | "closed">,
  index: number,
  id: string,
): PathPoint {
  const segment = pathSegments(path)[index];
  if (!segment) return nextPathPoint(path.points, index, id);
  const position = bezier(segment.controls, 0.5);
  const tangent = scale(derivative(segment.controls, 0.5), 1 / 6);
  return {
    id,
    position,
    in: scale(tangent, -1),
    out: tangent,
    mode: "smooth",
    tilt: (segment.tilt[0] + segment.tilt[1]) / 2,
  };
}
/**
 * Moves one handle. A smooth point turns its other handle to stay on the
 * same line, keeping that handle's length.
 */
export function movePathHandle(
  point: PathPoint,
  handle: "in" | "out",
  value: Vec3,
): PathPoint {
  const next = { ...point, [handle]: value };
  if (point.mode !== "smooth") return next;
  const other = handle === "in" ? "out" : "in";
  const keep = length(point[other]) || length(value);
  next[other] = scale(normalize(scale(value, -1), [1, 0, 0]), keep);
  return next;
}

/**
 * Timeline channels of an object that follows a path: which path (a placed
 * path's instance id, or NO_PATH), how far along it (0 start, 1 end) and
 * which of its local axes points ahead.
 */
export const PATH_CHANNEL = "path";
export const PATH_PROGRESS_CHANNEL = "progress";
export const PATH_FORWARD_CHANNEL = "forward";
export const NO_PATH = "none";
export const PATH_CHANNELS = [
  PATH_CHANNEL,
  PATH_PROGRESS_CHANNEL,
  PATH_FORWARD_CHANNEL,
] as const;

/**
 * Handles that make the curve pass smoothly through every smooth point:
 * each points along the line between its neighbours, a third of the way to
 * the neighbour on its side. Corner points keep theirs.
 */
export function smoothPathHandles<
  T extends Pick<PathAsset, "points" | "closed">,
>(path: T): T {
  const points = path.points;
  const n = points.length;
  if (n < 2) return path;
  return {
    ...path,
    points: points.map((point, i) => {
      if (point.mode !== "smooth") return point;
      const prev =
        i > 0 ? points[i - 1] : path.closed ? points[n - 1] : undefined;
      const next =
        i < n - 1 ? points[i + 1] : path.closed ? points[0] : undefined;
      const toPrev = prev ? sub(prev.position, point.position) : null;
      const toNext = next ? sub(next.position, point.position) : null;
      const direction = normalize(
        toPrev && toNext ? sub(toNext, toPrev) : (toNext ?? scale(toPrev!, -1)),
        [1, 0, 0],
      );
      const before = toPrev ? length(toPrev) / 3 : length(toNext!) / 3;
      const after = toNext ? length(toNext) / 3 : length(toPrev!) / 3;
      return {
        ...point,
        in: scale(direction, -before),
        out: scale(direction, after),
      };
    }),
  };
}
