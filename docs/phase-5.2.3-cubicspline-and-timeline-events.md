# CUBICSPLINE curves and timeline events

Implemented on 2026-12-09. It closes plan task **5.2.3** and delivers the
timeline-marker part of **6.1** (see the [numbered plan](plans/2026-10-28-3d-editor-lab/plan.md)).
The tutorial «Pulir la animación» walks through both
([guided tutorials](tutorials.md)).

## CUBICSPLINE segments

- Timeline411 has a third keyframe type, `spline`, next to `bezier` and
  `hold`. It is glTF CUBICSPLINE: a cubic Hermite curve between two keys. The
  segment that starts at a key is a spline when that key's type is `spline`.
- Each key may carry `inTangent` and `outTangent`, with the same shape as its
  value (a number, or a map such as a quaternion `{x, y, z, w}`), in value units
  per second, as in glTF. A segment uses the left key's out-tangent and the
  right key's in-tangent. A missing tangent is automatic: Catmull-Rom from the
  neighbouring keys, one-sided at the ends.
- Quaternion values are interpolated per component and normalized, as glTF
  players do.
- **Editing.** The interpolation picker lists **CUBICSPLINE**. With a key
  selected whose segments are splines, the toolbar shows **Tangentes**: the
  incoming and outgoing tangent as comma-separated numbers (empty means
  automatic; the placeholder shows the automatic value). Changes are undoable
  transactions (`setKeyframeTangents`).
- **Import.** A glTF CUBICSPLINE channel keeps its own keys and tangents as
  spline keys instead of being resampled per frame, so the curve stays exact.
  A channel whose first key is after 0 s gets a held key at 0 s, as glTF holds
  the first value. Other smooth curves are still resampled. The GLB is never
  changed.
- **Export.** The rig export still bakes clips at 30 fps with IK solved, so any
  glTF player reproduces the spline exactly at those samples.
- When a selected keyframe adds its fields, the timeline toolbar wraps onto
  more rows instead of widening the panel.

## Timeline events

- Clips authored in the editor show Timeline411's **Eventos** group: event
  families (`+` on the row) and cues on them (the family row's keyframe
  button), with a label and an optional JSON payload. Imported clips show
  it too since 2026-12-09: their events are saved with the clip's edits and the
  GLB is not changed.
- Authored clips accept the event track in validation and evaluation.
- **Rules.** The asset's event rules list each cue as a source:
  `"Saludo" pasa por «pico»`. A rule whose cue was deleted keeps its data and
  shows as a deleted timeline event.
- **Test Scene.** While a clip started by a rule plays, each cue it crosses
  fires once, in time order, even within one large frame step, before the clip's
  end is handled. It logs `event · <asset> · <cue>` and runs the matching marker
  rules at the cue's own time. Editing, seeking and preview never fire events,
  because only Test Scene dispatches them.

Still open in 6.1: custom named events and the emit action, markers on the
default looping clips (every iteration), and the event log with cycle report.

## Timeline411 changes

The changes to the vendored Timeline411 are in
[`handoff/tmog-timeline411-spline-events.patch`](handoff/tmog-timeline411-spline-events.patch),
to apply in TMOG after `tmog-timeline411.patch`. The upstream Timeline411 tests
(`npm run test:upstream`) pass with the new option.

## Verification

- `npm test`: 295 tests in 53 files pass, including `spline-interpolation`,
  the CUBICSPLINE import test and the Test Scene marker tests.
- `npm run test:upstream`: 136 tests in 25 files.
- `npm run typecheck`, `npm run lint` and `npm run check:tutorials` (three
  tutorials in English and Spanish) pass.
