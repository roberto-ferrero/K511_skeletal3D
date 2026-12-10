# Path assets

A **Path** is a library asset (`kind: "path"`): a 3D curve of cubic Bézier
segments that objects can travel along in a timeline.

## Data

```ts
{ kind: "path", closed: boolean, points: PathPoint[] /* 1…512 */ }
PathPoint = {
  id, position: [x, y, z],
  in: [x, y, z], out: [x, y, z], // handles, relative to the point
  mode: "smooth" | "corner",     // smooth keeps both handles on one line
  tilt: number,                  // banking in degrees around the travel direction
}
```

Segments join each point to the next (and the last to the first when
`closed`). The geometry lives in `packages/editor3d-core/src/pathMath.ts`:
`PathSampler` samples by arc length, so equal progress means equal distance;
`pathOrientation` and `followPath` build the follower's transform.

## Editing

- **Add path** (spline button in the library) creates a path with one point at
  the origin, places it in the scene and opens it.
- The inspector lists the points: **Add point** (after the selected one, or
  halfway to the next), **Insert before**, **Delete point**, **Closed (loop)**
  and **Smooth curve** (turns every smooth point's handles so the curve flows
  through it; corner points keep theirs).
- The selected point's form edits its position, both handles, kind and tilt
  (Apply point). Clicking a point or handle in the viewport selects it and the
  gizmo moves it; a smooth point turns its other handle to match.
- Paths are drawn as an orange line. Testing the scene hides them.

## Following a path

An object in a timeline offers three more properties when a path is placed
next to it (same parent):

| Property   | Value                                  |
| ---------- | -------------------------------------- |
| `path`     | which placed path (`none` to leave it) |
| `progress` | 0 start … 1 end; closed paths wrap      |
| `forward`  | local axis that looks ahead (`+Z`…)    |

The object stands on the curve at `progress`, its `forward` axis along the
direction of travel, world Y as up, banked by the interpolated tilt. Keyframe
curves on `progress` control easing. If the object also has `position` or
`rotation` tracks, they are an offset in the path's frame (for example 1 m
above the curve); without them it sits on the curve. Moving or rotating the
path's instance moves the route. While an object follows a path its gizmo does
not edit keyframes: key it in the timeline.

Timeline411 shows a choice by its label (the path's name), not its id: see
[`handoff/tmog-timeline411-choice-labels.patch`](handoff/tmog-timeline411-choice-labels.patch).

Not yet: an asset's own clip that follows a path is previewed while editing
that asset, but not when the clip plays inside the scene; and the path itself
cannot be animated.
