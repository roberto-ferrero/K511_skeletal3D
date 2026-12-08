# Timeline 411 API and events

This document proposes the public contract for creating, querying, editing and
playing Timeline 411. Its ergonomics follow Theatre.js 0.7.2, it uses the same
animation JSON model and keeps logic, interaction and rendering decoupled.

> Status: partially implemented contract. Sections marked as targets describe
> planned evolution; the following block lists the API implemented and tested
> as of 2026-08-21. This is the upstream API reference; current TMOG integration
> status is tracked in `docs/plans/411-timeline-junior-merge.md`. Quoted Spanish
> labels identify the original UI and are retained intentionally.

### HTML MVP implementation status (2026-08-21)

The object and track API is available. The canonical entry point is
`createTimeline()`; the constructor is retained for compatibility:

```ts
const timeline = createTimeline({
  id: "three-scene",
  state: theatreProjectState,
});

const composition = timeline.composition("Animated scene");
const sameComposition = timeline.sheet("Animated scene");

const torus = composition.object("Torus Knot", {
  rotation: {
    x: types.number(0, { range: [-2, 2] }),
    y: 0,
    z: 0,
  },
  wireframe: false,
});

torus.value;
torus.props.rotation.x.get();
torus.onValuesChange(listener);
torus.bind(adapter);

const track = timeline.editor.getTrackFor(torus.props.rotation.x);
track?.snapshot;
track?.getKeyframes();
track?.evaluate(1.5);

timeline.editor.transaction(
  (transaction) => {
    transaction.set(torus.props.wireframe, true);
    transaction.sequence(torus.props.rotation.x);
    transaction.set(torus.props.rotation.x, 1);
  },
  { label: "Animate torus" },
);

timeline.editor.history.undo();
timeline.editor.history.redo();

composition.sequence.play({ loop: true });
composition.sequence.pause();
composition.sequence.seek(1.5);

timeline.document;
timeline.firstSheetId;
timeline.getDuration(sheetId);
timeline.getFps(sheetId);
timeline.evaluate(sheetId, time);
timeline.bindObject(sheetId, objectKey, defaults, apply);
timeline.serialize();
timeline.stringify(2);
timeline.on(eventName, listener);
timeline.dispose();

const view = new Timeline411HtmlView(timeline, sheetId);
view.mount("#timeline-411-html");
view.unmount();
view.on(eventName, listener);
view.dispose();
```

The public transaction exposes `set()`, `unset()`, `sequence()`, `unsequence()`,
`forgetObject()`, `addKeyframe()`, `addKeyframeAt()`, `updateKeyframe()`,
`removeKeyframe()`, `removeKeyframeAt()`, `setInterpolation()`, `setDuration()` and
`setFps()`. All operations in the callback form one atomic change and one undo step.

`TimelineStore` remains exported as a low-level API for the existing GUI.
It includes transactions, `preview/commit/cancel` gestures, undo, redo and
document replacement, but consumers should prefer `timeline.editor`.

Implemented prop types are shorthand, `number`, `boolean`, `string`,
`stringLiteral`, `compound`, `rgba`, `image` and `file`. Simple types support
custom interpolators where appropriate.

The HTML view shows each primitive property's evaluated value at the playhead
on the right of its row. The control follows these rules:

- During interpolation it is informational and read-only.
- When the playhead coincides with a keyframe, its value can be edited through
  an undoable transaction.
- An unsequenced property allows editing its static override.
- Selecting, creating or dragging a keyframe synchronizes the playhead with it.
- `Enter` or blur confirms; `Escape` cancels.
- Numbers display at most three decimal places. The model retains the precision
  entered by the user.
- A `↔` control allows dragging static numeric values. On a track it appears only
  if the keyframe under the playhead is the sole selection; it is absent during
  interpolation, multiple selection and for nonnumeric values.
- Each pixel applies `nudgeMultiplier`, `range span / 200` or a fallback of 1% of
  the initial magnitude with a `0.01` minimum, in that order. `Shift` multiplies
  by `0.1`, `Ctrl/Cmd` by `10`, and the result respects `range`.
- Dragging emits document previews and updates bindings. Release commits one
  history operation; `Escape` or `pointercancel` restores the initial snapshot.
  The playhead and selection remain unchanged.

Scrubber arithmetic is public and independent of HTML:

```ts
interface NumberScrubOptions {
  initialValue: number
  deltaPixels: number
  nudgeMultiplier?: number
  range?: readonly [number, number]
  fine?: boolean
  coarse?: boolean
}

getNumberScrubStep(initialValue, options?): number
calculateScrubbedNumber(options: NumberScrubOptions): number
```

These functions can be reused by a WebGL controller. They neither store view
state nor change the `animation.json` format.

The time viewport is also implemented as view-independent state. It starts
by fitting the whole sequence and provides focal zoom, pan, visible range, fit
and synchronization with the HTML scrollbar. Two views of the same timeline do
not share a viewport. Manual zoom-out can show a one-third right margin: the
content ends at `2/3` of the width. `F` and double-click restore fit without that
margin.

Total duration is edited in the toolbar. The field accepts a finite number
greater than zero, confirms with `Enter` or blur and cancels with `Escape`.
The change uses `timeline.editor.transaction()` and therefore participates in
undo/redo. It displays three decimal places without reducing stored precision.
Keyframes beyond a shortened duration are not deleted.

The toolbar has three areas. The basic block contains name, Play/Pause,
playhead position and duration. The right group contains `Deshacer`, `Rehacer`
and `JSON`. Between them, the framed `KF seleccionado` block appears only when
exactly one keyframe is selected.

The contextual block changes time with `Enter` or blur; `Escape` cancels.
The value snaps to the nearest frame, must remain within `[0, duration]` and
cannot coincide with another keyframe on the same track. A valid edit uses
`updateKeyframe()` in an undoable transaction and moves the playhead to the new
time. Moving the playhead independently does not clear selection. With no
selection, the contextual block is completely hidden.

The contextual picker always shows effective outgoing easing: `Linear`,
`Hold`, `Ease`, `Ease In`, `Ease Out`, `Ease In Out` or `Curva importada`. New
segments default to `Linear`. A custom curve can be edited with `[Edit]`;
choosing `Curva importada` from any preset opens the editor with an initial copy
of `Ease In Out`. For the last keyframe it shows `Sin segmento` and is disabled.

The control is a custom accessible listbox, not a native `<select>`. The button
and each option combine a tinted name with an SVG curve: gray `Linear`, amber
`Hold`, blue `Ease`, violet `Ease In`, turquoise `Ease Out`, magenta `Ease In Out`
and coral `Curva importada`. The latter represents its actual handles. The
control supports click, `Enter`, space, arrows, `Home`, `End`, `Escape`, `Tab` and
outside-click dismissal. Track connectors use the same visual identity; `Hold`
is dashed and imported curves use dash-dot. Keyframes and aggregates retain
their existing colors.

Classification and palette are exposed outside the renderer:

```ts
type EasingDisplayId = EasingPreset | 'imported' | 'none'

interface EasingVisualDescriptor {
  readonly id: EasingDisplayId
  readonly label: string
  readonly color: string
  readonly cssVariable: string
  readonly kind: 'bezier' | 'hold' | 'none'
  readonly handles?: readonly [number, number, number, number]
  readonly dashArray?: string
}

getEasingVisualDescriptor(id, importedHandles?): EasingVisualDescriptor
getSegmentEasingVisual(left, right): EasingVisualDescriptor
getKeyframeEasingVisual(document, address): EasingVisualDescriptor
```

WebGL can consume color, pattern and handles without depending on SVG or CSS.
The HTML view supports color theming through `--k411-easing-*` variables.
None of this representation is serialized in the Theatre.js ProjectState.

The curve editor is a popover anchored to the right of the picker, falling back
to the left or below. It exposes two graphical handles and `x1`, `y1`, `x2`, `y2`
fields. X is clamped to `[0, 1]`; Y may be negative or greater than `1`. The graph
starts at vertical range `[-1, 2]` and expands for imported curves exceeding it.
Changes preview through a store gesture: `Aplicar` creates at most one undo
entry, while `Cancelar`, `Escape`, `X` or an outside click restores the previous
document.

A custom curve is exported using only native Theatre.js `handles`. Timeline
411 keeps `type` omitted on the left keyframe, matching the original JSON;
explicitly selected presets use `type: "bezier"`. A custom curve can thus be
identical to a preset without adding private metadata to the JSON.

Each primitive-property row includes a `◇/◆` diamond to add or remove a keyframe
at the playhead. Double-clicking the lane applies the same operation at the
pointed time. The first addition to a static property creates the track; an
empty track can also be populated. Removing the last keyframe unsequences the
track and retains its evaluated value as a static override. These rules are
implemented in the editor and can be reused from HTML or WebGL.

A single left-click on the time background or an empty lane deselects the active
keyframe without moving the playhead. The contextual `KF` block hides and the
view emits `selection:change`. Keyframes, ruler, playhead and pan/drag gestures
are excluded; double-click creation continues to work.

The view supports multiple selection with `Ctrl/Cmd + click`. A plain click
replaces the group and the last added keyframe becomes primary. Dragging any
selected member moves the whole group while retaining its offsets; the delta is
bounded by the sequence range and the first unselected keyframe of each track.
`Delete` or `Backspace` removes the group. Each move or deletion records one
undo/redo operation. If the batch removes every keyframe from a track, the editor
unsequences it and preserves its static value. With more than one keyframe
selected, the contextual block is hidden.

Dragging at least `4 px` over the Dope Sheet background creates a marquee.
A plain drag replaces selection and `Shift + drag` adds the found keyframes.
Hit testing receives time and logical row coordinates, works in any direction
and returns only actual track keyframes, never aggregate diamonds. `Escape` or
`pointercancel` cancels the gesture; it does not move the playhead or change the
document, and emits at most one `selection:change` on confirmation.

Tree objects and compound groups can be collapsed. Filtering also removes their
descendant lanes, but leaves the parent row visible with its aggregate keyframes.
Nested state survives closing and reopening an object, is independent per view
and does not modify `animation.json`. The rule is hierarchical and works for any
compound prop, not only XYZ properties.

Object and group rows also show gray aggregate connectors. The renderer-neutral
`collectRowConnectorIntervals(document, sheetId, row)` calculates the union of
segments from every descendant track: it merges overlaps, preserves gaps and
avoids connecting aggregate keyframes outside a shared animated interval. HTML
only draws the intervals and gives them no interaction; a future WebGL view can
consume the same result.

An object row with a catalog has a `+` button. Opening it shows only available
properties, grouped by category. Choosing one creates a static override using
the current host-object value; a compound prop creates all its leaves in one
transaction. The catalog is runtime data and is not exported, but activated
values use the regular Theatre.js model.

While the picker is open, the button shows `×`. Users can cancel with `×`,
`Escape` or an outside click. None of these actions changes the document,
history, selection or playhead. Closing by button or keyboard returns focus to
the control; an outside click retains focus on the element the user chose.

Each active catalog property has a `−` button. For a compound, it appears only
on its root group and removes all leaves; it does not appear on `x`, `y` or `z`.
Static properties are removed immediately. If descendant keyframes exist, HTML
asks for confirmation before calling `catalog.deactivate()`. Confirmation clears
removed keyframes from selection, groups the operation into one undo/redo entry
and makes the property reappear in the `+` picker.

The global `Eventos` layer always precedes every object. Its `+` button creates
a named family; each family can be renamed by double-click or removed with `−`.
The diamond and lane double-click create or remove a cue at the playhead. Cues
are selected and moved like regular keyframes, but have no easing or connectors
because their semantics are instantaneous. Selecting one offers an optional
label and JSON payload in the toolbar. The parent row summarizes positions from
all families and can collapse them.

When layers exceed the available height, the time area provides the only
vertical scrollbar and synchronizes its `scrollTop` with the tree. The wheel can
be used over either panel. Toolbar, tree header and ruler remain visible;
horizontal scrolling remains exclusive to the time axis. Rerenders retain the
vertical position and movement emits `viewport:change` with reason `scroll`,
without creating history or changing the JSON.

If a keyframe coincides with the vertical playhead line, the keyframe takes
pointer priority. The HTML view stacks it above the line, shows a hand cursor
and reserves `ew-resize` for the ruler and top playhead handle. The line crossing
properties is only visual and uses `pointer-events: none`; it cannot move the
playhead from the rows. Dragging a keyframe updates its time with snapping and
moves the playhead simultaneously.

Implemented core events:

- `document:change` and `document:preview`.
- `history:change`.
- `sequence:position`, `sequence:play` and `sequence:pause`.
- `object:configuration`.
- `event:trigger`, when crossing a cue during playback.

Implemented per-view events:

- `selection:change`.
- `view:resize`.
- `viewport:change`.
- `panel:resize`.

Advanced playback, sheet instances with independent playheads, enriched event
envelopes and the WebGL renderer remain future work. Details are maintained in
[`timeline411_TODO.md`](./timeline411_TODO.md).

The terminology used here is defined in the
[timeline glossary](./timeline_doc.md).

## Contents

1. [Objectives](#1-objectives)
2. [Mapping to Theatre.js](#2-mapping-to-theatrejs)
3. [API layers](#3-api-layers)
4. [Creating the timeline](#4-creating-the-timeline)
5. [Timeline](#5-timeline)
6. [Composition](#6-composition)
7. [TimelineObject and props](#7-timelineobject-and-props)
8. [Sequence and playback](#8-sequence-and-playback)
9. [Tracks and keyframes](#9-tracks-and-keyframes)
10. [Editing and transactions](#10-editing-and-transactions)
11. [Temporary gestures](#11-temporary-gestures)
12. [Selection and history](#12-selection-and-history)
13. [Serialization](#13-serialization)
14. [General event model](#14-general-event-model)
15. [Event catalog](#15-event-catalog)
16. [Event order and frequency](#16-event-order-and-frequency)
17. [Three.js example](#17-threejs-example)
18. [Renderer integration](#18-renderer-integration)
19. [Errors and validation](#19-errors-and-validation)
20. [Versioning and compatibility](#20-versioning-and-compatibility)
21. [Recommended scope](#21-recommended-scope)
22. [Mounting, responsiveness and multiple views](#22-mounting-responsiveness-and-multiple-views)

## 1. Objectives

The API must support:

- Creating or loading a timeline document.
- Declaring animatable objects and props.
- Binding evaluated values to Three.js, DOM or other systems.
- Querying and modifying tracks and keyframes.
- Controlling play, pause, seek, direction, range, rate and loop.
- Grouping changes into undo/redo-compatible transactions.
- Previewing continuous gestures without filling history.
- Observing changes through typed events.
- Using the same core with an HTML or WebGL GUI.
- Replacing the clock for tests, audio or offline export.
- Loading states exported by Theatre.js 0.7.2 directly.
- Exporting JSON that Theatre.js 0.7.2 can load without any adapter.

The API must not require:

- React or another UI framework.
- DOM, SVG, Canvas or WebGL.
- Three.js as its internal model.
- `requestAnimationFrame` as the only time source.

### Direct compatibility requirement

Timeline 411's canonical animation state is the `ProjectState` used by
Theatre.js 0.7.2. This equivalence is a requirement, not an optional import or
export operation:

```ts
const state = timeline411.serialize();

// Must work directly, without conversion.
const project = getProject("Timeline 411 export", { state });
```

Animation JSON cannot contain Timeline 411-specific keys. Zoom, scroll,
selection, panels and view configuration are stored in a separate editor document.

## 2. Mapping to Theatre.js

| Theatre.js 0.7.2                | Proposed API                     | Purpose                                      |
| ------------------------------- | -------------------------------- | -------------------------------------------- |
| `getProject(id, config)`        | `createTimeline(config)`         | Create or load the root container.           |
| `project.ready`                 | `timeline.ready`                 | Wait until the document is ready.            |
| `project.sheet(id)`             | `timeline.composition(id)`       | Get or create a composition.                 |
| `sheet.object(id, schema)`      | `composition.object(id, schema)` | Declare an animatable object.                |
| `object.props`                  | `object.props`                   | Typed prop references.                       |
| `object.value`                  | `object.value`                   | Read the current evaluated value.            |
| `object.onValuesChange()`       | `object.onValuesChange()`        | Observe object values.                       |
| `sheet.sequence`                | `composition.sequence`           | Control playback and position.               |
| `sequence.play()`               | `sequence.play()`                | Start playback.                              |
| `sequence.pause()`              | `sequence.pause()`               | Pause playback.                              |
| `sequence.position`             | `sequence.position` / `seek()`   | Read or change the playhead.                 |
| `sequence.pointer`              | `sequence.subscribe()` / `on()`  | Observe state without depending on pointers. |
| `studio.transaction()`          | `timeline.editor.transaction()`  | Apply an atomic, undoable change.            |
| `studio.scrub()`                | `timeline.editor.beginGesture()` | Preview a gesture and commit its undo entry. |
| `studio.selection`              | `view.editorSession.selection`   | Query a view's selection.                    |
| `studio.onSelectionChange()`    | View event `selection:change`    | Observe selection.                           |
| `createContentOfSaveFile()`     | `timeline.serialize()`           | Obtain a saveable document.                  |
| `__experimental_getKeyframes()` | `track.keyframes`                | Stable public keyframe access.               |

Theatre.js uses pointers and Dataverse to observe derived values. The proposed
API exposes conventional subscriptions and events so the core does not depend
on a particular reactive library.

## 3. API layers

The public surface is divided into runtime, editing and rendering:

```text
Timeline
├─ ready
├─ composition()
├─ evaluate()
├─ serialize()
├─ on()
│
├─ Composition
│  ├─ object()
│  ├─ sequence
│  └─ tracks
│
└─ Editor API
   ├─ transaction()
   ├─ beginGesture()
   └─ history

Renderer (separate package)
├─ HTML Renderer
└─ WebGL Renderer
```

A possible future package layout would be:

```text
@timeline/core       Model, evaluation, playback, bindings and runtime events
@timeline/editor     Commands, transactions, selection, history and interaction
@timeline/html       HTML/SVG renderer
@timeline/webgl      WebGL renderer
```

## 4. Creating the timeline

### `createTimeline(config)`

Creates the main container.

```ts
interface CreateTimelineConfig {
  id: string;
  document?: unknown;
  state?: unknown;
  clock?: AnimationClock;
  idFactory?: (prefix: string) => string;
}

function createTimeline(config: CreateTimelineConfig): Timeline411;
```

Example:

```ts
const timeline = createTimeline({
  id: "three-scene",
  document: savedDocument,
  clock: browserAnimationClock,
});

await timeline.ready;
```

Rules:

- `id` identifies the logical timeline instance.
- `document` and `state` are mutually exclusive aliases. Omitting both creates
  a valid empty document.
- `clock` can be RAF, audio or a deterministic clock.
- `idFactory` allows reproducible IDs in tests.
- Creation must not mount a GUI.
- `new Timeline411(theatreProjectState)` remains available as a compatibility wrapper.

## 5. Timeline

> Interface sketches in this reference preserve the upstream design contract.
> Current exported types live in `../core/timeline.ts`, `../core/objectApi.ts`,
> `../core/editor.ts` and `../core/player.ts`; proposed listener options, error
> classes and extended events must not be assumed to exist in those exports.

```ts
interface Timeline411 {
  readonly id: string;
  readonly ready: Promise<void>;
  readonly editor: TimelineEditor;

  get document(): TimelineDocument;
  get revision(): number;

  composition(id: string): Composition;
  sheet(id: string): Composition;
  getComposition(id: string): Composition | undefined;
  getCompositions(): readonly Composition[];

  getDuration(sheetId: string): number;
  getFps(sheetId: string): number;
  getEventFamilies(sheetId: string): readonly TimelineEventFamily[];
  getPlayer(sheetId: string): TimelinePlayer;
  evaluate(sheetId: string, time: number): EvaluatedSheet;
  serialize(): TheatreProjectState;
  replaceDocument(document: TimelineDocument): void;

  on<K extends keyof TimelineEventMap>(
    type: K,
    listener: (event: TimelineEventMap[K]) => void,
    options?: TimelineEventListenerOptions,
  ): Unsubscribe;

  dispose(): void;
}
```

### `document`

Immutable snapshot of the canonical document. Consumers must not modify it directly.

### `revision`

An integer incremented once per committed document change. Gesture previews
do not increase the public revision.

### `evaluate(sheetId, time)`

Evaluates the document without changing the playhead:

```ts
const snapshot = timeline.evaluate("Animated scene", 1.5);
const rotationX = snapshot.objects["Torus Knot"].rotation.x;
```

This allows thumbnail generation, frame export or value inspection without
interrupting playback.

### `replaceDocument(document)`

Replaces the entire document after validation, pauses active players, clears
history and emits a `replace` change. Handles query the current document by
address; if their entity has disappeared, accessing its snapshot fails explicitly.

### `dispose()`

> `TimelineDisposedError` is the proposed named error. The current facade guards
> active operations with a regular `Error`; this section does not claim that
> the named class is implemented.

Releases listeners, cancels the clock and deactivates all handles. After
`dispose`, operations must fail with `TimelineDisposedError`.

## 6. Composition

```ts
interface Composition {
  readonly id: string;
  readonly timeline: Timeline;
  readonly sequence: Sequence;

  object<Props extends PropSchema>(
    id: string,
    schema: Props,
  ): TimelineObject<Props>;

  getObject(id: string): TimelineObject | undefined;
  getObjects(): readonly TimelineObject[];
  getTrack(id: string): TrackHandle | undefined;
  getTracks(): readonly TrackHandle[];
}
```

`composition(id)` and `composition.object(id, schema)` must be idempotent: two
calls with the same ID return the same handle while the schema remains compatible.

Example:

```ts
const scene = timeline.composition("Animated scene");

const torus = scene.object("Torus Knot", {
  rotation: compound({
    x: numberProp(0, { range: [-2, 2] }),
    y: numberProp(0, { range: [-2, 2] }),
    z: numberProp(0, { range: [-2, 2] }),
  }),
  wireframe: booleanProp(false),
});
```

## 7. TimelineObject and props

```ts
interface TimelineObject<Props extends PropSchema = PropSchema> {
  readonly id: string;
  readonly composition: Composition;
  readonly props: PropertyRefs<Props>;
  readonly value: ValuesOf<Props>;

  set initialValue(value: Partial<ValuesOf<Props>>);

  onValuesChange(
    listener: (values: ValuesOf<Props>) => void,
    options?: ValueSubscriptionOptions,
  ): Unsubscribe;

  bind(
    adapter:
      | ObjectBindingAdapter<ValuesOf<Props>>
      | ((values: ValuesOf<Props>) => void),
  ): Unsubscribe;

  detach(): void;
}
```

### `props`

Tree of typed references. References identify props; they do not directly
contain the mutable value.

```ts
interface PropertyRef<T> {
  readonly object: TimelineObject;
  readonly path: readonly string[];
  readonly config: PropType<T>;
  readonly address: PropertyAddress;

  get(): T;
  onChange(listener: (value: T) => void): Unsubscribe;
  getLeafRefs(): readonly PropertyRef[];
}
```

Example:

```ts
torus.props.rotation.x.get();

torus.props.rotation.x.onChange((x) => {
  mesh.rotation.x = x * Math.PI;
});
```

### `value`

Complete snapshot of the object's evaluated values at the current position.

### `initialValue`

Instance-specific initial override, applied before static overrides and sequenced tracks.

### `onValuesChange(listener)`

Conceptual equivalent of Theatre.js `object.onValuesChange()`.

Implemented rules:

- Invoked once on subscription, unless `emitCurrent: false`.
- Invoked again only when at least one prop changes semantically.
- During playback, it can run once per clock tick.
- Returns an idempotent unsubscribe function.
- The listener runs synchronously; consumers must catch their own errors in this version.

```ts
interface ValueSubscriptionOptions {
  emitCurrent?: boolean;
}
```

### `bind(adapter)`

Connects the logical object to an external consumer:

```ts
const unbind = torus.bind({
  apply(values) {
    mesh.rotation.set(
      values.rotation.x * Math.PI,
      values.rotation.y * Math.PI,
      values.rotation.z * Math.PI,
    );
    material.wireframe = values.wireframe;
  },
});
```

The binding is not part of the serializable document.

### Available property catalog

The prop schema declares everything the object can evaluate. The catalog defines
which properties the GUI can offer for addition as layers:

```ts
interface TimelinePropertyCatalogDefinition {
  readonly id?: string;
  readonly path: readonly string[];
  readonly label?: string;
  readonly category?: string;
  readonly read?: () => unknown;
}

interface TimelineObjectPropertyCatalogConfig {
  readonly objectType: string;
  readonly properties: readonly TimelinePropertyCatalogDefinition[];
}

interface TimelinePropertyCatalogEntry {
  readonly id: string;
  readonly path: readonly string[];
  readonly label: string;
  readonly category: string;
  readonly property: PropertyRef<unknown>;
}

class TimelineObjectPropertyCatalog {
  readonly object: TimelineObject;
  readonly objectType: string;
  readonly entries: readonly TimelinePropertyCatalogEntry[];

  getAvailableEntries(
    document?: TimelineDocument,
  ): readonly TimelinePropertyCatalogEntry[];
  activate(entryId: string): boolean;
  deactivate(entryId: string): boolean;
}
```

Registration for a Three.js `Mesh`:

```ts
registerTimelineObjectPropertyCatalog(torus, {
  objectType: "three.mesh",
  properties: [
    {
      path: ["position"],
      label: "Position",
      category: "Transform",
      read: () => ({
        x: mesh.position.x,
        y: mesh.position.y,
        z: mesh.position.z,
      }),
    },
    { path: ["scale"], label: "Scale", category: "Transform" },
    { path: ["visible"], label: "Visible", category: "Object" },
    {
      path: ["material", "opacity"],
      label: "Opacity (alpha)",
      category: "Material",
      read: () => material.opacity,
    },
  ],
});
```

`activate()` returns `false` if the property already has a static override or
any track. Otherwise it sanitizes the value read and executes one
`Añadir propiedad …` transaction. For a compound, its leaf props are written together.

`deactivate()` returns `false` if the property is already inactive. Otherwise it
unsequences all leaf props and removes their static overrides in one
`Quitar propiedad …` transaction. This removes tracks and keyframes without
leaving partial data, participates in undo/redo and makes the entry available
again. Destructive-action confirmation belongs to the GUI, not this
renderer-neutral API.

Registration validates duplicate IDs, duplicate paths and that every path exists
in the schema. Different catalogs can therefore be registered for `three.mesh`,
`three.perspective-camera`, lights, DOM or other types without making the core
depend on those libraries.

The catalog and `read()` never enter `animation.json`. The resulting static
override is serialized. Theatre.js loads it directly provided the application
declares the same path through `sheet.object()`.

## 8. Sequence and playback

Implemented contract:

```ts
interface TimelineSequence {
  readonly composition: Composition;
  readonly length: number;
  readonly fps: number;
  readonly playing: boolean;

  get position(): number;
  set position(value: number);

  play(options?: { loop?: boolean }): void;
  pause(): void;
  seek(position: number): void;

  subscribe(
    listener: (state: PlaybackState) => void,
    emitCurrent?: boolean,
  ): Unsubscribe;
}
```

### `position`

Playhead time in seconds. Assigning `position` is equivalent to `seek(value)`.
Position is constrained to `[0, duration]`.

### `play(options)`

Starts or restarts playback. `loop` defaults to `true`.

```ts
scene.sequence.play({ loop: true });
```

Ranges, rate, reverse/alternate, iteration count, asynchronous `PlaybackResult`
and `stop()` belong to the full playback TODO.

### `pause()`

Stops advancement without changing position.

### `stop()`

Not yet implemented target: stop advancement and choose where the playhead remains.

### `seek(position)`

Moves the playhead explicitly. Unlike Theatre.js, a method is recommended in
addition to the setter because it expresses intent more clearly and can accept
options:

```ts
interface SeekOptions {
  snap?: "none" | "frame";
  pause?: boolean;
  source?: EventSource;
}
```

### `PlaybackState`

> The following is the extended target. The implemented `PlaybackState` in
> `../core/player.ts` contains `position`, `playing`, `loop` and `iteration`;
> rate, direction and range in this sketch belong to future playback work.

```ts
interface PlaybackState {
  position: number;
  playing: boolean;
  rate: number;
  direction: PlaybackDirection;
  range: readonly [number, number];
  iteration: number;
}
```

## 9. Tracks and keyframes

Tracks and keyframes are exposed as immutable snapshots and stable handles.
Mutations happen only through a transaction or gesture.

```ts
interface TrackSnapshot<T extends TimelineValue = TimelineValue> {
  readonly id: string;
  readonly objectKey: string;
  readonly propertyPath: PropertyPath;
  readonly keyframes: readonly KeyframeSnapshot<T>[];
}

interface KeyframeSnapshot<T extends TimelineValue = TimelineValue> {
  readonly id: string;
  readonly position: number;
  readonly value: T;
  readonly handles: readonly [number, number, number, number];
  readonly connectedRight: boolean;
  readonly type?: "bezier" | "hold";
}

interface TrackHandle<T extends TimelineValue = TimelineValue> {
  readonly id: string;
  readonly composition: Composition;
  readonly property: PropertyRef<T> | undefined;
  readonly snapshot: TrackSnapshot<T>;

  getKeyframe(id: string): KeyframeHandle<T> | undefined;
  getKeyframes(): readonly KeyframeHandle<T>[];
  evaluate(time: number): T | undefined;
}

interface KeyframeHandle<T extends TimelineValue = TimelineValue> {
  readonly id: string;
  readonly track: TrackHandle<T>;
  readonly snapshot: KeyframeSnapshot<T>;
}
```

Handles never allow direct snapshot mutation:

```ts
// Incorrect: immutable snapshot
track.snapshot.keyframes[0].position = 2;

// Correct
timeline.editor.transaction((tx) => {
  tx.updateKeyframe(keyframe, { position: 2 });
});
```

### Access by prop

```ts
const track = timeline.editor.getTrackFor(torus.props.rotation.x);
const keyframes = track?.getKeyframes() ?? [];
```

This replaces Theatre.js experimental keyframe access with a stable public API.

## 10. Editing and transactions

```ts
interface TimelineEditor {
  readonly history: HistoryAPI;

  transaction<Result = void>(
    callback: (tx: TimelineTransaction) => Result,
    options?: TransactionOptions,
  ): Result;

  getTrackFor<T>(property: PropertyRef<T>): TrackHandle<T> | undefined;
  forgetObject(
    object: TimelineObject | ObjectAddress,
    options?: TransactionOptions,
  ): void;
}
```

### `transaction(callback)`

Applies changes atomically and creates one undo step.

```ts
timeline.editor.transaction(
  (tx) => {
    tx.set(torus.props.rotation.x, 1);
    tx.set(torus.props.rotation.y, 0.5);
  },
  { label: "Rotate torus" },
);
```

If the callback throws, the draft is discarded and no history entry is added.
Change sets and the `transaction:rollback` event remain pending.

### TimelineTransaction

```ts
interface TimelineTransaction {
  set<T>(property: PropertyRef<T>, value: T): void;
  unset(property: PropertyRef<unknown>): void;

  sequence<T>(property: PropertyRef<T>): TrackHandle<T>;
  unsequence(property: PropertyRef<unknown>): void;

  addKeyframe<T>(
    track: TrackHandle<T>,
    keyframe: NewKeyframe<T>,
  ): KeyframeHandle<T>;

  addKeyframeAt<T>(
    property: PropertyRef<T> | PropertyAddress,
    options: { position: number; value?: T },
  ): KeyframeAddress;

  updateKeyframe(
    keyframe: KeyframeHandle | KeyframeAddress,
    patch: KeyframePatch,
  ): void;
  removeKeyframe(
    keyframe: KeyframeHandle | KeyframeAddress,
    options?: { unsequenceIfEmpty?: boolean },
  ): void;
  removeKeyframeAt(
    property: PropertyRef<unknown> | PropertyAddress,
    position: number,
    options?: { unsequenceIfEmpty?: boolean },
  ): KeyframeAddress | undefined;
  setInterpolation(
    keyframe: KeyframeHandle | KeyframeAddress,
    preset: "linear" | "hold" | "ease" | "easeIn" | "easeOut" | "easeInOut",
  ): void;
  setBezierInterpolation(
    keyframe: KeyframeHandle | KeyframeAddress,
    handles: readonly [x1: number, y1: number, x2: number, y2: number],
  ): void;

  addEventFamily(sheetId: string, label: string): TimelineEventFamilyAddress;
  renameEventFamily(address: TimelineEventFamilyAddress, label: string): void;
  removeEventFamily(address: TimelineEventFamilyAddress): void;
  addEventCue(
    address: TimelineEventFamilyAddress,
    cue: { position: number; label?: string; payload?: SerializableValue },
  ): KeyframeAddress;
  updateEventCue(address: KeyframeAddress, cue: TimelineEventCueData): void;
  removeEventCue(address: KeyframeAddress): void;

  forgetObject(object: TimelineObject | ObjectAddress): void;
  setDuration(sheetId: string, duration: number): void;
  setFps(sheetId: string, fps: number): void;
}
```

`setBezierInterpolation()` atomically changes the specified keyframe's outgoing
handle and the following keyframe's incoming handle. It rejects the last
keyframe, requires four finite numbers and constrains `x1` and `x2` to `[0, 1]`;
Y is not clamped, allowing undershoot and overshoot. The operation preserves the
Theatre.js 0.7.2 model and creates no Timeline 411-specific curve type.

### Event families and cues

A family is a discrete row, for example `Explosion` or `Switch camera`. Each
family allows any number of cues at distinct times. Creating, renaming or
removing a family and creating, editing or deleting a cue are transactional
operations with undo/redo.

```ts
timeline.editor.transaction(
  (tx) => {
    const explosions = tx.addEventFamily("Animated scene", "Explosion");
    tx.addEventCue(explosions, {
      position: 0.75,
      label: "Charge A",
      payload: { intensity: 3, source: "torus" },
    });
    tx.addEventCue(explosions, { position: 2.25 });
  },
  { label: "Create explosion events" },
);
```

The payload accepts the model's serializable subset: strings, booleans, finite
numbers and nested objects. It accepts neither `null` nor arrays. Two cues in the
same family cannot occupy the same frame; different families may coincide in
time. Deleting the last cue retains the empty family. Deleting the family
removes all its cues.

### Semantics of `set(property, value)`

To retain Theatre.js ergonomics:

- If the prop is sequenced, creates or updates a keyframe at the playhead.
- If it is not sequenced, modifies its static override.
- Explicit `addKeyframe()` and `updateKeyframe()` operations avoid this automatic
  decision when the editor needs precise control.

### Semantics of `addKeyframeAt()` and `removeKeyframeAt()`

- Position snaps to the nearest frame and must lie within duration.
- `addKeyframeAt()` creates the track if absent and uses the evaluated value
  when no `value` is supplied.
- It accepts a typed reference or a `PropertyAddress`, allowing a
  renderer-neutral controller to operate without depending on the DOM.
- `removeKeyframeAt()` does nothing if no keyframe exists at that frame.
- By default, removing the last keyframe deletes the track and retains its
  evaluated value as a static override. `{unsequenceIfEmpty: false}` deliberately
  retains an empty track through low-level APIs.

### TransactionOptions

```ts
interface TransactionOptions {
  label?: string;
}
```

Every public edit is recorded in history. Source options and options to skip
history remain future work.

## 11. Temporary gestures

### `timeline.store.beginGesture(label)`

Creates a low-level temporary transaction for dragging, resizing, handle editing
or value scrubbing. The HTML view already uses it for the numeric scrubber,
keyframe movement and curve editor. Moving it to
`timeline.editor.beginGesture()` remains pending.

```ts
interface EditingGesture {
  readonly active: boolean;

  update(callback: (tx: StoreTransaction) => void): void;
  commit(): void;
  cancel(): void;
}
```

Drag example:

```ts
const gesture = timeline.store.beginGesture("Move keyframe");

function onPointerMove(pointerX: number) {
  const time = snapToFrame(viewport.xToTime(pointerX), sequence.fps);

  gesture.update((tx) => {
    tx.updateKeyframe(keyframeAddress, { position: time });
  });
}

function onPointerUp() {
  gesture.commit();
}

function onEscape() {
  gesture.cancel();
}
```

Rules:

- Each `update()` replaces the previous preview of the same gesture.
- Visual listeners can observe `document:preview`.
- `commit()` creates at most one history entry.
- `cancel()` restores exactly the document from before the gesture.
- A closed gesture cannot be reused.
- Two simultaneous write gestures on the same timeline are not allowed.

## 12. Selection and history

### Implemented keyframe selection

Basic state is renderer-neutral and exported from the package. The HTML view
consumes it, but it contains no DOM references:

```ts
interface TimelineKeyframeSelectionSnapshot {
  /** Compatibility alias: primary keyframe. */
  readonly selection?: KeyframeAddress;
  /** Complete group in selection order. */
  readonly selections: readonly KeyframeAddress[];
}

class TimelineKeyframeSelection {
  readonly size: number;
  readonly primary?: KeyframeAddress;
  readonly values: readonly KeyframeAddress[];
  readonly snapshot: TimelineKeyframeSelectionSnapshot;

  has(address: KeyframeAddress): boolean;
  replace(address?: KeyframeAddress): boolean;
  replaceMany(addresses: readonly KeyframeAddress[]): boolean;
  addMany(addresses: readonly KeyframeAddress[]): boolean;
  toggle(address: KeyframeAddress): boolean;
  makePrimary(address: KeyframeAddress): boolean;
  retain(predicate: (address: KeyframeAddress) => boolean): boolean;
  clear(): boolean;
}
```

Marquee hit testing is also independent of the DOM:

```ts
interface TimelineMarqueeBounds {
  readonly timeStart: number;
  readonly timeEnd: number;
  readonly rowStart: number;
  readonly rowEnd: number;
}

function collectKeyframesInMarquee(
  document: TimelineDocument,
  sheetId: string,
  rows: readonly TimelineRow[],
  bounds: TimelineMarqueeBounds,
): readonly KeyframeAddress[];
```

`rowStart` and `rowEnd` are logical coordinates: `0` represents the top edge of
the first row and row `n` has its center at `n + 0.5`. The HTML renderer converts
pixels to these units; WebGL can supply the same input.

The view exposes a copy of current state through `view.selection` and emits the
same payload when it changes:

```ts
const current = view.selection;

view.on("selection:change", ({ selection, selections }) => {
  console.log("primary", selection);
  console.log("group", selections);
});
```

`selection` is retained for consumers written during the single-selection phase.
`selections` is the source for group operations. None of this data is serialized
into `animation.json`.

### Extended SelectionSnapshot (target)

```ts
interface SelectionSnapshot {
  readonly objectIds: readonly string[];
  readonly trackIds: readonly string[];
  readonly keyframeIds: readonly string[];
  readonly markerIds: readonly string[];
  readonly primary?: SelectionRef;
}
```

Selection belongs to each view's editing session, not to the animation document
or shared editor. Two views of the same timeline can therefore show different
ranges and selections without interfering with each other.

```ts
interface TimelineEditorSession {
  readonly viewId: string;
  readonly selection: SelectionSnapshot;

  setSelection(selection: SelectionInput): void;
  clearSelection(): void;
}
```

```ts
view.editorSession.setSelection({
  keyframeIds: ["kf-1", "kf-2"],
  primary: { type: "keyframe", id: "kf-2" },
});
```

### HistoryAPI

> The current `TimelineHistory` facade exposes the listed getters, `undo()` and
> `redo()`. `clear()` and the `ChangeSet` envelope below remain proposed API;
> implemented store notifications identify undo/redo with `StoreChange.kind`.

```ts
interface HistoryAPI {
  readonly canUndo: boolean;
  readonly canRedo: boolean;
  readonly undoLabel?: string;
  readonly redoLabel?: string;

  undo(): boolean;
  redo(): boolean;
  clear(): void;
}
```

`undo()` and `redo()` modify the document through a `ChangeSet` with source
`undo` or `redo`, respectively.

## 13. Serialization

```ts
type TimelineDocument = TheatreProjectState;

interface TheatreProjectState {
  sheetsById: Record<string, TheatreSheetState>;
  definitionVersion: "0.4.0";
  revisionHistory: string[];
}

interface TheatreSheetState {
  staticOverrides: {
    byObject: Record<string, SerializableMap>;
  };
  sequence?: TheatreSequenceState;
}

interface TheatreSequenceState {
  type: "PositionalSequence";
  length: number;
  subUnitsPerUnit: number;
  tracksByObject: Record<string, TheatreObjectTracksState>;
}

interface TheatreObjectTracksState {
  trackData: Record<string, TheatreBasicKeyframedTrack>;
  trackIdByPropPath: Record<string, string>;
}

interface TheatreBasicKeyframedTrack {
  type: "BasicKeyframedTrack";
  __debugName?: string;
  keyframes: TheatreKeyframe[];
}

interface TheatreKeyframe {
  id: string;
  position: number;
  connectedRight: boolean;
  handles: [number, number, number, number];
  value: SerializableValue;
  type?: "bezier" | "hold";
}

interface TimelineSerializer {
  serialize(timeline: Timeline): TheatreProjectState;
  stringify(timeline: Timeline, options?: { space?: number }): string;
  deserialize(input: unknown): TimelineDocument;
}
```

### `timeline.serialize()`

Returns a copy of project state directly compatible with Theatre.js 0.7.2.
It excludes listeners, bindings, API handles, clock, renderer and interface state.

Keys and values must retain their exact Theatre.js meaning:

```text
sheetsById
└─ <sheetId>
   ├─ staticOverrides.byObject
   └─ sequence
      ├─ type: "PositionalSequence"
      ├─ length
      ├─ subUnitsPerUnit
      └─ tracksByObject
         └─ <objectKey>
            ├─ trackIdByPropPath
            └─ trackData
               └─ <trackId>
                  ├─ type: "BasicKeyframedTrack"
                  └─ keyframes[]
```

Compatibility rules:

- `definitionVersion` is `"0.4.0"`, the format version used by Theatre.js 0.7.2.
- Track, keyframe and revision IDs must be stable and unique.
- `trackIdByPropPath` uses paths encoded with `JSON.stringify(path)`.
- Keyframes are ordered by `position`.
- Handles retain the order `[incomingX, incomingY, outgoingX, outgoingY]`.
- Segment A→B uses A's outgoing handle and B's incoming handle.
- `connectedRight`, `type`, `position` and `value` retain Theatre.js semantics.
- The serializer does not rename `Sheet` to `Composition` inside JSON.
- No fields outside the Theatre.js schema are added. Timeline 411 event tracks
  are projected into valid structures: a reserved `__Timeline411_Events__`
  object, `BasicKeyframedTrack` tracks, metadata in `staticOverrides` and cue
  data encoded as a string in `value`.

The reserved object allows the same JSON to load directly in Theatre.js 0.7.2
without an adapter. Theatre.js retains and accepts this data, but does not
interpret its semantics or emit `event:trigger` itself; that behavior belongs
to the Timeline 411 runtime.

### Loading Theatre.js state

There is no translation phase. `deserialize()` validates the same model and
uses it as the canonical document:

```ts
const response = await fetch("/animation.json");
const theatreState: unknown = await response.json();

const document = serializer.deserialize(theatreState);
const timeline = createTimeline({ id: "scene", document });
```

### Editor-specific state

Visual information is stored separately to preserve compatibility:

```ts
interface Timeline411EditorState {
  readonly version: 1;
  readonly views: Readonly<Record<string, Timeline411ViewState>>;
}

interface Timeline411ViewState {
  readonly viewport: {
    readonly visibleRange: readonly [number, number];
    readonly mode: "fit" | "manual";
  };
  readonly collapsedRowIds?: readonly string[];
  // Future: panels, Focus Range and Graph Editor.
}
```

Collapsed-row state already exists in memory and is decoupled from the DOM:

```ts
interface TimelineRowExpansionSnapshot {
  readonly collapsedRowIds: readonly string[]
}

class TimelineRowExpansionState {
  readonly snapshot: TimelineRowExpansionSnapshot

  isCollapsed(rowId: string): boolean
  collapse(rowId: string): boolean
  expand(rowId: string): boolean
  toggle(rowId: string): boolean
  retain(rowIds: Iterable<string>): boolean
  clear(): boolean
}

filterVisibleTimelineRows(
  rows: readonly TimelineRow[],
  expansion: TimelineRowExpansionReader,
): readonly TimelineRow[]

const state = view.rowExpansion
```

`collapsedRowIds` uses stable IDs derived from the object and property path.
Currently `view.rowExpansion` exposes a copy of the state and the view retains
it throughout its lifetime; writing it to `timeline411.editor.json` remains pending.

Recommended persistence:

```text
animation.json              ProjectState compatible with Theatre.js 0.7.2
timeline411.editor.json     Views, zoom, scroll, panels and collapsed rows
```

Selection, hover, drag and active snap are ephemeral and do not need saving.

### Prop and binding definitions

As in Theatre.js, `ProjectState` alone does not contain the entire prop schema
or mesh references. The application still declares objects and bindings in code:

```ts
const torus = composition.object("Torus Knot", {
  rotation: compound({
    x: numberProp(0),
    y: numberProp(0),
    z: numberProp(0),
  }),
  wireframe: booleanProp(false),
});

torus.bind(threeTorusBinding);
```

Sheet, object and property-path IDs declared in code must match those in the
JSON for their tracks to resolve correctly.

### Required compatibility test

Every serializer version must pass at least these tests:

1. Create and edit an animation with Timeline 411.
2. Serialize its `TheatreProjectState`.
3. Pass it directly to Theatre.js 0.7.2 `getProject(uniqueId, {state})`.
4. Declare the same objects and props.
5. Verify duration, keyframes, easing and evaluated values.
6. Load state exported by Theatre.js into Timeline 411, save it again and check
   that Theatre.js still accepts it.

## 14. General event model

> Sections 14–16 describe the extended event target unless a paragraph explicitly
> says it is implemented. Current core events are listed in the MVP status above
> and typed by `Timeline411Events` in `../core/timeline.ts`. Shared envelopes,
> scheduler/options, granular event families and `sequence:end` are not current
> exports. Natural playback completion currently transitions to paused state
> and emits `sequence:pause`; the distinct end/stop semantics below are targets.

The API uses typed events and always returns an unsubscribe function.

```ts
type Unsubscribe = () => void;

interface TimelineEventListenerOptions {
  signal?: AbortSignal;
  once?: boolean;
  scheduler?: "sync" | "animationFrame" | "microtask";
}

timeline.on("sequence:position", (event) => {
  console.log(event.position);
});
```

### EventSource

Identifies the source of a change:

```ts
type EventSource =
  | "api"
  | "user"
  | "playback"
  | "import"
  | "undo"
  | "redo"
  | "system";
```

### EventEnvelope

All events share metadata:

```ts
interface EventEnvelope<Type extends string> {
  readonly type: Type;
  readonly timelineId: string;
  readonly timestamp: number;
  readonly revision: number;
  readonly source: EventSource;
  readonly transactionId?: string;
  readonly gestureId?: string;
}
```

- `timestamp` is system clock time, not playhead time.
- `revision` is the document's committed revision.
- Previews retain the previous revision until commit.
- `transactionId` relates events produced by the same transaction.
- `gestureId` relates previews from the same gesture.

### TimelineEventMap

```ts
interface TimelineEventMap {
  "timeline:ready": TimelineReadyEvent;
  "timeline:dispose": TimelineDisposeEvent;

  "document:load": DocumentLoadEvent;
  "document:replace": DocumentReplaceEvent;
  "document:preview": DocumentPreviewEvent;
  "document:change": DocumentChangeEvent;

  "transaction:begin": TransactionBeginEvent;
  "transaction:commit": TransactionCommitEvent;
  "transaction:rollback": TransactionRollbackEvent;

  "gesture:begin": GestureBeginEvent;
  "gesture:update": GestureUpdateEvent;
  "gesture:commit": GestureCommitEvent;
  "gesture:cancel": GestureCancelEvent;

  "composition:add": CompositionEvent;
  "composition:remove": CompositionEvent;
  "object:add": ObjectEvent;
  "object:remove": ObjectEvent;
  "object:configuration": ObjectConfigurationEvent;
  "object:valuesChange": ObjectValuesChangeEvent;
  "track:add": TrackEvent;
  "track:update": TrackEvent;
  "track:remove": TrackEvent;
  "keyframe:add": KeyframeEvent;
  "keyframe:update": KeyframeEvent;
  "keyframe:remove": KeyframeEvent;

  "sequence:play": SequencePlayEvent;
  "sequence:pause": SequencePauseEvent;
  "sequence:stop": SequenceStopEvent;
  "sequence:seek": SequenceSeekEvent;
  "sequence:position": SequencePositionEvent;
  "sequence:iteration": SequenceIterationEvent;
  "sequence:end": SequenceEndEvent;
  "timeline:snapshot": TimelineSnapshotEvent;
  "event:trigger": TimelineEventTrigger;

  "history:change": HistoryChangeEvent;
  "history:undo": HistoryEvent;
  "history:redo": HistoryEvent;

  warning: TimelineWarningEvent;
  error: TimelineErrorEvent;
}

interface TimelineViewEventMap {
  "view:mount": ViewMountEvent;
  "view:unmount": ViewUnmountEvent;
  "view:resize": ViewResizeEvent;
  "viewport:change": ViewportChangeEvent;
  "panel:resize": PanelResizeEvent;
  "selection:change": SelectionChangeEvent;
  "snap:change": SnapChangeEvent;
}
```

`TimelineEventMap` events belong to the shared document, playback and history.
`TimelineViewEventMap` events belong exclusively to one view.

## 15. Event catalog

### Lifecycle events

| Event              | Emitted when                             | Frequency      |
| ------------------ | ---------------------------------------- | -------------- |
| `timeline:ready`   | The document and compositions are ready. | Once.          |
| `timeline:dispose` | The timeline releases its resources.     | Once.          |
| `document:load`    | The initial document loads.              | Once per load. |
| `document:replace` | The entire document is replaced.         | Low.           |

```ts
interface TimelineReadyEvent extends EventEnvelope<"timeline:ready"> {
  readonly document: TimelineDocument;
}

interface DocumentReplaceEvent extends EventEnvelope<"document:replace"> {
  readonly previousRevision: number;
  readonly document: TimelineDocument;
}
```

### Document change events

| Event                  | Emitted when                                       | History                   |
| ---------------------- | -------------------------------------------------- | ------------------------- |
| `document:preview`     | The provisional document changes during a gesture. | No entry.                 |
| `document:change`      | An atomic change is committed.                     | Usually creates an entry. |
| `transaction:begin`    | A transaction begins.                              | No changes yet.           |
| `transaction:commit`   | A transaction completes successfully.              | At most one entry.        |
| `transaction:rollback` | A transaction fails and state is restored.         | No entry.                 |
| `gesture:begin`        | A temporary gesture begins.                        | No entry.                 |
| `gesture:update`       | A gesture preview is updated.                      | No entry.                 |
| `gesture:commit`       | A gesture is committed.                            | At most one entry.        |
| `gesture:cancel`       | A gesture is cancelled.                            | No entry.                 |

```ts
interface ChangeRecord {
  readonly entity: "composition" | "object" | "track" | "keyframe" | "sequence";
  readonly operation: "add" | "update" | "remove";
  readonly id: string;
  readonly parentId?: string;
  readonly before?: unknown;
  readonly after?: unknown;
}

interface ChangeSet {
  readonly id: string;
  readonly label?: string;
  readonly revisionBefore: number;
  readonly revisionAfter: number;
  readonly changes: readonly ChangeRecord[];
}

interface DocumentChangeEvent extends EventEnvelope<"document:change"> {
  readonly changeSet: ChangeSet;
  readonly document: TimelineDocument;
}

interface DocumentPreviewEvent extends EventEnvelope<"document:preview"> {
  readonly preview: TimelineDocument;
  readonly changes: readonly ChangeRecord[];
}
```

### Entity events

| Event                  | Main payload                                                     |
| ---------------------- | ---------------------------------------------------------------- |
| `composition:add`      | Composition ID and snapshot.                                     |
| `composition:remove`   | ID and previous snapshot.                                        |
| `object:add`           | Composition ID, object ID and schema.                            |
| `object:remove`        | Composition ID and object ID.                                    |
| `object:configuration` | Sheet ID and object key whose schema or runtime catalog changed. |
| `track:add`            | Track snapshot.                                                  |
| `track:update`         | Previous and new snapshot.                                       |
| `track:remove`         | Removed track snapshot.                                          |
| `keyframe:add`         | Track ID and added keyframe.                                     |
| `keyframe:update`      | Track ID, previous and new value.                                |
| `keyframe:remove`      | Track ID and removed keyframe.                                   |

```ts
interface KeyframeEvent extends EventEnvelope<
  "keyframe:add" | "keyframe:update" | "keyframe:remove"
> {
  readonly compositionId: string;
  readonly trackId: string;
  readonly keyframeId: string;
  readonly before?: KeyframeSnapshot;
  readonly after?: KeyframeSnapshot;
}

interface ObjectConfigurationEvent {
  readonly sheetId: string;
  readonly objectKey?: string;
}
```

Granular events provide a convenient view of the `ChangeSet`. The canonical
persistence event remains `document:change`.

### Evaluated value events

| Event                 | Emitted when                                | Frequency               |
| --------------------- | ------------------------------------------- | ----------------------- |
| `object:valuesChange` | At least one evaluated object prop changes. | Potentially every tick. |
| `timeline:snapshot`   | A complete playback snapshot is produced.   | Potentially every tick. |

```ts
interface ObjectValuesChangeEvent extends EventEnvelope<"object:valuesChange"> {
  readonly compositionId: string;
  readonly objectId: string;
  readonly time: number;
  readonly values: Readonly<Record<string, TimelineValue>>;
  readonly changedPaths: readonly PropertyPath[];
}

interface TimelineSnapshotEvent extends EventEnvelope<"timeline:snapshot"> {
  readonly compositionId: string;
  readonly snapshot: TimelineSnapshot;
}
```

`timeline:snapshot` is useful for global bindings, debugging and offline
rendering, but may cost more than subscribing to a single object or prop.

### Playback events

| Event                | Exact semantics                                      |
| -------------------- | ---------------------------------------------------- |
| `sequence:play`      | The sequence enters playing state.                   |
| `sequence:pause`     | Pauses without resetting position.                   |
| `sequence:stop`      | Stops through `stop()`.                              |
| `sequence:seek`      | An explicit playhead jump is requested.              |
| `sequence:position`  | Effective position changes through seek or playback. |
| `sequence:iteration` | A new iteration begins.                              |
| `sequence:end`       | Playback ends naturally.                             |
| `event:trigger`      | The playhead crosses a cue during playback.          |

```ts
interface SequencePositionEvent extends EventEnvelope<"sequence:position"> {
  readonly compositionId: string;
  readonly previousPosition: number;
  readonly position: number;
  readonly delta: number;
  readonly playing: boolean;
}

interface SequenceSeekEvent extends EventEnvelope<"sequence:seek"> {
  readonly compositionId: string;
  readonly from: number;
  readonly requested: number;
  readonly position: number;
  readonly snapped: boolean;
}

interface SequenceEndEvent extends EventEnvelope<"sequence:end"> {
  readonly compositionId: string;
  readonly position: number;
  readonly iterations: number;
}

interface TimelineEventTrigger {
  readonly type: "event:trigger";
  readonly id: string;
  readonly familyId: string;
  readonly familyLabel: string;
  readonly label?: string;
  readonly payload?: SerializableValue;
  readonly position: number;
  readonly address: KeyframeAddress;
  readonly previousPosition: number;
  readonly currentPosition: number;
  readonly direction: "forward" | "reverse";
  readonly iteration: number;
}
```

`sequence:pause` is not emitted when the sequence ends naturally; that emits
`sequence:end`. `sequence:stop` corresponds only to an explicit `stop()` call.

`event:trigger` is implemented. It emits for every cue crossed during playback,
including large jumps between ticks and every loop iteration. Ordering is by
time; simultaneous cues retain family order. Explicit `seek()` does not fire
cues. Direction `reverse` is part of the contract, although reverse playback
remains pending.

### Selection and history events

| Event              | Emitted when                                 |
| ------------------ | -------------------------------------------- |
| `selection:change` | Effective selection changes.                 |
| `history:change`   | `canUndo`, `canRedo` or their labels change. |
| `history:undo`     | An undo is applied.                          |
| `history:redo`     | A redo is applied.                           |

```ts
interface SelectionChangeEvent extends ViewEventEnvelope<"selection:change"> {
  readonly previous: SelectionSnapshot;
  readonly selection: SelectionSnapshot;
}

interface HistoryChangeEvent extends EventEnvelope<"history:change"> {
  readonly canUndo: boolean;
  readonly canRedo: boolean;
  readonly undoLabel?: string;
  readonly redoLabel?: string;
}
```

The envelope above is the extended target for heterogeneous selections. The
currently implemented keyframe event directly uses
`TimelineKeyframeSelectionSnapshot`: `selection` contains the primary item and
`selections` the full group. It does not yet include `previous` or a common envelope.

### Viewport and interaction events

| Event             | Emitted when                                | Belongs to             |
| ----------------- | ------------------------------------------- | ---------------------- |
| `viewport:change` | Visible range or dimensions change.         | State outside history. |
| `snap:change`     | Active snap appears, changes or disappears. | Ephemeral state.       |

These events are produced by a `TimelineView`, not the animation evaluator or
shared event bus. An HTML renderer and a WebGL renderer can consume them in the
same way without sharing selection or viewport.

### Warnings and errors

```ts
interface TimelineWarningEvent extends EventEnvelope<"warning"> {
  readonly code: string;
  readonly message: string;
  readonly details?: unknown;
}

interface TimelineErrorEvent extends EventEnvelope<"error"> {
  readonly code: string;
  readonly message: string;
  readonly error: Error;
  readonly recoverable: boolean;
}
```

Warning examples:

- Playback range clamped to duration.
- Target with no active binding.
- Imported prop with an unknown type.
- Bezier handle normalized during loading.

Error examples:

- Invalid document.
- Duplicate ID.
- Missing track or keyframe.
- Incompatible value type.
- Handle used after `dispose()`.

## 16. Event order and frequency

### Atomicity rule

A committed transaction emits `document:change` exactly once, even if it
contains many operations.

Recommended order:

```text
transaction:begin
       │
       ├─ internal changes
       │
       ▼
document:change             once
       │
       ▼
granular events            track:update, keyframe:add, etc.
       │
       ▼
object:valuesChange         if the current evaluated value changes
       │
       ▼
history:change              if history changes
       │
       ▼
transaction:commit          final event of the operation
```

If the transaction fails:

```text
transaction:begin
       │
       ├─ error
       ▼
restore state
       │
       ▼
transaction:rollback
```

No `document:change` is emitted for a rolled-back operation.

### Order during playback

```text
clock tick
      │
      ▼
sequence:position
      │
      ▼
object:valuesChange         zero or more
      │
      ▼
timeline:snapshot           at most one
```

### Seek

An explicit seek emits:

```text
sequence:seek
      │
      ▼
sequence:position
      │
      ▼
object:valuesChange
      │
      ▼
timeline:snapshot
```

`sequence:seek` describes intent; `sequence:position` describes the effective
change and is also used during playback.

### High-frequency gestures

During a drag:

```text
gesture:begin
document:preview + gesture:update    0..N times
document:change                      0..1 times
gesture:commit or gesture:cancel     once
```

`document:preview`, `gesture:update`, `sequence:position`, `object:valuesChange`
and `timeline:snapshot` are high-frequency events. Listeners must be able to
request animation-frame scheduling.

In the current scrubber implementation, each effective pixel change emits
`document:preview`. Release emits at most one `document:change` and the matching
`history:change`; cancellation emits a document replacement without a new
history entry. Public `gesture:*` events remain part of planned evolution.

### Synchronous events

By default, command and transaction events are synchronous and emitted after
the new snapshot becomes observable. This allows reading current state inside
the listener.

Listeners with the `animationFrame` or `microtask` scheduler may receive
coalesced events. The payload must always contain the latest state.

### Listener errors

An exception thrown by a listener:

- Does not roll back an already committed transaction.
- Does not stop playback.
- Is reported to the logger and, if safe, through the `error` event.
- Does not prevent remaining listeners from being invoked.

## 17. Three.js example

> This upstream example includes the proposed `sequence:end` subscription. Omit
> that callback when using the current implementation, which does not expose
> that event. The binding and editing examples retain their original design.

```ts
const timeline = createTimeline({
  id: "three-scene",
  document: savedDocument,
});

const scene = timeline.composition("Animated scene");

const torus = scene.object("Torus Knot", {
  rotation: compound({
    x: numberProp(0, { range: [-2, 2] }),
    y: numberProp(0, { range: [-2, 2] }),
    z: numberProp(0, { range: [-2, 2] }),
  }),
  wireframe: booleanProp(false),
});

const unbind = torus.onValuesChange((values) => {
  mesh.rotation.set(
    values.rotation.x * Math.PI,
    values.rotation.y * Math.PI,
    values.rotation.z * Math.PI,
  );

  material.wireframe = values.wireframe;
});

timeline.on("sequence:end", ({ compositionId }) => {
  console.log(`Playback completed: ${compositionId}`);
});

await timeline.ready;

scene.sequence.play({ loop: true });

// Cleanup
unbind();
timeline.dispose();
```

Programmatic editing:

```ts
const track = timeline.editor.transaction((tx) =>
  tx.sequence(torus.props.rotation.x),
);

timeline.editor.transaction(
  (tx) => {
    const first = tx.addKeyframe(track, {
      position: 0,
      value: 0,
    });

    tx.addKeyframe(track, {
      position: 3,
      value: 1,
    });

    tx.setInterpolation(first, "easeInOut");
  },
  { label: "Animate rotation X" },
);
```

## 18. Renderer integration

The renderer consumes derived snapshots and uses the editing API to apply
interactions:

```ts
interface TimelineRenderer {
  mount(container: HTMLElement): void;
  render(model: TimelineRenderModel): void;
  dispose(): void;
}
```

```ts
const renderer = createHtmlTimelineRenderer();
renderer.mount(container);

const unsubscribe = projection.subscribe((renderModel) => {
  renderer.render(renderModel);
});
```

A WebGL renderer uses the same contract:

```ts
const renderer = createWebGLTimelineRenderer({ canvas });

projection.subscribe((renderModel) => {
  renderer.render(renderModel);
});
```

The renderer does not mutate directly. Its interaction controller creates
commands or gestures:

```text
Renderer
   │ pointer event / picking
   ▼
InteractionController
   │ xToTime + snapping
   ▼
EditingGesture / TimelineTransaction
   │
   ▼
TimelineStore
   │
   ▼
TimelineProjection
   │
   └────────► Updated renderer
```

## 19. Errors and validation

Proposed public error hierarchy:

```ts
class TimelineError extends Error {
  readonly code: string;
  readonly details?: unknown;
}

class InvalidDocumentError extends TimelineError {}
class InvalidArgumentError extends TimelineError {}
class EntityNotFoundError extends TimelineError {}
class DuplicateEntityError extends TimelineError {}
class IncompatibleValueError extends TimelineError {}
class TransactionError extends TimelineError {}
class GestureStateError extends TimelineError {}
class TimelineDisposedError extends TimelineError {}
```

Rules:

- Programming errors throw exceptions.
- Recoverable runtime conditions may emit `warning`.
- A failing transaction callback rolls back all its changes.
- Loading validates the entire document before replacing the current one.
- Public APIs never leave keyframes unordered.
- `NaN`, infinite or negative times are rejected or normalized according to a
  documented policy.

## 20. Versioning and compatibility

### Document version

```ts
type TimelineDocument = TheatreProjectState;

interface TheatreProjectState {
  sheetsById: Record<string, TheatreSheetState>;
  definitionVersion: "0.4.0";
  revisionHistory: string[];
}
```

Timeline 411 does not introduce its own `schemaVersion` inside the animation
document. It must respect `definitionVersion` and the structures expected by
Theatre.js 0.7.2.

If other Theatre.js versions are supported later, the application must
explicitly select the corresponding codec. A file must never be silently
migrated and presented as 0.7.2-compatible without passing direct loading tests.

The `Timeline411EditorState` sidecar does have its own version because it is
not passed to Theatre.js.

### API version

The public API will follow semantic versioning:

- Breaking change: major version.
- New compatible feature: minor version.
- Compatible fix: patch version.

Names beginning with `experimental` offer no stability guarantee. Tracks and
keyframes must be part of the stable API as soon as the GUI uses them.

### Events

- Adding an event is backward compatible.
- Adding an optional payload field is backward compatible.
- Removing or renaming events or fields is breaking.
- Consumers must ignore payload fields they do not recognize.
- `EventEnvelope` must remain stable across renderers.

## 21. Recommended scope

### Initial minimum API

- [x] `createTimeline()` and `timeline.ready`.
- [x] `composition()`, `sheet()` and `object()`.
- [x] All agreed prop types and custom interpolators.
- [x] `onValuesChange()` and bindings.
- [x] `Sequence.position`, `play()`, `pause()` and `seek()`.
- [x] Stable track and keyframe queries.
- [x] `timeline.editor.transaction()` and gestures in the low-level store.
- [x] Undo/redo.
- [x] `serialize()` and validated loading into Theatre.js 0.7.2.
- [x] Basic `document:*`, `history:change` and `sequence:*` events.
- [x] Families, cues and runtime `event:trigger` emission.
- [x] `Timeline411HtmlView.mount()`, `ResizeObserver` and view events.
- [ ] Event envelopes, `warning`, `error`, detailed object and transaction events.
- [ ] Promote editing gestures from the store to `timeline.editor`.

### Second stage

- Markers and advanced event-track policies for reverse, seek and ranges.
- Alternating playback and dynamic ranges.
- Audio clock.
- Copy, paste and scale selections.
- Timeline 411 visual sidecar persistence.
- Event coalescing and advanced filtering.

### Future extensions

- Multiple linked compositions.
- Sheet instances.
- Real-time collaboration.
- Incremental patches for large documents.
- Offline export.
- Prop type and interpolator plugins.

The minimum API must be implemented through renderer-independent contract tests.
The same test set must run with an HTML renderer and a WebGL renderer to confirm
that both produce equivalent commands and events.

## 22. Mounting, responsiveness and multiple views

### Design decisions

- The specified container is dedicated to the timeline.
- The host application controls its position, width and height.
- The view fills 100% of the container.
- A `ResizeObserver` detects any size change.
- Below the minimum dimensions, scrolling appears; controls do not keep shrinking.
- Track-tree and graph-editor dividers are resizable.
- The same `Timeline` can have multiple simultaneous HTML or WebGL views.
- Each view retains its own viewport, layout, interaction and selection.
- Shadow DOM is initially disabled, but the architecture will allow it as an option.

### Implemented viewport API

`Timeline411HtmlView` exposes an independent `TimelineViewport` instance:

```ts
const view = new Timeline411HtmlView(timeline, sheetId);

view.viewport.snapshot;
view.viewport.setVisibleRange(2, 8);
view.viewport.zoomAt(4, 1.5);
view.viewport.panBy(0.5);
view.viewport.fitToSequence();
view.viewport.onChange((change) => {
  console.log(change.reason, change.snapshot.visibleRange);
});
```

```ts
interface TimelineViewportSnapshot {
  readonly visibleStart: number;
  readonly visibleEnd: number;
  readonly visibleRange: readonly [number, number];
  readonly duration: number;
  readonly contentEnd: number;
  readonly maximumVisibleSpan: number;
  readonly fps: number;
  readonly width: number;
  readonly zoom: number;
  readonly mode: "fit" | "manual";
}
```

`contentEnd` is `max(duration, last keyframe)` and uses `duration` when there are
no keyframes. `maximumVisibleSpan` equals `contentEnd × 1.5`. At maximum zoom-out,
the range is `[0, maximumVisibleSpan]`, `zoom` is `2/3` and the extra margin is
purely visual: it neither changes the document nor allows playback or editing
beyond duration. `fitToSequence()` returns to `[0, contentEnd]` without margin.

Implemented HTML interactions:

- `Ctrl/Cmd + wheel`: zoom around the cursor.
- Horizontal trackpad or `Shift + wheel`: pan.
- `Space + drag` or middle button: drag to pan.
- `F` or double-click on the ruler: fit the entire sequence.
- Maximum zoom-out: content in the first `2/3`, visual margin in the last third.
- Native horizontal scrollbar synchronized with the visible range.
- Vertical wheel over the tree or lanes: synchronized row scrolling.
- Toolbar, tree header and ruler stay fixed during vertical scrolling.

The view event contains the minimum snapshot needed to synchronize other
host-application components:

```ts
interface ViewportChangeEvent {
  readonly scrollLeft: number;
  readonly scrollTop: number;
  readonly visibleRange: readonly [number, number];
  readonly zoom: number;
  readonly reason:
    | "zoom"
    | "pan"
    | "scroll"
    | "resize"
    | "fit"
    | "programmatic"
    | "duration"
    | "content";
}
```

Reason `content` is emitted when the latest relevant time changes—for example,
when moving the final keyframe—without changing playback duration.

The state remains in memory and belongs to the view. Future persistence will
store it in `timeline411.editor.json`, never in `animation.json`.

### Host application

The **host application** is the website or application integrating the timeline.
It owns the Three.js scene, panels, overall layout, loading and saving,
lifecycle and mount container.

```html
<div id="application">
  <main id="three-viewport"></main>
  <aside id="properties-panel"></aside>
  <section id="timeline-container"></section>
</div>
```

```text
Host application
├─ Three.js viewport
├─ Properties panel
└─ Dedicated container
   └─ TimelineView
```

The timeline controls only the contents of its root element inside the
container. It neither decides the outer layout nor removes other application nodes.

### Creation and mounting API

> The `createTimelineView()` factory and WebGL interfaces below are target
> designs. The implemented HTML entry point is `new Timeline411HtmlView(...)`,
> shown in the MVP status and viewport examples above.

```ts
interface TimelineViewOptions {
  id: string;
  timeline: Timeline;
  renderer: "html" | "webgl" | TimelineRenderer;
  sizing?: "container";
  shadowDom?: false | "open";
  minSize?: Partial<TimelineMinimumSize>;
  panels?: Partial<TimelinePanelOptions>;
}

interface TimelineMinimumSize {
  width: number;
  height: number;
  graphEditorHeight: number;
}

interface TimelineView {
  readonly id: string;
  readonly timeline: Timeline;
  readonly mounted: boolean;
  readonly container?: HTMLElement;
  readonly editorSession: TimelineEditorSession;

  mount(target: string | HTMLElement): void;
  unmount(): void;
  dispose(): void;

  on<K extends keyof TimelineViewEventMap>(
    type: K,
    listener: (event: TimelineViewEventMap[K]) => void,
    options?: TimelineEventListenerOptions,
  ): Unsubscribe;
}

function createTimelineView(options: TimelineViewOptions): TimelineView;
```

Using a selector:

```ts
const view = createTimelineView({
  id: "main-timeline",
  timeline,
  renderer: "html",
  sizing: "container",
});

view.mount("#timeline-container");
```

A direct reference is also accepted:

```ts
const container = document.querySelector<HTMLElement>("#timeline-container");

if (container) view.mount(container);
```

Mounting rules:

- The selector resolves to an `HTMLElement` once.
- If no element matches, `MountTargetNotFoundError` is thrown.
- If more than one matches, `AmbiguousMountTargetError` is thrown.
- A view can be mounted in only one container at a time.
- To move it, call `unmount()` first.
- `unmount()` removes observers and events, but retains the view and its state.
- `dispose()` permanently destroys the view.
- The container cannot already be occupied by another `TimelineView`.

### Container-controlled sizing

The initial and only option will be:

```ts
sizing: "container";
```

The host application reserves a region and the timeline fills 100% of it.
Height is not calculated from the number of tracks.

```css
#application {
  width: 100vw;
  height: 100vh;
  display: grid;
  grid-template-rows: minmax(0, 1fr) 320px;
}

#timeline-container {
  min-width: 0;
  min-height: 0;
  position: relative;
}
```

Content-based height is excluded from the first version because it can make
the page grow indefinitely, mix document scrolling with editor scrolling and
cause continuous canvas resizing.

### ResizeObserver

The view observes the container, not `window`:

```text
CSS, Grid, Flexbox or divider change
                 │
                 ▼
          ResizeObserver
                 │
                 ▼
        TimelineViewport
                 │
                 ▼
       TimelineProjection
                 │
          ┌──────┴──────┐
          ▼             ▼
        HTML          WebGL
```

This covers window changes, orientation, fullscreen, side panels and host
application dividers.

If the container becomes `0 × 0`, the view suspends drawing, retains its state
and automatically resumes when dimensions become positive again.

### Minimum dimensions

Agreed defaults, expressed in CSS pixels:

```ts
const DEFAULT_TIMELINE_MINIMUM_SIZE: TimelineMinimumSize = {
  width: 640,
  height: 240,
  graphEditorHeight: 420,
};
```

- `640 px` allow approximately 180–220 px for the tree and 420–460 px for the time area.
- `240 px` allow toolbar, ruler, several rows and scrollbar.
- With the graph editor open, the vertical minimum increases to `420 px`.
- Recommended comfortable size is `900 × 320 px`, or `900 × 480 px` with the graph editor.

Below the threshold, the surface retains its minimum size:

```text
Container:         500 × 180
Internal surface:  640 × 240
Result: horizontal and vertical scrolling
```

```css
.k411-timeline-host {
  width: 100%;
  height: 100%;
  min-width: 0;
  min-height: 0;
  overflow: auto;
}

.k411-timeline-root {
  width: max(100%, 640px);
  height: max(100%, 240px);
}
```

Thresholds are configurable per view, but these values define the default
contract and theme.

This outer overflow below `640 × 240 px` differs from internal vertical layer
scrolling. The former navigates the component's minimum surface; the latter
appears when row content exceeds the available body and keeps tree and lanes aligned.

### Resizable panels

```ts
interface TimelinePanelOptions {
  trackTree: {
    defaultWidth: number;
    minWidth: number;
    maxWidth: number;
    maxRatio: number;
    resizable: boolean;
  };
  graphEditor: {
    defaultRatio: number;
    minHeight: number;
    maxRatio: number;
    resizable: boolean;
  };
}

const DEFAULT_TIMELINE_PANELS: TimelinePanelOptions = {
  trackTree: {
    defaultWidth: 240,
    minWidth: 160,
    maxWidth: 480,
    maxRatio: 0.45,
    resizable: true,
  },
  graphEditor: {
    defaultRatio: 0.4,
    minHeight: 120,
    maxRatio: 0.7,
    resizable: true,
  },
};
```

The effective tree maximum is the smaller of `480 px` and 45% of internal width.
Panel resizing belongs to view state outside history and creates no document undo entry.

### Multiple views of the same timeline

```ts
const htmlView = createTimelineView({
  id: "main-html",
  timeline,
  renderer: "html",
});

const webglView = createTimelineView({
  id: "overview-webgl",
  timeline,
  renderer: "webgl",
});

htmlView.mount("#timeline-main");
webglView.mount("#timeline-overview");
```

Shared state:

- Document, tracks and keyframes.
- Evaluator and bindings.
- Playback and playhead.
- Transactions and history.

Independent state per view:

- Renderer and container.
- Dimensions and pixel ratio.
- Visible range, zoom and scroll.
- Panel sizes and collapsed rows.
- Selection, hover, snapping and visual gesture.

```text
                      Shared Timeline
                  data + playback + history
                         │          │
             ┌───────────┘          └───────────┐
             ▼                                  ▼
      TimelineView HTML                 TimelineView WebGL
      zoom: [0, 5]                      zoom: [0, 30]
      panel: 240 px                     panel: 180 px
      own selection                     own selection
```

### HTML and WebGL

Both renderers receive common logical dimensions:

```ts
interface TimelineViewportSize {
  width: number;
  height: number;
  devicePixelRatio: number;
}
```

In HTML, the root element fills 100% of the internal surface. WebGL distinguishes
CSS size from framebuffer size:

```ts
canvas.style.width = `${width}px`;
canvas.style.height = `${height}px`;

const pixelRatio = Math.min(window.devicePixelRatio, 2);
canvas.width = Math.round(width * pixelRatio);
canvas.height = Math.round(height * pixelRatio);
```

Pixel ratio does not alter thresholds, which are always expressed in CSS pixels.

### Shadow DOM

Shadow DOM isolates the timeline's DOM tree and internal styles from host
application styles.

Advantages:

- Prevents interference from resets and global CSS selectors.
- Keeps internal styles from affecting the rest of the application.
- Makes the view easier to distribute as a reusable component.

Disadvantages:

- Theming must use CSS custom properties or `::part`.
- External popovers, portals and menus need more coordination.
- Events are retargeted when crossing the shadow-tree boundary.
- Can complicate debugging, tests and libraries expecting to use `document`.
- Adds less value to a renderer composed mainly of a WebGL canvas.

Initial decision:

```ts
shadowDom: false;
```

The implementation will use `.k411-timeline-*` prefixed classes, a local reset
and CSS custom properties. A future `shadowDom: 'open'` option can be added
without changing the model or logic.

### View events

```ts
interface ViewEventEnvelope<Type extends string> {
  readonly type: Type;
  readonly timelineId: string;
  readonly viewId: string;
  readonly timestamp: number;
}

interface ViewResizeEvent extends ViewEventEnvelope<"view:resize"> {
  readonly width: number;
  readonly height: number;
  readonly devicePixelRatio: number;
  readonly overflowX: boolean;
  readonly overflowY: boolean;
}

interface ViewportChangeEvent extends ViewEventEnvelope<"viewport:change"> {
  readonly reason: "resize" | "zoom" | "pan" | "programmatic";
  readonly visibleRange: readonly [number, number];
  readonly width: number;
  readonly height: number;
}

interface PanelResizeEvent extends ViewEventEnvelope<"panel:resize"> {
  readonly panel: "trackTree" | "graphEditor";
  readonly previousSize: number;
  readonly size: number;
}
```

`view:resize` describes the container's physical dimensions. `viewport:change`
describes visible time space. A resize may produce both events, but pan or zoom
produces only `viewport:change`.
