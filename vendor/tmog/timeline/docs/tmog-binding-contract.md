# TMoG 3D binding contract — phases 3.1–3.5

Date: 2026-09-16. Functional decisions confirmed by the user.
Phase 3.2 connects the adapter to the viewport. Its validation record and
completion status are maintained in `../PLAN.md`. Updated on 2026-09-17 with
3.3 synchronization decisions, 3.4 initial keys, and 3.5 Inspector behavior.

Persistence status was reconciled on 2026-10-15: phases 4.1–4.2 now save and
load the adapter's snapshots explicitly. The phase-specific records below
retain their historical context. Player execution (#817) and Rules Engine
integration (#818) remain future work, outside MR !539.

## Confirmed scope

- **Local** position, rotation, and scale of `object3d` blocks.
- Each new level starts with an empty timeline. Select one or more objects in
  Scene and click **Add to Timeline**; the current control displays the selected
  object's name. Levels with saved snapshots load those snapshots.
- Pausing preserves the preview pose. Hiding Timeline, changing levels, or
  entering game mode pauses and restores the editor transform.
- Inspector and camera interaction preserve the evaluated pose. Showing Timeline
  applies its current instant. This 3.3 decision supersedes the restoration on
  interaction implemented in 3.2.
- Inspector locks only channels with keys beyond the initial one. With only an
  initial key, it edits that key at any instant. Channels without a track edit
  the base without copying animated values into that base.
- Activating position/rotation/scale captures local values in per-axis keys at
  frame 0, regardless of the cursor. That key cannot move or be deleted; its
  value is editable. Removing the channel deletes its entire track.
- The gizmo edits only an existing key at the current time, including the
  initial key. This replaces the 3.3 exception for static values. Locking is
  calculated per channel, including gestures affecting several channels and
  multiple selections.
- Each gesture requires one history destination: Timeline or editor.
  Play locks gizmos for controlled objects. One gesture equals one Undo.
- Deleting an object preserves its tracks as a **missing object**.
  Duplicating it does not automatically give the new object its animation.
- Editor preview only: physics, scripts, events sent to the game, and animation
  execution in game mode belong to later phases.
- Cameras, lights, text, materials, and properties other than these transforms
  are outside the first binding's scope.
- Phases 3.1–3.5 originally kept edits only for the editor visit. Phases 4.1–4.2
  now persist them through explicit Save; saved data survives reloads. Pending
  changes receive Save / Discard / Cancel during application navigation and
  the native browser warning on close/reload.

## Identity and format

Complete identity is `(project.id, page.client_id, block.client_id)`.
The session maintains one 411 instance per project and page; the composition
uses the page identifier, and the 411 object uses `block.client_id`.
`block.name` is used only as a visible label.

```ts
// Adapter contract example, not the backend persistence envelope.
{
  projectId: "project-id",
  pageId: "page-client-id",
  blockId: "block-client-id", // stable 411 objectKey
  initialTransform: {
    position: { x: 10, y: 20, z: 30 },
    rotation: { x: 0, y: 0, z: 90 },
    scale: { x: 1, y: 1, z: 1 }
  }
}
```

Renaming updates the label and preserves `objectKey` and keyframes. Do not look
up objects by name or use an `Object3D`'s ephemeral UUID. Two blocks with the
same name remain distinct. The 411 view accepts `getObjectLabel` and
`refreshLabels()` to present names without changing track identity.

The frontend retains initial values and bindings alongside the 411 document.
Saving only tracks is insufficient: defaults declared through the object API
must be reconstructible. The implemented snapshot envelope contains
`formatVersion`, `projectId`, `pageClientId`, `bindings` (type and transform
defaults), and `document`. `TimelineLevel.snapshot()` and
`parseTimelineSnapshot()` implement this boundary; the independent core has no
knowledge of React, HTTP, or project persistence.

## Transforms

| Property      | Contract                                                                                       |
| ------------- | ---------------------------------------------------------------------------------------------- |
| Position      | `x`, `y`, `z`, in the same scene units as the editor                                           |
| Rotation      | Euler XYZ degrees, matching Inspector; converted to radians when composing the Three.js matrix |
| Scale         | `x`, `y`, `z` factors; 1 represents the original size                                          |
| Space         | Local relative to the parent; the hierarchy produces the world transform                       |
| Interpolation | 411 numeric interpolation per channel; not quaternion interpolation                            |

The source is `block.metadata.matrix`. Preview applies values to the rendered
transform root without writing `metadata.matrix`, issuing `EditBlock`, adding
graph history, or sending per-frame socket operations. Restoration returns to
the editor's base matrix.

The adapter requires a finite, invertible initial matrix and checks its
reconstruction as translation/rotation/scale. It rejects shear, perspective,
and degenerate scales with a warning. It does not solve Euler continuity at
every orientation; interpolation remains numeric per channel.

## Lifecycle and coordination

1. **Add:** check that the selection belongs to the active level and is
   `object3d`; capture initial transforms and declare the 411 object.
   Adding an already registered object again does not duplicate its tracks.
2. **Preview:** resolve rendered roots by ID and apply only supported
   properties. Never replace the scene or create another renderer.
3. **Pause:** stop the clock and retain the pose until another action.
4. **Restore:** pause and restore roots before hiding, changing levels, or
   leaving the editor; showing Timeline again reapplies its time.
5. **Graph change:** update defaults when a matrix is edited; disconnect a
   deleted object without deleting its tracks. Restoration must not overwrite
   a later Inspector edit or remote update.
6. **Unmount:** release listeners, bindings, and Three.js references. A binding
   from another page must not continue receiving values.

The adapter does not execute physics or scripts. Play project navigates to
another route (`/projects/:id/play`), so editor-session cleanup also defines
the boundary between this preview and runtime.

## UI/UX planned for 3.2 (historical)

Surface: the existing editor's Timeline tab.

```text
[Behaviors] [Timeline]
Level animation · Temporary changes
[Add to Timeline]
-----------------------------------------
Objects and properties | Tracks and keyframes
Coin                   | position / rotation / scale
```

| State                   | Behavior                                                                      |
| ----------------------- | ----------------------------------------------------------------------------- |
| No tracks               | Indicate that objects should be selected in Scene to add them                 |
| No compatible selection | Disable Add                                                                   |
| With objects            | Visible name, stable identity, and native 411 controls                        |
| Missing object          | Keep tracks and indicate absence; do not apply values to another object       |
| Loading/error           | Preserve the container's existing states                                      |
| Access                  | Respect existing editor access; do not create a save permission in this phase |

Design System: `Button` for Add, `Text` for guidance, and `Alert` for
incompatibilities. Dockview and the existing 411 HTML/SVG view continue to
manage the tab, tracks, and keyframes. New container strings must be in ES/EN.
The later explicit-save plan replaces the temporary-change guidance and adds
Save after JSON, contextual Add in the object list, and the leave dialog.

## Technical prototype and implementation points

The prototype is in the frontend adapter:
`src/features/game-editor/components/TimelinePanel/blockTransformBinding.ts`.
Its tests use a block with TMoG's real structure and a real Three.js `Group`,
with `matrixAutoUpdate=false` and a transformed parent.

They check interpolation, degrees/radians, local space, exact restoration,
unchanged block data, identity after renaming, page isolation, and subscription
cleanup. They do not mount the React Three Fiber viewport: interaction testing
inside the editor was scheduled for 3.2.

Evidence from inspected code (paths relative to `tmog-frontend-react`):

- `src/shared/types/pageGraph.ts`: project, page, and block IDs; local matrix.
- `src/shared/utils/math.ts`: Inspector's degree and Euler convention.
- `src/features/game-editor/components/Viewport/SceneObject.tsx`: roots with
  manual matrices, PivotControls branches, and keyboard gizmo; recursive children.
- `src/features/game-editor/stores/useGameEditorStore/index.ts`: `applyOperation`
  writes the graph and socket; do not use it for preview values.
- `src/features/game-editor/components/Viewport/ViewportToolbar.tsx`: leaving
  for game mode through navigation.

**Verified caution:** the installed PivotControls version captures its world
matrix before invoking `onDragStart`. Restoring the pose only in that callback
is too late. Phase 3.2 must intercept before the gesture starts or use a
transform root whose coordination has been tested. Merely assigning `position`
to an arbitrary mesh is insufficient: manual matrices, multiple selections,
gizmos, and hierarchies must remain coherent.

## 3.2 validation

- Add two real objects, create keyframes, and observe position/rotation/scale.
- Pause, hide Timeline, change levels, and enter game mode.
- Edit with Inspector, the mouse gizmo, and shortcuts; check for jumps or
  transform changes caused by an outdated preview base.
- Rename, delete/undo, and duplicate; verify identity and missing objects.
- Check two levels, parent/child objects, and absence of per-frame operations.
- Run targeted tests and compare TypeScript diagnostics again if the
  repository's global correction remains pending.

## Adapter implementation in 3.2 (historical record)

- `TimelineLevel` declares objects by ID and registers the three property-group
  catalogs. The native **+** button activates each group with its graph values.
  Evaluated matrices stay outside the graph.
- `TimelineSession` retains documents per project/level during the visit.
  Context hooks deliver transient poses to `SceneObject`.
- Preview shows the real meshes of a multiple selection and hides their editing
  clones to avoid a duplicate pose.
- `TimelineViewportGuard` restores during native capture and forces React Three
  Fiber and `matrixWorld` to update before the gizmo event.
  `TimelineInteractionBoundary` does the equivalent in Inspector and the viewport
  toolbar. Transform shortcuts also end preview.
- Pages uses React Router navigation. The editor waits for data corresponding
  to the requested level and reinitializes the graph while preserving the
  session and socket. Responses from earlier navigation are discarded. This
  adaptation was necessary because the previous full reload destroyed in-memory
  timelines.
- The 3.1 prototype remains a technical test and shares conversions with the
  active adapter; it does not create a second binding on the viewport.

## Adapter synchronization in 3.3

- `TimelineLevel.channel` checks overrides/tracks by sheet, ID, and axis. A key
  matches the time when the difference is less than `1e-6`, as in the 411 view;
  it does not compare the rounded number displayed on screen.
- `TimelineSession.beginEdit` captures a starting pose and validates all
  channels. A 411 gesture previews keys and commits one history entry.
  It does not use `editor.transaction.set` auto-keying.
- Free channels use transient poses and one editor operation on commit. Only
  those channels are copied to the base. No frame generates a network operation.
  A selection with mixed destinations is blocked as a whole.
- `gizmoSnapshot` captures local, world, and parent matrices before dragging.
  For parent/child selection, only the selected roots are transformed.
  Coupled channels, including Euler rotations, are checked; a combination
  producing shear is inactive. `keyboardChannels` accounts for shortcuts using
  parent axes while pivots use object axes.
- `TimelineGizmo` separates Drei families/axes so each control can be dimmed and
  have its raycast removed when locked. Real objects remain visible during
  multiple selection; no second animated pose is created with clones.
- Inspector reads 411's numeric values for active channels (preserving degrees
  and complete turns). Free fields read the base or drag draft. `Vec3Input`
  uses the DS `NumberInput` with per-axis disabled state and ES/EN explanations.
  Buffers never accidentally save an animated value.
- The old restoration boundaries only cancel unfinished gestures; camera
  navigation does not restore. Escape, blur, pointercancel, time changes,
  hiding Timeline, and leaving the editor cancel without committing.

  3.3 checks and results: `../PLAN.md`. Persistence was outside this phase's
  original contract and is now supplied by phases 4.1–4.2. Game execution remains
  outside this adapter contract.

## Mandatory initial key in 3.4

`TimelineLevel` enables `initialKeyframe` in the catalog. Activation creates
keys for all axes in one transaction and captures the editor's local transform.
Each key has `initial: true` in the JSON document; the core and view protect
its time and existence. Its value and interpolation are editable. A single key
holds its value throughout the duration, but the gizmo can edit it only at
frame 0. Adding a later key enables that new instant.

Dragging a mixed selection moves only ordinary keys; Delete preserves initial
keys. The time field and remove-key diamond are disabled for initial keys,
with an accessible explanation. Undo/Redo for activation, editing, and channel
removal preserves the protection. Event tracks do not create automatic events
at zero. There is no migration or adaptation of earlier timelines.

## Inspector editing in 3.5

Inspector policy is separate from gizmo policy: without a track, edit the base;
with only an initial key, edit that key; with later keys, dim and disable the
field. X/Y/Z are resolved independently, even in the same group. The gizmo
retains its requirement to be on a key.

`TimelineLevel.inspectorInitialKey` locates the editable key, and
`TimelineSession.setInspectorInitialValue` revalidates its identity and that it
is still the only key before writing. Inspector keeps a numeric draft separate
from base buffers and commits on Enter/blur in a Timeline transaction. If the
page or object changes, or that destination disappears, the draft is discarded.
The cursor does not move; the base pose is preserved and no graph operations
are sent to the server. Removing the last later key re-enables the channel;
Undo/Redo updates values and locks. Hiding Timeline frees fields to edit the
base, as in earlier phases. Confirmed key edits can subsequently be persisted
through the explicit snapshot Save action.
