# Timeline 411 glossary and concepts

This document defines the vocabulary used to study Theatre.js and design
Timeline 411 with its logic core separated from its HTML, SVG, Canvas, or WebGL
representations. Its canonical animation state uses the same JSON model as
Theatre.js 0.7.2.

The proposed specification for interacting with the timeline and its events is
in [Timeline API and events](./timeline_api.md).

The reference studied is Theatre.js 0.7.2. Some terms describe Theatre.js concepts,
while others are proposed names for our architecture.

## Contents

1. [Concept map](#1-concept-map)
2. [Document structure](#2-document-structure)
3. [Props and object bindings](#3-props-and-object-bindings)
4. [Tracks and channels](#4-tracks-and-channels)
5. [Keyframes](#5-keyframes)
6. [Segments and interpolation](#6-segments-and-interpolation)
7. [Bezier curves](#7-bezier-curves)
8. [Evaluation](#8-evaluation)
9. [Time and playback](#9-time-and-playback)
10. [Clocks and updates](#10-clocks-and-updates)
11. [Editing and history](#11-editing-and-history)
12. [Selection](#12-selection)
13. [Snapping](#13-snapping)
14. [Coordinates, zoom, and scroll](#14-coordinates-zoom-and-scroll)
15. [Visual components](#15-visual-components)
16. [Interaction and detection](#16-interaction-and-detection)
17. [State and reactivity](#17-state-and-reactivity)
18. [Decoupled representation](#18-decoupled-representation)
19. [Proposed ports and adapters](#19-proposed-ports-and-adapters)
20. [Ambiguous terms](#20-ambiguous-terms)
21. [Recommended canonical vocabulary](#21-recommended-canonical-vocabulary)

## 1. Concept map

The chain linking animation data to a mesh is:

```text
Project
└─ Sheet / Composition
   ├─ Sequence
   │  ├─ Track
   │  │  └─ Keyframe
   │  └─ Playhead
   └─ Timeline Object
      └─ Property / Prop
         └─ Binding Adapter
            └─ Mesh, material, camera, DOM, audio, etc.
```

A value flows through playback as follows:

```text
Clock
  │
  ▼
TimelinePlayer ──► current time
                        │
                        ▼
                 TimelineEvaluator
                        │
                        ▼
                  evaluated values
                        │
                        ▼
                   BindingAdapter
                        │
              ┌─────────┴─────────┐
              ▼                   ▼
        Three.js mesh        HTML element
```

The intended architectural separation is:

```text
DATA                   LOGIC                 REPRESENTATION

TimelineDocument ───► Store/Evaluator ─────► RenderModel
Tracks                Player                 HTML Renderer
Keyframes             Viewport               WebGL Renderer
Props                 Snapping               SVG Renderer
```

## 2. Document structure

### Timeline Document

Timeline 411's public alias for the Theatre.js 0.7.2-compatible `ProjectState`.
It contains `sheetsById`, `definitionVersion`, and `revisionHistory`; each sheet
stores duration, time subdivisions, static overrides, tracks, and keyframes.

It is the animation's source of truth and contains no references to DOM elements,
Three.js objects, WebGL buffers, or GUI-specific state. The generated JSON must be
usable directly with Theatre.js 0.7.2's `getProject(id, {state})`.

### Project

Theatre.js root container. It groups sheets, exported state, configuration, and
resources. Although Timeline 411 exposes handles with other names, its JSON always
preserves Theatre.js's root project structure.

### Sheet

A Theatre.js composition grouping animated objects under the same sequence.
It can be understood as a scene, clip, or composition.

```text
Sheet: Animated scene
├─ Torus Knot
├─ Camera
├─ Directional Light
└─ Environment
```

### Composition

Proposed alternative name for `Sheet`. It represents a complete animation unit
with a duration, tracks, and related objects. This is a Timeline 411 API name;
serialization stores it as a sheet inside `sheetsById`.

### Sheet Instance

An instance of a sheet that reuses the same animation definition but has an
independent playback position. It allows a shared animation to be applied to
multiple objects.

### Sequence

A set of tracks sharing a duration, time unit, and playhead. In Theatre.js,
each sheet exposes its sequence through `sheet.sequence`.

### Timeline Object

The logical representation of an animatable entity. It is not the actual mesh,
camera, or HTML element: it only declares the props the timeline can control.

### Object ID

A stable identifier for an object within the document. It must not depend on the
object's position in an array or its visual position in the editor.

### Definition Version

The version of the schema used to serialize the document. It allows documents to
be recognized and migrated. For Theatre.js 0.7.2 compatibility, Timeline 411 emits
`definitionVersion: "0.4.0"`.

### Serialization

Conversion of canonical state to Theatre.js 0.7.2's `ProjectState`. It must be
separate from the store, evaluator, and renderers, and must not add Timeline
411-specific keys.

### Deserialization

Loading and validating a Theatre.js 0.7.2 `ProjectState` without transforming it
into a second model. It must check the version, duplicate IDs, types, invalid
times, and out-of-order keyframes.

### Migration

Explicit transformation between versions of the Theatre format. It must not
happen silently or claim 0.7.2 compatibility until a direct loading test with
`getProject()` passes.

### Editor Sidecar

A separate document storing only Timeline 411 preferences: views, zoom, scroll,
panels, and collapsed rows. It is not mixed into the animation JSON.

```text
animation.json              Theatre.js 0.7.2-compatible state
timeline411.editor.json     Timeline 411-specific visual state
```

## 3. Props and object bindings

### Property / Prop

A logical value that the timeline can control. Examples:

```text
position.x
rotation.y
material.opacity
light.intensity
visible
```

### Property Path / Prop Path

A path identifying a prop within a compound object.

```ts
["rotation", "x"][("material", "opacity")]["visible"];
```

### Encoded Prop Path

The serialized representation of a property path. Theatre.js uses JSON strings:

```json
{
  "trackIdByPropPath": {
    "[\"rotation\",\"x\"]": "Q9IUK1iBde"
  }
}
```

Encoding must be encapsulated so the rest of the system does not depend on its
textual format.

### Leaf Prop

A terminal prop containing an animatable value. `rotation.x` is a leaf prop;
`rotation` is a container.

### Compound Prop

A prop grouping other props:

```text
rotation
├─ x
├─ y
└─ z
```

Compound props help organize the editor and perform operations on multiple
channels.

### Prop Schema

A contract declaring the available props, their types, initial values, ranges,
and interpolation rules.

### Property Catalog

Runtime metadata specifying which schema props the interface can offer as layers.
Each entry contains a property path, label, category, and optionally a function to
read the host object's current value.

The catalog does not replace the prop schema: it only organizes and exposes a
subset of its references. Timeline 411 keeps it outside `animation.json` so the
core does not depend on Three.js, the DOM, or specific cameras and materials.

### Object Type

An identifier for the object type a catalog is registered for. Examples:
`three.mesh` or `three.perspective-camera`. It allows the host application to offer
different properties without introducing `instanceof` or Three.js imports into
the timeline core.

### Available Property

A prop declared in the schema and catalog that has neither a static override nor
a track yet. It is a candidate for the selector opened with the `+` button.

### Active Property

A prop already included in the document because it has a static override or is
sequenced. It no longer appears in the selector, preventing duplicates.

### Property Activation

An operation turning an available property into an active property. Timeline 411
reads its current value, validates it against the prop type, and creates a static
override within a reversible transaction. Activating a compound such as `position`
adds its `x`, `y`, and `z` leaf props together.

### Property Deactivation

The reverse operation, turning an active property into an available property.
It removes its static overrides, tracks, and keyframes in a single reversible
transaction. For a compound, it affects all leaf props and never leaves channels
partially active.

The renderer-neutral `TimelineObjectPropertyCatalog.deactivate()` API does not
show dialogs. Each renderer decides how to confirm the loss of keyframes. After
the operation, any selection referencing deleted keys must be cleaned up.

### Host Value Reader

The optional `read()` callback on a catalog entry. It obtains the current value
from the mesh, camera, material, or other host object at the moment the property
is activated. It is runtime logic and is never serialized.

### Prop Type

A prop's semantic type: number, boolean, string, enum, vector, color, etc. The type
determines how its value is validated, edited, and interpolated.

### Default Value

The value declared in the schema. It is used when there is no more specific value
or any keyframes.

### Initial Value

An initial value supplied by a specific instance. It can override the default
without changing the shared definition.

### Static Override

An edited value that is not yet animated with keyframes. Theatre.js persists it
separately from tracks.

### Sequenced Value

The value produced by a track at the current position. While a prop is sequenced,
this result controls its output.

The conceptual precedence is:

```text
Default Value
      │
      ▼
Initial Value
      │
      ▼
Static Override
      │
      ▼
Sequenced Value
```

### Target

A logical address identifying a track's destination. Examples:

```text
torus.rotation.x
camera.position.z
keyLight.intensity
material.opacity
```

The target is application-domain information; the evaluator should neither resolve
it nor know the final object.

### Binding

The relationship between a logical timeline prop and an actual application
property.

### Binding Adapter

The adapter responsible for applying evaluated values to the final system. There
may be one adapter for Three.js, another for the DOM, and another for audio.

```text
Logical target               Actual property

torus.rotation.x  ────────►  mesh.rotation.x
torus.visible     ────────►  mesh.visible
light.intensity   ────────►  light.intensity
material.color    ────────►  material.color
```

### Value Sink

The final consumer of an evaluated value: a mesh, material, camera, component,
audio node, or any external system.

## 4. Tracks and channels

### Track

The evolution of a single prop over time. It contains a stable identity, a target,
a default value, and an ordered list of keyframes.

### Track ID

A stable track identifier. It must not be replaced by its array index because the
visual order can change.

### Track Type

The strategy used to evaluate a track. Theatre.js 0.7.2's main type is
`BasicKeyframedTrack`.

### Channel

An individual component of a compound value. `position.x`, `position.y`, and
`position.z` are three channels.

A track and a channel can coincide, but they are not necessarily the same concept.
A vector could be stored as one vector track or as three scalar tracks.

### Numeric Track

A track producing interpolatable numeric values: position, rotation, scale,
intensity, opacity, etc.

### Discrete Track

A track whose values are not continuously blended, such as boolean, string, enum,
or resource changes.

### Vector Track

A track whose value contains several numeric components. Whether it is edited as
a unit or through independent channels must be defined.

### Color Track

A track specialized for colors. It must declare its interpolation space: RGB,
HSL, OKLab, or another.

### Event Track

A track that triggers events when crossing specified times. It differs from a
value track because the crossing, direction, and whether the playhead jumps over
an event matter.

In Timeline 411, each event track represents an **event family**. It is a discrete
track: it neither interpolates values nor draws connectors between cues. It is
stored as a valid `BasicKeyframedTrack` inside the reserved object
`__Timeline411_Events__`, keeping the JSON directly loadable in Theatre.js 0.7.2.

### Event Family

A named category occupying an event row, for example `Explosión` (Explosion) or
`Cambiar cámara` (Switch camera). A family contains zero or more event cues. It can
be created, renamed, collapsed, and deleted; deleting it removes all its cues,
whereas deleting its last cue preserves the empty family.

### Event Cue

An instantaneous point at a time within an event family. It uses a visually
distinct keyframe but has no outgoing segment or easing. It can have an optional
label and payload. Moving it applies the same snapping and time-collision rules
as property keyframes.

### Event Payload

Optional data delivered to the consumer when a cue is triggered. Timeline 411
supports strings, booleans, finite numbers, and nested objects compatible with its
serializable model. The current version does not support arrays or `null`.

### Event Trigger

The runtime `event:trigger` notification emitted when playback crosses an event
cue. It includes the family, label, payload, position, direction, iteration, and
interval traversed by the player. A large jump can trigger several cues in time
order, and loops trigger them again on each iteration. `seek()` does not trigger
them, avoiding side effects during editing or scrubbing.

### Crossing Semantics

The rule deciding whether a cue belongs to the time interval traversed between
two ticks. Normal forward playback uses an interval open on the left and closed
on the right, except at the start of playback or an iteration, which includes
time zero. This rule prevents duplicates on consecutive ticks without losing
cues when the clock skips several frames.

### Group Track

A visual grouping of several tracks. It does not necessarily need to be persisted
as an evaluatable entity.

### Muted Track

A track temporarily ignored by the evaluator. It helps compare variations without
deleting data.

### Locked Track

A visible but non-editable track. Locking belongs to editing state and not
necessarily to the exported animation.

### Track, Channel, and Row

This distinction is useful:

```text
Track    = evaluatable unit in the model
Channel  = animatable component of a property
Row      = visual representation in the editor
```

## 5. Keyframes

### Keyframe

A point in time assigning a value to a track. It is the main editing unit in
keyframe-based animation.

### Keyframe ID

A stable keyframe identity. It allows the keyframe to be moved, reordered, and
selected without losing references.

### Keyframe Time

A keyframe's position in time. Seconds are recommended as the canonical storage
unit, with frames used only for formatting and snapping.

In Timeline 411, it is edited through the toolbar's `KF` field when a keyframe is
selected. It differs from `Position`: moving the playhead does not change the
keyframe or clear the selection. On confirmation, the time snaps to the nearest
frame, is validated against `[0, duration]`, and is saved in an undoable/redoable
transaction. The playhead is then synchronized to the new time.

Without a selected keyframe, the contextual block containing `KF` is hidden. It
does not display the playhead, which has an independent indicator in the basic
controls block.

### Selected Keyframe Context

A framed contextual toolbar block that appears only when exactly one keyframe is
selected. It contains editable time and the outgoing segment's easing. The rest
of the toolbar keeps basic controls and global actions separate.

Easing appears as a preset when explicitly chosen and its handles match, as
`Curva importada` (Imported curve) when the JSON preserves a custom curve with
`type` omitted or with handles matching no preset, and as `Sin segmento` (No
segment) for the last keyframe, where the selector is disabled. New segments
are `Linear` by default. An imported curve stays unchanged until the user
explicitly chooses a preset to replace it.

When the segment is custom, `[Edit]` appears to the right of the selector.
`Curva importada` is also selectable from any preset: it creates a custom curve
initially identical to `Ease In Out` and opens its editor. The panel anchors to
the right of the selector and moves to the left or below if space is insufficient.

### Keyframe Value

The value the track reaches at the keyframe's time. It must be compatible with
the track's type.

### Previous Keyframe

The keyframe immediately before the evaluated time. It forms the left endpoint
of the active segment.

### Next Keyframe

The keyframe immediately after the evaluated time. It forms the right endpoint
of the active segment.

### Active Segment

The segment containing the current time position. It can be cached during
playback to avoid repeated searches.

### Keyframe Collision

A situation where two keyframes in the same track occupy the same time. The
implementation must decide whether to replace them, merge them, or reject the
operation. Timeline 411 rejects the edit if another keyframe in the same track
occupies the destination frame; it neither replaces nor deletes the existing
keyframe. During a multi-keyframe move, it restricts the entire group's delta and
stops one frame before the first unselected keyframe without changing internal
offsets.

### Keyframe Toggle

A diamond control associated with a primitive property. In Timeline 411, `◇`
means no keyframe exists at the playhead, and `◆` means one does. Activating it
creates or deletes the keyframe through the editor, whether the representation
is HTML or WebGL.

The first activation on a static property creates its track. Removing its only
keyframe deletes the track and preserves the evaluated value as a static override.

### Empty Track

A track present in `trackIdByPropPath` and `trackData` whose keyframe list is
empty. It produces no value during evaluation. Timeline 411 allows it to be
populated using the diamond or `addKeyframeAt()`; the initial value comes from
the property's evaluated value. The normal deletion flow avoids creating empty
tracks by automatically unsequencing a track when its last key is removed.

### Aggregate Keyframe

A visual symbol representing several keyframes at the same time. For example,
the `rotation` row can show an aggregate diamond for the `x`, `y`, and `z`
keyframes.

```text
rotation     ◆──────────────◆
rotation.x   ●──────────────●
rotation.y   ●──────────────●
rotation.z   ●──────────────●
```

The aggregate keyframe belongs to the view model. It does not necessarily exist
in the persistent document.

### Aggregate Connector

An informational gray line summarizing segments from all descendant tracks in an
object or compound-group row. It is not obtained simply by connecting all
consecutive aggregate keyframes: doing so could display animation across a gap
where no track has a segment.

Timeline 411 computes the time union of descendant connectors: it merges
overlapping or adjacent intervals and keeps intervals separated by gaps apart.
The result belongs to the view model, is renderer-neutral and non-interactive,
and is not persisted in `animation.json`.

```text
track A     ●──────●
track B        ●────────●       ●────●
aggregate  ◆────────────◆       ◆────◆
```

### Keyframe Group

A set of keyframes selected and edited as a unit. It can span several tracks.
Timeline 411 supports creating one with `Ctrl/Cmd + click`, moving it by dragging
any member, and deleting it with `Delete` or `Backspace`. Moving and deleting each
produce a single history entry. If deletion empties a track, Timeline 411
unsequences it and preserves the evaluated value as a static override.

### Connected Right

A Theatre.js property indicating whether a keyframe is connected to the next one.
When `false`, Theatre holds the left value instead of interpolating.

In a custom model, this can be expressed more directly through the outgoing
segment's interpolation type.

## 6. Segments and interpolation

### Segment

The interval between two consecutive keyframes. The interpolation curve
conceptually belongs to the segment.

```text
Keyframe A                          Keyframe B
(timeA, valueA)                     (timeB, valueB)
       ●──────────────────────────────────●
```

### Interpolation

Calculation of the intermediate value between two values. It depends on the
prop's semantic type.

### Easing

Transformation of time progress to produce acceleration, deceleration, or other
behavior. It does not calculate the final value by itself.

### Easing Visual Descriptor

Derived metadata assigning each easing a label, color, line pattern, and, where
applicable, Bezier handles. It lets the selector, HTML/SVG connectors, and a future
WebGL view share the same visual code without adding it to the animation document.

| Easing            | Color               | Additional shape                 |
| ----------------- | ------------------- | -------------------------------- |
| `Linear`          | Gray `#A7B0BE`      | Continuous straight line         |
| `Hold`            | Amber `#F2B84B`     | Step and dashed line             |
| `Ease`            | Blue `#5DA9FF`      | Smooth curve                     |
| `Ease In`         | Violet `#A78BFA`    | Acceleration curve               |
| `Ease Out`        | Turquoise `#43D3B0` | Deceleration curve               |
| `Ease In Out`     | Magenta `#F078C8`   | S-curve                          |
| `Curva importada` | Coral `#FF8A65`     | Actual handles and dash-dot line |
| `Sin segmento`    | Dark gray `#667085` | No line                          |

Color is never the only indicator: the listbox retains the name and a geometric
sample; `Hold` and imported curves also use distinct patterns. Keyframes retain
their interaction color, and aggregate connectors remain gray because they may
summarize segments with different easings.

### Easing Preview

An SVG thumbnail included in the contextual button and each listbox option. For
presets it represents their known handles; for `Curva importada`, it draws the
handles read from JSON. It is a view representation, not an additional curve
stored in the model.

### Custom / Imported Curve

A Bezier curve using the four Theatre.js-compatible `handles` without being tied
to a preset. Timeline 411 keeps `type` omitted on the left keyframe, as in the
original JSON, whereas explicitly selecting a preset uses `type: "bezier"`. This
preserves custom identity even when its handles exactly match `Ease In Out`,
without adding a custom field to ProjectState.

### Linear Progress

Normalized time progress before easing is applied:

```ts
const linearProgress = (time - leftTime) / (rightTime - leftTime);
```

### Value Progress

The progress obtained after easing is applied. It is passed to the type's
interpolator.

### Interpolator

A function blending two values using a progress value.

```ts
const value = left + (right - left) * progress;
```

### Easing versus Interpolator

```text
Easing:
normalized time ──► transformed progress

Interpolator:
value A + value B + progress ──► resulting value
```

A Bezier curve is an easing. A `lerp()` function is an interpolator.

### Linear Interpolation

Interpolation with constant progress and speed. Its easing is the identity
function.

### Hold / Step

Holds the left value until the next keyframe is reached. It suits booleans,
enums, strings, and instantaneous changes.

### Extrapolation

Behavior outside the interval covered by keyframes. Theatre.js holds the first
keyframe's value before the start and the last keyframe's value after the end.

### Clamping

Restricting a value or progress to a range. It must not be applied automatically
to value progress if overshoot is to be allowed.

## 7. Bezier curves

### Cubic Bezier

A cubic curve defined by two endpoints and two control points:

```text
P0 = start
P1 = outgoing control
P2 = incoming control
P3 = end
```

The usual format is:

```ts
cubicBezier(x1, y1, x2, y2);
```

- The X axis represents time progress.
- The Y axis represents value progress.
- The curve transforms linear progress into interpolated progress.

### Bezier Handle

An editable control point that changes the curve's shape.

### Incoming Handle

A handle controlling entry into a keyframe and affecting the segment to its left.

### Outgoing Handle

A handle controlling exit from a keyframe and affecting the segment to its right.

Theatre.js stores each keyframe's handles as follows:

```ts
handles: [incomingX, incomingY, outgoingX, outgoingY];
```

To form the segment between keyframes A and B, it uses:

```ts
[A.handles[2], A.handles[3], B.handles[0], B.handles[1]];
```

### Broken Handles

Incoming and outgoing handles that can be changed independently. They allow
abrupt changes in slope.

### Linked Handles

Handles that preserve a shared direction, length, or symmetry. They make smooth
curves easier to create.

### Tangent

The local direction of a curve as it enters or leaves a keyframe. Handles provide
a visual way to control the tangent.

### Overshoot

A curve whose progress temporarily exceeds the final value. It requires allowing
Y outside `[0, 1]`.

### Undershoot

A curve whose progress temporarily drops below the initial value.

### Bezier Solver

An algorithm that finds the curve's internal parameter corresponding to an X
value. Evaluating the Y coordinate directly is not sufficient.

```text
time progress
       │
       ▼
solve Bezier X
       │
       ▼
internal parameter t
       │
       ▼
evaluate Bezier Y
       │
       ▼
value progress
```

It can use Newton-Raphson, binary search, or a combination of both.

### Curve Sampling

Evaluation of the curve at multiple points. It is used to visualize the curve or
generate geometry.

### Curve Tessellation

Conversion of the curve into line segments. It is particularly relevant to a
WebGL renderer.

### Curve Editor

An interface for graphically editing a segment's handles.

In Timeline 411, it is a contextual popover with a cubic curve between `(0, 0)`
and `(1, 1)`, two draggable handles, and numeric `x1`, `y1`, `x2`, `y2` fields.
X controls are restricted to `[0, 1]` to keep the time function solvable. Y allows
undershoot and overshoot; the graph displays at least `[-1, 2]` and expands when
an imported curve requires it.

The curve belongs to the selected keyframe's outgoing segment. The editor
therefore changes these together:

- `selected.handles[2]` and `selected.handles[3]`, outgoing control P1.
- `next.handles[0]` and `next.handles[1]`, incoming control P2.

The preview uses a reversible gesture and updates evaluation, bindings, and
connectors without incrementing the revision yet. `Aplicar` (Apply) commits the
gesture as a single undo entry. `Cancelar` (Cancel), `Escape`, `X`, or an outside
click restores the previous document. The last keyframe has no editor because
it has no outgoing segment.

The equivalent renderer-neutral operation is:

```ts
timeline.editor.transaction(
  (tx) => {
    tx.setBezierInterpolation(keyframe, [x1, y1, x2, y2]);
  },
  { label: "Edit Bezier curve" },
);
```

## 8. Evaluation

### Evaluation

Calculation of timeline values at a specific time. It should be a pure operation
whenever possible.

### Track Evaluation

Individual evaluation of a track:

1. Find the keyframes surrounding the time.
2. Calculate linear progress.
3. Apply easing.
4. Interpolate the values.
5. Return the result.

### Sampling

Evaluation of the timeline at specific time positions. It is used during
playback, preview generation, export, and tests.

### Sample Time

The time requested from the evaluator. It must use the document's canonical unit,
usually seconds.

### Evaluated Value

The result produced by a track at a specific time. It is subsequently applied
through the binding adapter.

### Timeline Snapshot

A logical snapshot containing the time and all evaluated values. This name is
preferred to `TimelineFrame` to avoid confusion with a rendered frame or an FPS
subdivision.

### Binary Search

Efficiently finding the active segment within an ordered keyframe list. It avoids
scanning every keyframe on each evaluation.

### Evaluation Cache

Storage of the active segment or previous results. It may improve playback but
should be added after measuring performance.

### Dirty Track

A track whose result must be recalculated because its keyframes, prop type, or a
dependency changed.

### Interpolation by type

#### Number

```ts
left + (right - left) * progress;
```

#### Vector

```ts
[
  lerp(left[0], right[0], progress),
  lerp(left[1], right[1], progress),
  lerp(left[2], right[2], progress),
];
```

#### Color

The interpolator's color space must be specified.

#### Boolean, string, or enum

These usually use discrete interpolation:

```ts
progress < 1 ? left : right;
```

## 9. Time and playback

### Playhead

The indicator of the current time position. It is runtime state and does not
belong to persistent animation data.

### Position

The sequence's current time. Storing it in seconds is recommended.

### Duration

The sequence's total length.

In Timeline 411, it can be changed through the toolbar or
`transaction.setDuration(sheetId, duration)`. This changes the canonical document
and participates in undo/redo. Reducing it shortens the playable range but does
not delete keyframes beyond the new end.

### Playback Range

The interval to be played. It can be shorter than the full duration.

### Focus Range

The interval visible or highlighted for editing. It need not match the playback
range.

### FPS

Frames per second used for formatting, the grid, and snapping. The runtime may
update at another frequency.

### Sub-units per Unit

The name Theatre.js uses for subdivisions of the time unit. In a seconds-based
sequence, it usually corresponds to FPS.

### Frame Number

The discrete index corresponding to a time:

```ts
const frameNumber = Math.round(time * fps);
```

### Frame Duration

The time duration of a frame:

```ts
const frameDuration = 1 / fps;
```

### Playback Rate

A playback speed multiplier: `0.5`, `1`, `2`, etc.

### Playback Direction

The direction of playback. Theatre.js supports `normal`, `reverse`, `alternate`,
and `alternateReverse`.

### Iteration Count

The number of repetitions of the playback range. It can be finite or infinite.

### Loop

Repetition of the range when the playhead reaches its endpoint.

### Ping-pong

Playback alternating direction on each iteration. In Theatre.js, this corresponds
to `alternate` and `alternateReverse`.

### Pause

Stops advancing while retaining the current position.

### Stop

Stops playback and, depending on the chosen API, may reset the position. Its
semantics must be defined explicitly.

### Seek

A direct change to the playhead position.

### Playhead Scrubbing

Manually dragging the playhead. This must not be confused with Theatre.js's
`studio.scrub()` temporary-transaction API.

## 10. Clocks and updates

### Clock

An abstract time source. It decouples the player from `requestAnimationFrame`.

### Ticker

A system notifying time updates. Theatre.js uses a configurable ticker to control
when the sequence advances.

### RAF Driver

A clock adapter based on `requestAnimationFrame`. It suits an interactive HTML or
WebGL application.

### Playback Controller

A component controlling position, direction, range, speed, iterations, and
playback state. It should neither evaluate tracks nor draw the interface.

### Delta Time

The time elapsed since the previous update. It determines how far the playhead
should advance.

### Wall-clock Time

Real time supplied by the clock. It differs from the timeline position.

### Deterministic Clock

A clock advanced manually. It supports repeatable tests and frame-by-frame
animation export.

### Audio Clock

Time supplied by the audio system. It can become the authority for keeping sound
and animation synchronized.

### Clock Drift

The accumulated difference between two time sources. It must be corrected when
audio and animation use different clocks.

## 11. Editing and history

### Command

An explicit description of a document modification.

```ts
{
  type: ("addKeyframe", trackId, keyframe);
}
{
  type: ("updateKeyframe", trackId, keyframeId, patch);
}
{
  type: ("removeKeyframes", trackId, keyframeIds);
}
{
  type: ("setDuration", duration);
}
```

### Reducer

A function receiving a document and a command and producing a new document. It
must not depend on the DOM, React, or WebGL.

### Transaction

A set of operations treated as an atomic action. It produces a single undo step.

### Temporary Transaction

A provisional transaction updated during a gesture, then committed or canceled.

### Gesture / Editing Gesture

Continuous interaction between `pointerdown` and `pointerup`, such as dragging a
keyframe, changing a handle, or scaling a selection.

```text
pointerdown ──► beginGesture()
pointermove ──► apply()/preview()
pointermove ──► apply()/preview()
pointerup   ──► commit()
Escape      ──► cancel()
```

### Scrub Transaction

A name associated with Theatre.js's `studio.scrub()`. It consolidates multiple
temporary changes into one history entry. To avoid ambiguity, we propose calling
it `EditingGesture`.

### Commit

Confirms a temporary transaction and adds its result to history.

### Cancel / Discard

Cancels the transaction and restores the state preceding the gesture.

### Undo

Restores the previous historical document.

### Redo

Reapplies an undone modification. It must be invalidated when a new operation is
performed after an undo.

### History Entry

The unit stored for undo/redo. It can be a full snapshot, a patch, or a reversible
command.

### Optimistic Preview

Provisional state displayed while an operation has not yet been confirmed.

## 12. Selection

### Selection

The set of selected entities: objects, tracks, keyframes, or markers. In Timeline
411's current phase, it contains keyframes and lives in `TimelineKeyframeSelection`,
a renderer-neutral state outside Theatre.js JSON.

### Background Deselection

Clearing the selection by clicking a non-interactive timeline area. Timeline 411
applies it on a plain left click on a lane or the time-area background without
changing the playhead. Deselection clears the highlight and associated controls
and emits `selection:change`.

The ruler, playhead, keyframes, and pan or drag gestures do not count as background.
The update happens without rebuilding the surface, preserving double-click
keyframe creation.

### Primary Selection

The main item within a multi-selection. It can provide a reference for alignment
or relative editing. In Timeline 411, it is the most recently selected keyframe
and receives an additional highlight. The `selection` field in `selection:change`
retains it as an alias compatible with single selection.

### Multi-selection

Selecting several entities through keyboard modifiers, range selection, or a
selection box. Timeline 411 currently implements `Ctrl + click` on Windows/Linux
and `Cmd + click` on macOS to toggle keyframes. A plain click replaces the group.
It also implements replacement marquee selection and `Shift + drag` to add
results. `Shift + click` and range selection remain pending.

The `selection:change` event includes `selections`, the complete list in selection
order, and `selection`, its primary item. When the group contains more than one
keyframe, the contextual time and interpolation block stays hidden.

### Group Translation

A shared time displacement applied to every selected keyframe. The delta is
calculated relative to the dragged keyframe and preserves distances between
members. Timeline 411 restricts it against `[0, duration]` and each track's
unselected keyframes; the group is neither clipped nor distorted.

### Selection Box / Marquee

A rectangle used to select items. It belongs to ephemeral interface state and
disappears when the gesture is committed or canceled.

Timeline 411 starts it after `4 px` of movement over the Dope Sheet background.
Plain dragging replaces the selection; `Shift + drag` preserves the previous
group and adds matches. `Escape` and `pointercancel` restore the previous state.
The gesture neither moves the playhead nor changes the document.

The renderer converts the rectangle into `TimelineMarqueeBounds`: two times and
two logical row coordinates. `collectKeyframesInMarquee()` normalizes any drag
direction and checks each row's center. It only returns `KeyframeAddress` values
from actual tracks, never aggregate object or group symbols. This allows the
same hit testing to be reused from HTML or WebGL.

### Selection Anchor

A reference point used to extend a selection.

### Selection Bounds

The selected set's time and vertical bounds. They allow it to be moved or scaled.

### Aggregate Selection

Selection of a symbol representing several keyframes. It must resolve to actual
keyframe IDs before editing.

### Range Selection

Selection of entities within a time interval and, optionally, a set of tracks.

## 13. Snapping

### Snapping

Automatically adjusting a position to a nearby target.

### Snap Target

A candidate snapping position: frame, keyframe, marker, playhead, or the start or
end of a range.

### Snap Source

The point in the selection being snapped. It may be a keyframe or an edge of a
multi-selection.

### Snap Threshold

The maximum distance that activates snapping. Measuring it in pixels is
recommended for consistent behavior at any zoom level.

### Frame Snapping

Snapping to time subdivisions determined by FPS:

```ts
const snappedTime = Math.round(time * fps) / fps;
```

### Keyframe Snapping

Snapping to other keyframes' positions. Items being moved must be excluded from
possible targets.

### Edge Snapping

Snapping to the beginning or end of a sequence, focus range, or selection.

### Snap Guide

A visual indicator of the active snapping target. It is derived interaction state.

## 14. Coordinates, zoom, and scroll

### Unit Space

The document's coordinate space. In a time-based timeline, one unit usually equals
one second.

### Scaled Space

An intermediate space applying the zoom level but not the visible offset.

### Clipped Space

Visible coordinates after zoom and offset are applied. They are generally
expressed in pixels relative to the panel.

### Screen Space

Absolute screen coordinates. They are used for pointer events, menus, and popovers.

### Viewport

A description of the visible time range and drawing area's dimensions. In
Timeline 411, it is a logical unit independent of the renderer. It maintains
`visibleStart`, `visibleEnd`, duration, FPS, width, zoom, and `fit` or `manual`
mode. It also distinguishes `contentEnd`, the time endpoint of the content, from
playback duration.

### Visible Range

The time interval displayed by the viewport, for example `[2, 8]` seconds. When
zoomed in, it moves within the content. At maximum zoom-out, it may end beyond the
content to provide visual margin, but it never changes stored times or playback
duration.

### Zoom

Changing the amount of time visible per pixel. It can be represented indirectly
by changing the visible range.

Timeline 411 uses focal zoom: the instant under the cursor retains the same visual
coordinate before and after zooming. The minimum range is the greater of two
frames and `0.05 s`.

### Content End

The latest time that must fit without margin. It is calculated as the maximum of
the sequence duration and last keyframe position. With no keyframes, it equals
the duration.

### Maximum Unzoom

The maximum allowed zoom-out. The visible range becomes `[0, contentEnd × 1.5]`,
so the interval from zero to the content end occupies `2/3` of the width, leaving
`1/3` free on the right. The start remains anchored at zero.

This margin belongs only to the viewport: it is not saved in `animation.json`,
does not extend playback, and does not allow keyframes beyond the duration. `F`
or double-clicking the ruler returns to a margin-free `[0, contentEnd]` fit.

### Pan / Horizontal Scroll

Horizontal displacement of the visible range. It does not change keyframe times.

Panning can originate from a horizontal trackpad, `Shift + wheel`, `Space + drag`,
the middle mouse button, the scrollbar, or the API. All sources produce the same
change in the viewport model.

### Vertical Layer Scroll

Scrolling used when the number of layers exceeds the available height. It does
not change the time range and is not part of `animation.json`.

In Timeline 411's HTML view, the time area is the canonical source of `scrollTop`,
and the property tree mirrors that value. This keeps every row aligned with its
lane when the wheel is used over either panel. The toolbar, tree header, and
ruler remain fixed.

Vertical scroll is preserved during rerenders while content geometry permits it
and emits `viewport:change` with reason `scroll`. It must not be confused with
virtualization: scrolling lets users traverse all rows; virtualization will avoid
drawing offscreen rows when data volume requires it.

### Pixels per Second

The horizontal scale derived from the viewport.

### Left Padding

The area reserved before the start of the time region. It must be included in
coordinate transforms.

### Coordinate Transform

Conversion between time and pixels:

```ts
const x =
  leftPadding +
  ((time - visibleStart) / (visibleEnd - visibleStart)) * drawableWidth;
```

Its inverse transform is:

```ts
const time =
  visibleStart +
  ((x - leftPadding) / drawableWidth) * (visibleEnd - visibleStart);
```

These functions must be pure and shared by all renderers.

## 15. Visual components

### Dope Sheet

A view of rows and keyframes distributed over time. It focuses on editing keyframe
timing and organization.

### Graph Editor

A view where X represents time and Y represents value. It allows values, slopes,
and tangents to be changed.

### Curve Editor

An editor specialized for a segment's easing curve. It can be integrated into the
graph editor or shown in a popover. Timeline 411 currently implements the latter,
anchored to the interpolation selector.

### Ruler

A time ruler usually at the top of the timeline. It displays seconds, frames, and
major divisions.

### Grid

A set of time reference lines. Its density must adapt to zoom.

### Grid Tick

An individual ruler or grid mark. The view model can represent it as follows:

```ts
interface GridTick {
  time: number;
  x: number;
  major: boolean;
}
```

### Major Tick

A major time mark: seconds, tens of seconds, or minutes.

### Minor Tick

A secondary subdivision: frames or fractions of a second.

### Row

A visual row representing an object, group, prop, or track. It belongs to the view
model, not necessarily to the document.

### Lane

The horizontal time area associated with a row. It contains keyframes and segments.

### Tree Row

A hierarchical, expandable row:

```text
Object
└─ Compound Prop
   └─ Leaf Prop / Track
```

In Timeline 411, object and compound-prop rows are collapsible; leaf rows are not.
Collapsing a row hides both its tree descendants and their lanes but keeps the
parent row and its aggregate keyframes visible.

### Row Expansion State

Renderer-neutral state containing collapsed row IDs. It belongs to a view, not
the animation document. Timeline 411 represents it with `TimelineRowExpansionState`
and derives visible rows using `filterVisibleTimelineRows()`.

Collapsing a parent does not clear its children's state: if `rotation` was
collapsed, it stays collapsed after its object is collapsed and expanded again.
In the current phase, this is kept in memory; future persistence belongs in the
`Timeline411EditorState` sidecar, never in `animation.json`.

### Disclosure Button

The `▾/▸` button associated with a row that has descendants. It exposes
`aria-expanded` and toggles only the view's visual state. It does not change the
playhead, history, keyframes, or current selection.

### Add Property Button

The `+` button on an object row with a catalog. It opens a native selector grouped
by category and shows only available properties. Choosing one creates its layer;
keyframes are not created until the user uses the property's diamond.

While the selector is open, the button changes to `×` and allows cancellation.
`Escape` or an outside click also closes it. Canceling is purely visual and does
not affect the document, undo/redo, selection, or playhead. Closing with `×` or
`Escape` returns focus to the button; an outside click does not steal focus from
the new destination.

### Remove Property Button

The `−` button at the root of a cataloged active property. Primitive properties
show it on their own row; compounds show it only on the root group, not its
leaves. If keyframes exist, the HTML GUI requests confirmation before deactivating
the entire property.

The operation removes overrides and tracks as a single undo/redo entry, clears
affected keys from the selection, and returns the property to the `Add Property
Button` selector.

### Property Value Cell

The cell to the right of a primitive `Tree Row`. It displays the property's
evaluated value at the playhead position. It is a projection of the model, not a
second data state.

Its mode depends on the source of the value:

- `readonly`: the playhead is inside an interpolated segment; it only displays
  the evaluator's result.
- `keyframe`: the playhead coincides with a keyframe; editing the cell changes
  `keyframe.value` through a transaction.
- `static`: the property has no track; editing the cell changes its static
  override.

The mode must be calculated outside the renderer so a future WebGL view can apply
exactly the same editing rules as the HTML view.

### Numeric Value Scrubber

The `↔` control to the left of a numeric property's editor. A horizontal drag
converts pixel distance into a new value without typing it. It is always active
for static properties; for an animated property, it is active only when the
keyframe under the playhead is the sole selection. It is hidden during
interpolation, with multiple selection, and for non-numeric values.

The gesture updates the document and bindings through previews. Releasing it
commits a single undo operation; `Escape` or `pointercancel` restores the initial
value. It changes neither the playhead nor the selection. The arithmetic is
separate from the DOM so HTML and WebGL can share it.

### Nudge Multiplier

The numeric amount applied per pixel of dragging. It is configured as
`nudgeMultiplier` on a `number` prop. If undefined, Timeline 411 derives sensitivity
from `range` by dividing its span by 200; without a range, it uses 1% of the
initial magnitude with a minimum of `0.01`.

`Shift` multiplies sensitivity by `0.1` for fine adjustments, and `Ctrl/Cmd` by
`10` for coarse adjustments. The final value is clamped to the property's range.
If both modifiers are held, fine adjustment takes precedence.

### Row Height

A row's height. It is needed for layout, virtualization, and hit testing.

### Playhead Line

The vertical line crossing the timeline and representing the current position.
In Timeline 411, it is purely visual and uses `pointer-events: none`; the playhead
can only be manipulated through the ruler or its top handle.

### Keyframe Glyph

The visual symbol of a keyframe, usually a diamond or circle.

### Connector

A visual line between keyframes in the dope sheet. It need not represent the
actual shape of the value curve.

### Focus Curtain

A visual area darkening the region outside the focus range.

### Marker

A point in time with an identity and, optionally, a name. It can be used for
navigation, events, or snapping.

### Adaptive Grid

A grid whose spacing changes with zoom:

```text
Zoomed out:  0s      5s      10s
Medium zoom: 0s  1s  2s  3s
Zoomed in:   0f  1f  2f  3f
```

## 16. Interaction and detection

### Hit Testing

The process of determining which item is under a coordinate.

When several entities overlap, there must be an explicit priority. In Timeline
411, an interactive keyframe is resolved before the playhead line, allowing it to
be selected and dragged even when both share the same time coordinate. The
playhead line does not participate in hit testing; only its top handle and the
ruler accept manual interaction.

### Picking

A common term for hit testing in Canvas or WebGL. It can use an ID buffer,
geometric calculations, or a spatial structure.

### Hit Zone

An item's interactive area. It can be larger than the visible representation to
make small keyframes easier to select.

### Hover State

The item under the pointer, without necessarily being selected. This is ephemeral
state.

### Drag Threshold

The minimum movement needed to distinguish a click from a drag. Timeline 411
currently uses a two-pixel threshold so a stationary click reduces a
multi-selection to the clicked keyframe, while dragging preserves and moves the
whole group. Marquee uses `4 px` to avoid interfering with deselection clicks or
double-click creation.

### Pointer Capture

The mechanism allowing pointer events to continue arriving even when the pointer
leaves the element during a drag.

### Interaction Controller

A component translating keyboard and pointer events into selections, gestures,
and store commands. It must not handle drawing.

### Keyboard Command

An action initiated through the keyboard: delete, copy, paste, undo, redo, move one
frame, etc.

### Context Action

An operation offered through a context menu: add a keyframe, change easing, mute
a track, or delete the selection.

## 17. State and reactivity

### Canonical State

The source of truth from which everything else is derived. In our architecture,
this will be `TimelineDocument`.

### Derived State

Information calculated from canonical state: visible rows, X coordinates, ticks,
aggregate keyframes, and selection geometry.

### Historic State

State participating in undo/redo: tracks, keyframes, values, curves, and duration.

### Ahistoric State

Persistent state that should not create undo entries: zoom, scroll, open panels,
or collapsed rows. Theatre.js uses this distinction internally.

### Ephemeral State

Transient state that must not be persisted: hover, active gesture, current snap,
selection box, or open context menu.

### Runtime State

Playback state: position, playing, direction, rate, and active range.

### Store

A container managing state, applying commands, and notifying changes. It must not
know about the DOM or WebGL.

### Subscription

Registration to receive store or player changes. It must provide a way to
unsubscribe.

### Atom

A reactive container for a mutable value. Theatre.js uses Dataverse atoms.

### Pointer

A reactive reference to a specific part of state in Dataverse.

### Prism

A memoized reactive derived value in Dataverse. In a smaller implementation,
selectors and subscriptions can replace it.

### Selector

A function extracting or deriving part of the state. It is a generic alternative
to Pointer and Prism concepts.

### Memoization

Reusing results while inputs remain unchanged. It is useful for layout, row-tree
creation, and evaluation.

## 18. Decoupled representation

### Host Application

The website or application integrating the timeline and controlling its outer
layout, scene, data, and lifecycle. The host application supplies the mount
container; the timeline controls only its own root element inside it.

### Mount Target

A dedicated `HTMLElement` in which a view is mounted. It can be provided directly
or through a CSS selector resolved only once.

### TimelineView

A visual timeline instance associated with a specific container and renderer. A
single `Timeline` can feed multiple HTML or WebGL `TimelineView` instances.

### Container Sizing

A policy whereby the host application determines the container's width and height,
and the view occupies 100% of the available space. This is the agreed policy for
the first version.

### Content Sizing

An alternative policy whereby the timeline grows with its content. It will not be
used initially because it can mix page scrolling with editor scrolling and
produce excessive heights.

### ResizeObserver

The browser API used to observe a container's actual size. It detects changes
caused by CSS Grid, Flexbox, splitters, fullscreen, or side panels, not just window
resizing.

### Minimum Interactive Size

The minimum size retaining the surface's usability. The agreed defaults are
`640 × 240 px` and `640 × 420 px` with the graph editor open. Below these sizes,
scrolling appears instead of further compressing controls.

### Editor Session

Editing state belonging to a view: selection, hover, snapping, viewport, and
visual gesture. The document, playback, and history remain shared by every view
of the same timeline.

### Shadow DOM

A browser mechanism isolating a component's DOM tree and internal styles. It helps
avoid CSS collisions but complicates theming, portals, events, and some
integrations. The first version will not use it and will protect its styles with
the `.k411-timeline-*` prefix and CSS custom properties.

### Render Model / View Model

Derived data prepared for drawing: rows, positions, geometry, colors, selection,
grid, and playhead.

```ts
interface TimelineRenderModel {
  rows: readonly RowView[];
  keyframes: readonly KeyframeView[];
  gridTicks: readonly GridTick[];
  playheadX: number;
  selectionRect?: Rect;
}
```

### Renderer

A component converting the render model into a visual representation. It should
not modify the document directly.

### HTML Renderer

A DOM-based renderer. It makes text, accessibility, layout, and interaction easier.
It is a good option for validating timeline behavior first.

### SVG Renderer

A vector renderer suited to curves, connectors, and icons. It can be combined
with HTML.

### Canvas Renderer

An immediate-mode Canvas 2D renderer. It reduces DOM node count but requires its
own hit testing.

### WebGL Renderer

A renderer based on buffers, shaders, and draw calls. It suits displaying large
numbers of keyframes and tracks.

### Renderer Adapter

A concrete implementation of the representation interface. It must consume the
same render model regardless of technology.

### Render Primitive

A basic drawable element: line, rectangle, text, diamond, circle, or curve.

### Virtualization

Rendering only visible rows and items. This is important when the document
contains many tracks.

### Instanced Rendering

Drawing many similar instances with a single WebGL call. It suits keyframes and
grid marks.

### Text Atlas

A texture containing glyphs for drawing text in WebGL. It can be used for the
time ruler and row labels.

### Each renderer's responsibilities

```text
HTML Renderer                  WebGL Renderer

DOM and styles                 Buffers and shaders
Accessibility                  Instanced rendering
Pointer Events                 Picking
Native text                    Text atlas
         │                            │
         └──── same RenderModel ──────┘
```

Common interaction must follow this flow:

```text
pointerX
   │
   ▼
xToTime()
   │
   ▼
snap()
   │
   ▼
TimelineCommand
```

## 19. Proposed ports and adapters

### TimelineDocument

Persistent, serializable animation data.

### TimelineStore

Applies commands, validates invariants, manages transactions, and maintains
undo/redo.

### TimelineEvaluator

Converts tracks and time into evaluated values.

### InterpolatorRegistry

A registry of interpolators selected by prop type. It allows vectors, colors,
or custom types to be added without changing the central evaluator.

### TimelinePlayer

Controls the playhead and playback without knowing the representation.

### AnimationClock

A port supplying time to the player. It can be implemented with RAF, audio, or a
deterministic clock.

### TimelineViewport

Maintains the visible range and converts between time and visual coordinates.

### TimelineProjection

Converts the document, editor state, and viewport into a render model.

### TimelineRenderModel

A derived representation independent of HTML or WebGL.

### InteractionController

Translates user input into gestures and commands.

### BindingAdapter

Applies evaluated values to Three.js, the DOM, audio, or another external system.

### TimelineRenderer

An interface implemented by HTML, SVG, Canvas, or WebGL renderers.

### TimelineSerializer

Saves and loads the Theatre.js 0.7.2-compatible `ProjectState` directly. It neither
translates to another schema nor adds visual state.

### TheatreProjectState

The explicit name of the canonical JSON model. `TimelineDocument` is a public
alias of this type for the Timeline 411 API.

### Timeline411EditorSerializer

Saves and loads the editor sidecar. Its data never belongs to the
`TheatreProjectState` delivered to Theatre.js.

## 20. Ambiguous terms

### Frame

This can mean:

1. A time subdivision defined by FPS.
2. An image rendered by Three.js.
3. A logical snapshot of evaluated values.

Recommended names:

```text
FrameNumber
RenderFrame
TimelineSnapshot
```

### Scrub

This can mean:

1. Dragging the playhead.
2. Continuously modifying a value.
3. Theatre.js's `studio.scrub()` temporary transaction.

Recommended names:

```text
PlayheadScrubbing
ValueScrubbing
EditingGesture
```

### Track and Row

- `Track`: an evaluatable document entity.
- `Row`: a visual representation in the editor.

### Curve

This can mean:

- A segment's easing.
- The value curve in the graph editor.
- The geometry used to draw it.

Recommended names:

```text
SegmentEasing
ValueCurve
CurveGeometry
```

### Position

This can mean:

- Playhead time.
- A mesh's spatial position.
- An element's visual coordinate.

Recommended names:

```text
playheadTime
objectPosition
screenPosition
```

### Value

This can refer to a default value, static override, keyframe value, or evaluated
result. Specific names should be used:

```text
defaultValue
staticValue
keyframeValue
evaluatedValue
```

## 21. Recommended canonical vocabulary

These names are recommended as the system's main contract:

```text
TimelineDocument
Composition
TimelineObject
PropertyPath
Track
Keyframe
SegmentInterpolation
TimelineEvaluator
TimelineSnapshot
TimelineStore
TimelineCommand
EditingGesture
PlaybackState
TimelinePlayer
AnimationClock
TimelineViewport
TimelineProjection
TimelineRenderModel
InteractionController
BindingAdapter
TimelineRenderer
TimelineSerializer
TheatreProjectState
Timeline411EditorState
TimelineView
TimelineEditorSession
```

These common animation-tool terms should also be retained:

```text
Dope Sheet
Graph Editor
Playhead
Ruler
Keyframe
Bezier Handle
Snapping
Track
Channel
Marker
Focus Range
```

The final vocabulary classification is:

| Data                 | Logic                | Interaction           | Representation      |
| -------------------- | -------------------- | --------------------- | ------------------- |
| TimelineDocument     | TimelineEvaluator    | TimelineCommand       | TimelineRenderModel |
| TimelineObject       | TimelinePlayer       | EditingGesture        | HTML Renderer       |
| PropertyPath         | AnimationClock       | Selection             | SVG Renderer        |
| Track                | InterpolatorRegistry | Snapping              | Canvas Renderer     |
| Keyframe             | TimelineViewport     | Hit Testing           | WebGL Renderer      |
| SegmentInterpolation | TimelineProjection   | InteractionController | Render Primitive    |

This terminology should subsequently be used to name modules, interfaces, events,
commands, tests, and documentation. Maintaining the glossary's boundaries prevents
animation data from becoming coupled to a GUI or a particular rendering technology.
