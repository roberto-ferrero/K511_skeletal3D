# Timeline 411: decisions, features and TODO

Last upstream update: 2026-08-21

> Historical upstream roadmap for the standalone Timeline 411 prototype.
> Checkboxes and test totals below record that milestone, rather than the current
> TMOG integration. See `docs/plans/411-timeline-junior-merge.md` at the repository
> root for the active integration, persistence and validation status. Quoted
> Spanish labels below identify the original UI; they are not untranslated prose.

## Purpose

This document preserves the evolution of Timeline 411. It separates established
choices, completed features, active work and remaining work needed to approach
the Theatre.js 0.7.2 sequence editor without coupling the core to HTML or WebGL.

## Established decisions

### General architecture

- The canonical animation state is the Theatre.js 0.7.2 `ProjectState`.
- `animation.json` must load through `getProject(id, {state})` without an adapter.
- The editor's visual state is never mixed into `ProjectState`.
- Data, evaluation, playback, editing and rendering are separate layers.
- The current interface uses HTML, CSS and SVG; WebGL remains inactive.
- The GUI mounts in a dedicated container, fills 100% and retains a minimum
  surface of `640 × 240 px`, with scrolling below that size.
- When layers exceed the available height, the lanes area provides the only
  vertical scrollbar and synchronizes the property tree with its `scrollTop`.
- Shadow DOM remains disabled.

### Object and track API decisions

1. The canonical API uses `createTimeline().composition().object()` and exposes
   `sheet()` as a familiar Theatre.js alias.
2. Theatre.js 0.7.2 property types are supported: shorthand, `number`, `boolean`,
   `string`, `stringLiteral`, `compound`, `rgba`, `image` and `file`, together with
   custom interpolators wherever Theatre supports them.
3. Multiple sheets/compositions are supported. Sheet instances with independent
   playheads are deferred to the full playback phase.
4. Public editing uses `timeline.editor.transaction()` with `set`, `unset`,
   `sequence` and `unsequence`. `TimelineStore` remains an internal or low-level API.
5. Compatibility with `new Timeline411(state)`, `timeline.player`, `bindObject()`
   and the existing HTML GUI is retained.
6. `detachObject()` disconnects a handle without deleting animation;
   `editor.forgetObject()` removes overrides and tracks in an undoable transaction.

### Property catalog decisions

1. The `+` button appears on the row of an object with a registered catalog and
   opens a picker of properties that are not yet active.
2. The core does not import Three.js or use `instanceof Mesh`. The host
   application registers descriptors through `registerTimelineObjectPropertyCatalog()`.
3. The catalog declares the object type, category, label, property path and an
   optional reader for the current value in the host object.
4. Available, active and sequenced properties are distinct states. The picker
   shows only available properties.
5. Activating a property creates a static override with the value read at that
   moment. A compound prop such as `position` activates its `x`, `y` and `z`
   leaves in a single transaction.
6. The operation participates in undo/redo. Undo removes the new layers and
   restores the binding's initial value.
7. The catalog, its categories and read callbacks are runtime metadata: they
   are never serialized into `animation.json`.
8. The resulting static overrides do belong to `ProjectState` and remain directly
   compatible with Theatre.js 0.7.2, provided the application declares the same
   prop schema when loading them.
9. The initial `Torus Knot` catalog exposes `position`, `rotation`, `scale`,
   `visible`, `material.opacity` and `wireframe`. Already active properties such
   as `rotation` and `wireframe` are not duplicated.
10. `material.opacity` is shown as `Opacidad (alpha)` and the binding also
    synchronizes `material.transparent`.
11. Timeline 411 and Theatre.js mode declare the same property paths for the
    torus, so the JSON requires no adaptation.
12. The contract is reusable for cameras, lights and other hosts; their specific
    catalogs will be implemented incrementally.
13. While the picker is open, `+` becomes `×`. That button, `Escape` or an outside
    click closes it without selecting. Cancellation changes neither document,
    history, selection nor playhead; `×` and `Escape` return focus to the button.
14. Each active catalog root shows a `−` button. For a compound, it appears on
    the root group and removes all leaf props together; it is not repeated on
    `x`, `y`, `z` or other descendants.
15. A property without keyframes is removed immediately. If it has keyframes,
    the GUI asks for confirmation before deleting its complete tracks.
16. `deactivate()` unsequences and removes overrides in one transaction.
    Undo/redo restores or removes the entire state again.
17. Removing a property clears affected keyframes from selection and makes the
    entry available again in the `+` picker. The result remains a `ProjectState`
    compatible with Theatre.js 0.7.2.

### Layer value decisions

1. Every primitive property shows its evaluated value on the right of its layer.
2. An interpolated value is displayed as read-only.
3. A value is editable as a keyframe only when the playhead coincides with it.
4. Selecting, creating or dragging a keyframe also moves the playhead.
5. Properties without a track are editable and update their static override.
6. `Enter` and blur confirm the change; `Escape` cancels it.
7. Numbers display up to three decimal places without rounding the stored value,
   unless the user explicitly confirms a new value.
8. Every static numeric property shows a `↔` scrubber to the left of its editor
   that changes the value by horizontal dragging.
9. On an animated property, the scrubber appears only if the keyframe at the
   playhead is exactly the sole selection. It is hidden with no selection,
   multiple selection and during interpolation.
10. Sensitivity first uses `nudgeMultiplier`; if absent but `range` exists, it
    uses `span / 200`; the fallback is 1% of the initial magnitude, with a minimum
    of `0.01` per pixel.
11. `Shift` applies fine precision `×0.1`; `Ctrl` or `Cmd` applies a coarse `×10`
    increment. If both are pressed, fine mode takes precedence.
12. The result is clamped to the configured `range`. The model rejects a
    non-finite, zero or negative `nudgeMultiplier`.
13. Each drag is a single `preview/commit` gesture: it updates the model and its
    bindings live, creates at most one undo entry on release and restores the
    initial state without history on `Escape` or `pointercancel`.
14. The scrubber does not move the playhead or alter selection. Its calculation
    lives in a renderer-neutral module reusable by the future WebGL view and
    adds no fields to the Theatre.js-compatible JSON.

### Time viewport decisions

1. The view starts in `fit` mode, showing `0` through the end of the content
   without additional margin.
2. After the first zoom or pan it switches to `manual`; resizing retains its
   center and time range.
3. `Ctrl/Cmd + wheel` applies focal zoom around the cursor.
4. Horizontal trackpad movement and `Shift + wheel` pan horizontally.
5. `Space + drag` and the middle button allow viewport dragging.
6. The content end is `max(duration, last keyframe position)`. If there are no
   keyframes, duration is used.
7. Maximum zoom-out shows `[0, contentEnd × 1.5]`: content fills the first `2/3`
   of the width and the final third is a right margin.
8. Zooming out beyond fit keeps the start anchored at `0`. This margin is only
   visual: it does not extend duration, playback or editing bounds.
9. The minimum zoom range is `max(2 frames, 0.05 seconds)`.
10. `F` and double-clicking the ruler restore `fit` mode without margin, even
    from maximum zoom-out.
11. HTML uses its native scrollbar, synchronized with renderer-independent
    viewport state.
12. The viewport is retained in memory per view until the sidecar is implemented
    and is never included in `animation.json`.

### Vertical scrolling decisions

1. The toolbar remains outside vertical scrolling.
2. The `Objetos y propiedades` header and ruler remain visible while scrolling layers.
3. The time area is the sole canonical source of `scrollTop`; the tree copies
   that exact value to keep rows and lanes aligned.
4. The vertical wheel over the tree scrolls the time area, allowing navigation
   from either panel.
5. Horizontal scrolling still affects only the time axis.
6. A rerender due to zoom, editing or configuration retains the vertical position
   as long as it remains valid for the new content height.
7. Scrolling is view state: it does not change selection, playhead, history or
   `animation.json`, and emits `viewport:change` with reason `scroll`.
8. This resolves normal layer overflow. Virtualizing very large sets remains
   a separate optimization.

### Collapsible tree decisions

1. Object and compound-group rows have an expansion button; leaf properties
   such as `wireframe` do not.
2. Collapsibility derives from the `TimelineRow` hierarchy, without hardcoding
   names such as `rotation`, `position` or XYZ components.
3. Collapsing an object hides all its descendant properties and lanes.
   Collapsing a group hides only that group's descendants.
4. The parent row remains visible and retains its aggregate keyframes.
5. Internal group state survives collapsing and reopening an object. For
   example, `rotation` remains collapsed if it was collapsed beforehand.
6. `TimelineRowExpansionState` and `filterVisibleTimelineRows()` are
   renderer-neutral; HTML only renders the button and resulting rows.
7. Each view has independent expansion state, initially only in memory.
   Persistence in `Timeline411EditorState` remains pending.
8. Collapsing rows does not modify the document, playhead, history or
   `animation.json`. It also does not remove selections of hidden keyframes.
9. The button exposes `aria-expanded`, retains focus after rerender and uses
   `▾` for expanded and `▸` for collapsed.
10. Object and compound-group rows show gray aggregate connectors calculated
    from all descendant tracks, whether collapsed or expanded.
11. The aggregate is the union of actually connected intervals: overlapping
    segments merge, but gaps between tracks remain. No nonexistent connection
    is drawn between two consecutive aggregate keyframes.
12. `collectRowConnectorIntervals()` performs this calculation outside the
    renderer. HTML lines are informational, do not participate in hit testing
    and add no state to the Theatre.js JSON.

### Duration editing decisions

1. Total duration is edited directly in the toolbar.
2. `Enter` and blur confirm; `Escape` restores the current duration.
3. Only finite numbers greater than zero are accepted.
4. The input does not show side controls for incrementing or decrementing.
5. The operation uses `timeline.editor.transaction()` and participates in undo/redo.
6. Three decimal places are displayed, but the entered precision is stored.
7. In `fit` mode, the viewport automatically adapts to the new duration.
8. Reducing duration does not delete keyframes: those outside the range remain
   in the model and become visible again if duration is extended.

### Keyframe time editing decisions

1. The toolbar has a contextual `KF seleccionado` block, separate from the basic
   block and playhead position field.
2. The `KF` field represents and changes the selected keyframe's time; selection
   remains active even when the playhead moves.
3. Entered time automatically snaps to the nearest frame using the sequence FPS,
   and the field displays that snapped result.
4. Only times whose snapped frame lies within `[0, duration]` are accepted;
   the value is not clamped and the sequence is not extended.
5. If another keyframe already occupies the same frame and track, the operation
   is rejected without replacing or deleting data.
6. `Enter` and blur confirm; `Escape` restores the current time.
7. The change uses `timeline.editor.transaction()`, participates in undo/redo
   and moves the playhead to the new time.
8. The contextual block disappears when selection is empty or the selected
   keyframe is deleted. Keyframe time never mirrors playhead position.

### Toolbar organization decisions

1. The always-visible basic block contains `Timeline 411`, Play/Pause, playhead
   position and total duration.
2. `Deshacer`, `Rehacer` and `JSON` form a right-aligned action group in that order.
3. Between them, a framed block appears only when exactly one keyframe is selected.
4. The contextual block shows `KF seleccionado`, its editable time and the
   outgoing segment's interpolation.
5. The interpolation picker always shows the effective state: a preset,
   `Curva importada` or `Sin segmento`.
6. `Curva importada` identifies custom handles from the JSON and allows editing
   them in a graphical cubic curve editor.
7. The last keyframe shows `Sin segmento`; the picker is disabled because there
   is no outgoing segment.
8. Multiple selection hides this block; only single-keyframe selection enables
   contextual time and interpolation editing.
9. Any new segment created without explicit handles or type uses `Linear`
   interpolation by default.
10. Imported curves remain untouched until the user explicitly chooses a preset
    to replace them.
11. The native selector is replaced by an accessible listbox showing the name,
    color and a sample SVG curve for each interpolation.
12. The agreed palette is: gray `Linear`, amber `Hold`, blue `Ease`, violet
    `Ease In`, turquoise `Ease Out`, magenta `Ease In Out` and coral
    `Curva importada`. `Sin segmento` is dark gray and draws no curve.
13. Color is not the only indicator: `Hold` uses a stepped sample and dashed
    line; `Curva importada` represents its actual handles with a dash-dot pattern.
14. Track connectors take the outgoing easing's color and pattern. Keyframes
    remain yellow and aggregate connectors remain gray.
15. The listbox opens by click, `Enter`, space or arrows; navigates with arrows
    and `Home`/`End`; and closes with `Escape`, `Tab` or an outside click.
16. `EasingVisualDescriptor` centralizes identifier, label, color, pattern and
    handles outside the renderer so HTML and WebGL share the same semantics.
17. Visual identity is derived state, configurable through CSS variables in HTML;
    it adds no data to `animation.json`.
18. `[Edit]` appears beside the picker for an imported curve. `Curva importada`
    remains available from any preset and creates a custom curve initially
    identical to `Ease In Out`.
19. The editor opens as a popover to the right of the picker; if space is
    insufficient, it moves left or below without changing the timeline layout.
20. The graph edits `x1`, `y1`, `x2`, `y2` with two handles. X is restricted to
    `[0, 1]`; the canvas starts with vertical margin `[-1, 2]` and expands to
    represent imported values outside that range.
21. Numeric fields allow direct precision and negative Y values. Handles also
    support arrows and `Shift` for a tenfold increment.
22. Preview temporarily changes the document and bindings. `Aplicar` commits one
    undo entry; `Cancelar`, `Escape`, `X` or an outside click restores the
    previous document.
23. A custom curve keeps `type` omitted as in the original Theatre.js JSON;
    explicit presets use `type: "bezier"`. This distinguishes a custom curve
    identical to a preset without adding fields.

### Adding and removing keyframes from a property

1. Every primitive-property row shows a diamond: `◇` when there is no keyframe
   at the playhead and `◆` when one exists.
2. Pressing `◇` creates a keyframe at the playhead; pressing `◆` removes it.
3. Double-clicking the lane performs the same operation at the pointed time.
4. If a property has only a static override, the first addition creates the
   track and its first keyframe in one transaction.
5. An existing empty track also accepts additions. Without an explicit value,
   the property's evaluated value at that time is used.
6. Removing the last keyframe automatically unsequences the track and retains
   the evaluated value as a static override; this flow does not persist empty tracks.
7. Operations accept a typed property reference or a `PropertyAddress`, keeping
   the controller independent of the HTML view.
8. Time snaps to frames, is validated against duration and every action
   participates in undo/redo.

### Background deselection decisions

1. A single left-click on a lane or empty area of the time surface deselects
   the active keyframe.
2. Deselecting does not change playhead position.
3. Keyframes, ruler and playhead are not considered background.
4. Panning with space or the middle button, and dragging, do not deselect.
5. The operation clears highlighting, hides the contextual `KF` block and emits
   `selection:change`.
6. Deselection does not rebuild the surface, so it does not interfere with
   double-click keyframe creation.

### Multiple selection and group movement decisions

1. A single click replaces selection and leaves one active keyframe.
2. `Ctrl + click` on Windows/Linux and `Cmd + click` on macOS add or remove a
   keyframe from selection.
3. The last selected keyframe is primary and receives extra highlighting.
   The compatible `selection` field still represents this primary keyframe.
4. Selection is renderer-neutral state, separate from HTML, managed through
   `TimelineKeyframeSelection`.
5. Dragging any selected keyframe moves the entire group, preserving exactly
   the time distances between its members.
6. The shared delta is constrained by the start, end and first unselected
   keyframe in each track. At a collision the group stops one frame before it
   and never deforms.
7. Clicking without dragging a member of a multiple selection reduces selection
   to that keyframe. Dragging preserves the group.
8. `Delete` and `Backspace` remove all selected keyframes. If the batch empties a
   track, it is unsequenced and retains its evaluated value as a static override.
9. A multiple move or deletion creates one undo/redo entry.
10. The contextual `KF seleccionado` block remains hidden while more than one
    keyframe is selected.
11. `selection:change` retains `selection` as an alias for the primary item and
    adds `selections` with the full list in selection order.
12. Dragging at least `4 px` on the background creates a marquee. A plain drag
    replaces selection and `Shift + drag` adds results to the current group.
13. `collectKeyframesInMarquee()` receives time bounds and normalized row
    coordinates. It is renderer-neutral and returns only keyframes from actual
    tracks, excluding aggregate diamonds of objects and groups.
14. The rectangle works in any direction, uses each row's vertical center for
    hit testing and makes the last result primary.
15. `Escape` or `pointercancel` cancels the gesture without changing selection.
    Movement below the threshold retains click and double-click behavior.
16. Confirmation emits at most one `selection:change`; it does not move the
    playhead, create history or modify `animation.json`.
17. `Shift + click`, range selection, editable aggregate keyframes, duplication,
    clipboard and time scaling are deferred.

### Keyframe priority over the playhead

1. When a keyframe visually coincides with the playhead's vertical line, the
   keyframe takes priority in hit testing.
2. Interactive keyframes use `z-index: 10`, the top playhead handle uses
   `z-index: 9` and its visual line uses `z-index: 8`.
3. A keyframe uses the hand cursor (`pointer`), becoming `grabbing` while pressed;
   the horizontal cursor is reserved for the ruler and top playhead handle.
4. Dragging a keyframe updates the model with snapping, and the playhead follows
   throughout the gesture.
5. The vertical playhead line uses `pointer-events: none`: it cannot be
   manipulated from object and property rows.
6. Manual playhead movement starts only from the ruler or top handle, whose
   interactive area stays within the ruler.

## Completed features

### Model and compatibility

- [x] JSON model compatible with Theatre.js 0.7.2.
- [x] Validation of sheets, sequences, tracks, keyframes, handles and property paths.
- [x] Export of `animation.json` without visual state.
- [x] Test loading exported JSON directly into Theatre.js 0.7.2.
- [x] Revision ID history limited to 50 entries.

### Runtime

- [x] Track evaluation using binary search.
- [x] Bezier and Hold segments, and right-side disconnection.
- [x] Evaluation of static overrides and defaults.
- [x] Basic player with play, pause, seek and loop.
- [x] Decoupled bindings, including the Three.js torus.
- [x] Basic document, history and playback events.
- [x] Global event tracks grouped by family, with discrete cues emitted on crossing.

### Store and initial editing

- [x] Atomic transactions.
- [x] Temporary gestures with preview, commit and cancel.
- [x] Undo and redo.
- [x] Keyframe creation, modification, movement and deletion.
- [x] Linear, Hold, Ease, Ease In, Ease Out and Ease In Out presets.

### HTML/SVG GUI

- [x] Toolbar, property tree, ruler, grid, lanes and playhead.
- [x] Responsive layout and resizable track panel.
- [x] Single and multiple selection with a primary keyframe.
- [x] Keyframe marquee with replacement, addition using `Shift` and cancellation
      using `Escape`.
- [x] Playhead and keyframe dragging with frame snapping.
- [x] Double-click creation and deletion with `Delete`.
- [x] Manual export.
- [x] Evaluated value visible to the right of each primitive property.
- [x] Read-only interpolated value.
- [x] Inline keyframe value editing when it coincides with the playhead.
- [x] Inline static override editing.
- [x] Selecting or dragging a keyframe synchronizes the playhead.
- [x] Confirmation with `Enter`/blur, cancellation with `Escape` and undo/redo.
- [x] Numeric `↔` scrubber for static overrides and selected keyframes, with
      configurable sensitivity, modifiers, clamping, preview and one undo entry.
- [x] Renderer-neutral time viewport with visible range and fit/manual mode.
- [x] Focal zoom, pan, bounds and sequence fit.
- [x] Zoom-out up to `1.5 × contentEnd`, with content in `2/3` of the width,
      a visual right margin and fit without margin.
- [x] Native horizontal scrollbar synchronized with the viewport.
- [x] One synchronized vertical scrollbar for tree and lanes, with fixed toolbar,
      header and ruler.
- [x] Adaptive grid calculated only for the visible range.
- [x] Independent viewports for multiple views of the same timeline.
- [x] `viewport:change` event with range, zoom and reason.
- [x] Toolbar duration editor with validation, cancellation and undo/redo.
- [x] `KF` editor for selected keyframe time, with snapping, range and collision
      validation, playhead synchronization and undo/redo.
- [x] Toolbar split into basic block, keyframe context and right-aligned
      `Deshacer`/`Rehacer`/`JSON` actions.
- [x] Effective easing always visible with presets, `Curva importada` and
      `Sin segmento` for the last keyframe.
- [x] Visual easing code with palette, SVG samples, accessible listbox and
      colored connectors; dashed `Hold` and dash-dot imported curves.
- [x] Graphical cubic curve editor with two handles, numeric fields, negative
      margin, preview, apply/cancel and one undo entry.
- [x] `Curva importada` option available from presets using an `Ease In Out`
      baseline, and contextual `[Edit]` button for custom curves.
- [x] `Linear` as default easing for new segments, leaving imported curves
      unchanged until an explicit choice.
- [x] `◇/◆` diamond per property to add or remove a keyframe at the playhead.
- [x] Addition and removal by double-click on static, sequenced or empty lanes.
- [x] Automatic track creation and unsequencing after the final keyframe is
      removed, retaining the value as a static override.
- [x] Deselection by single-clicking the time background without moving the
      playhead or interfering with drag, pan or double-click.
- [x] Keyframe interaction priority over a coinciding playhead line, with
      distinct cursor and drag behavior.
- [x] Purely visual playhead line, with manipulation limited to ruler and top handle.
- [x] `Ctrl/Cmd + click` to toggle keyframes and single click to replace selection.
- [x] Group movement with stable internal distances and range/track collision bounds.
- [x] Multiple deletion with `Delete`/`Backspace` and one history entry.
- [x] Compatible `selection:change` event, with primary in `selection` and full
      group in `selections`.
- [x] Collapsible tree for objects and compound groups, with filtered lanes and
      independent nested state per view.
- [x] Gray aggregate connectors for objects and groups, with a renderer-neutral
      union of descendant intervals that preserves gaps.
- [x] `+` button and grouped picker to activate properties from an object row,
      without duplicating properties already in the timeline.
- [x] Picker cancellation using `×`, `Escape` or an outside click without changing
      the model or history.
- [x] Creation of simple or compound layers as static overrides in one undoable
      transaction.
- [x] `−` button to remove simple or compound properties, with confirmation if
      they contain keyframes, selection cleanup and undo/redo.
- [x] Global `Eventos` layer above objects, collapsible and summarizing descendant cues.
- [x] Creation, renaming and deletion of event families through the GUI; deleting
      families containing cues requires confirmation.
- [x] N cues per family through diamond or double-click, with movement and
      deletion that retain an empty family.
- [x] Contextual editing of each cue's optional label and JSON payload; cues show
      no interpolation because they are discrete points.
- [x] Typed `event:trigger` emission during playback, ordered by time and repeated
      per iteration; `seek()` does not fire events.
- [x] Adapter-free compatible persistence using a reserved Theatre.js object and
      tracks/string values valid in 0.7.2.

## Object and track API completed (2026-08-20)

- [x] `createTimeline()` with configuration and a valid empty document.
- [x] `composition()` and `sheet()` alias.
- [x] `TimelineObject`, prop schemas and typed references.
- [x] Shorthand and `number`, `boolean`, `string`, `stringLiteral`, `compound`,
      `rgba`, `image` and `file` types.
- [x] Custom interpolators for simple types.
- [x] `object.value`, `initialValue`, `onValuesChange()` and `bind()`.
- [x] Stable track and keyframe handles.
- [x] Public queries by composition, object and property.
- [x] `timeline.editor.transaction()` with atomic composition of operations.
- [x] `set`, `unset`, `sequence`, `unsequence` and `forgetObject`.
- [x] Keyframe creation, modification, deletion and interpolation through the editor.
- [x] Multiple compositions with independent playback per sheet.
- [x] Distinction between `detachObject()` and `forgetObject()`.
- [x] Wrappers compatible with the previous API.
- [x] Torus binding uses the new canonical API.
- [x] Contract tests for the new API and property types.
- [x] Test creating a document from scratch in Timeline 411 and loading it into
      Theatre.js 0.7.2 without an adapter.
- [x] Renderer-neutral catalog of available properties by object type.
- [x] `object:configuration` event to refresh views when a catalog or runtime
      schema changes.

At this upstream milestone the suite contained 84 tests. `npm test` and
`npm run build` completed successfully in the standalone project.

## TODO after the object and track API

### Full playback

- [ ] Ranges, rate, reverse, alternate and iteration count.
- [ ] Asynchronous playback result, stop and natural completion.
- [ ] RAF driver configurable through the facade.
- [ ] Frame-by-frame navigation and Focus Range playback.
- [ ] Audio clock and `attachAudio()`.

### Dope Sheet and viewport

- [x] Zoom, pan, visible range and horizontal scrollbar.
- [x] Synchronized vertical scrolling for layer overflow.
- [x] Collapsible tree and per-view row state in memory.
- [x] Editable duration and position indicators.
- [ ] Full Focus Range and outside curtains.
- [x] Grid fully adaptive to the visible range.

### Selection and interaction

- [x] Multiple selection and primary item.
- [x] Renderer-neutral marquee over actual keyframes.
- [ ] Range selection and editable aggregate keyframes.
- [x] Group movement preserving offsets, bounds and collisions.
- [ ] Duplication and frame nudging.
- [ ] Snapping to keyframes, playhead, markers and bounds.
- [ ] Context menus and complete keyboard mapping.

### Value and curve editing

- [x] Inline value editor for keyframes and static overrides.
- [x] Numeric value scrubbing with `nudgeMultiplier`, `range`, Shift and Ctrl/Cmd.
- [x] Inline keyframe time editor.
- [x] Popover Curve Editor with manual handles and `x1/y1/x2/y2` fields.
- [ ] Resizable Graph Editor.
- [ ] Scalar curves and representation of non-scalar values.
- [ ] Synchronized selection between Dope Sheet and Graph Editor.

### Property catalogs and host objects

- [x] Generic catalog contract, host reading and property activation.
- [x] HTML picker grouped by category and accessible `+` control.
- [x] Initial catalog integration for the `Mesh` used by `Torus Knot`.
- [ ] Specific catalogs for PerspectiveCamera, OrthographicCamera and lights.
- [x] Remove an active property and handle deletion of its tracks.
- [ ] Multiple materials and properties dependent on material subtype.

### Markers, visual state and persistence

- [ ] Create, move, rename and remove markers.
- [ ] Define and version `Timeline411EditorState`.
- [ ] Persist zoom, scroll, Focus Range, markers, panels and collapsed rows.
- [ ] Validated import of `animation.json`.

### Events and quality

- [x] Global event tracks, families, cues, payload and `event:trigger`.
- [ ] Policy for firing cues on `seek`, reverse playback and ranges.
- [ ] Import/edit malformed external event families.
- [ ] Complete the remaining event catalog in `timeline_api.md`.
- [ ] Change sets and public transaction rollback.
- [ ] Incremental projection and virtualization.
- [ ] Differential tests against Theatre.js.
- [ ] Real-browser E2E tests, accessibility and load tests.

### Renderers

- [ ] View factory and multiple simultaneous views.
- [ ] Shared interaction controller.
- [ ] Formal renderer-independent render model.
- [ ] Timeline 411 WebGL.

## Outside strict parity with the 0.7.2 timeline

- Multiuser collaboration.
- Custom event tracks.
- External interpolator plugins.
- Offline frame export.
- Audio waveform.
- Shadow DOM.
