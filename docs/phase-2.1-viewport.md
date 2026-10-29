# Phase 2.1: scene viewport and interaction

## Scope and status

Phase 2.1 is implemented. The laboratory now renders authored scene instances
with Three.js and connects selection, visibility, local transform gizmos, numeric
editing, and history. Phase 2 as a whole remains open: asset creation and GLB
import belong to 2.2, placement/resource-sharing workflows to 2.3, and the full
import acceptance scenario to 2.4.

Use **Load example scene** in an empty project to try two instances of the same
sample tower assembly. Loading is one undoable command, is available only in an
empty project, and never replaces existing assets. The definitions are fixtures;
the button is not a general primitive-authoring or asset-import workflow.

## Renderer boundary

`@k511/three` now provides:

- `SceneGraph`: placement roots, nested asset content, stable target lookup,
  visible bounds, ray picking, incremental placement updates, and disposal.
- `SceneViewport`: WebGL renderer, perspective camera, OrbitControls,
  TransformControls, selection bounds, resize handling, and input lifecycle.
- Transform conversion and camera framing helpers.

Each scene instance has its own placement Group. Its referenced definition is
rendered below an identity content Group. Scene-instance parents and assembly
node parents preserve their local hierarchy. Nested asset placement is applied
exactly once. The adapter supports primitive mesh definitions already present
in a document; the UI to create them is phase 2.2.

Lookup keys combine the scene instance ID and the existing domain TargetAddress.
A node address resolves its placement; a root address with an occurrence path
resolves the referenced occurrence placement. Repeated references therefore
remain distinct after rename/reorder. Picking identifies the nested occurrence
and selects its owning scene instance in this phase. Bone/control editing and
selecting asset-definition parts are later authoring surfaces.

Placement transforms, names and visibility update existing render objects during
a gesture. Definition/topology changes rebuild owned content. Each render mesh
currently owns its geometry and material; replacing/unmounting content disposes
both. Geometry sharing/import lifetime policies are still phase 2.3 work.

Resource-backed meshes use an explicit wireframe placeholder. Textures, asset
overrides and rig evaluation are not silently represented as implemented: the
lab shows a partial-rendering notice for those documents. Rigs and bone/control
rendering are phase 4 work.

## Interaction and history

- Drag empty space to orbit, right-drag to pan, and use the wheel to zoom.
- Click a rendered mesh or a hierarchy row to select a placed instance.
- Move/Rotate/Scale buttons, or W/E/R outside text fields, select the gizmo mode.
- **Frame selection** / F and **Frame all** change camera state only.
- Hide/Show changes the instance's local visibility through a document command.
  Hidden ancestors exclude descendants from drawing, picking, and visible bounds.
- The inspector edits local position, XYZ Euler rotation in degrees, and scale.
  The document continues to store normalized quaternions.
- A completed gizmo drag or numeric field edit creates one undo entry. Enter
  or leaving the field commits numeric input; Escape restores the entire
  gesture baseline. Invalid input does not corrupt the authored document.
- Escape, pointer cancellation, lost capture, window blur, document hiding,
  context loss, and viewport unmount cancel an active viewport manipulation.
  Its eventual pointer-up cannot create a new commit.
- Ctrl/Cmd+Z and Ctrl/Cmd+Shift+Z operate outside text fields. Native text editing
  retains its own keyboard behavior.

Gizmos use local axes. Three.js cannot reliably manipulate children through
non-uniform or reflected parent scale without shear ambiguity, so the adapter
disables the gizmo in that case and shows an explanation. Numeric local editing
remains available, subject to domain validation. The existing positive uniform
scale requirement for rig ancestry still applies.

## Lifecycle and failure behavior

Rendering is requested when state, controls, or size changes; the viewport does
not add an always-running animation loop. Camera and selection helpers never
enter the serialized project or undo history. The existing two Timeline411
calibration players remain independent demonstrations and do not animate the
authored scene in this phase.

Unmount cancels the current manipulation, removes input listeners, disconnects
resize observation, disposes controls and geometry/materials, cancels scheduled
frames, and releases the renderer. Context failure preserves the document and
keeps numeric editing available, with a localized Retry viewport action.

The runtime accepts renderer/control factories for host integration and
GPU-independent tests. Runtime tests use the actual Three.js OrbitControls and
TransformControls, including their ray-plane interaction and gesture events.
Only WebGL drawing and JSDOM's missing pointer-capture API are replaced.

## Verification — 2026-10-28

- `pnpm run typecheck`: workspace and core-only/no-DOM compilation pass.
- `pnpm run lint`: ESLint and core import-boundary checks pass.
- `pnpm run test`: **54 tests in 7 files** pass. This includes the 32 phase 1
  tests plus 22 tests covering scene mapping, picking/visibility, framing,
  resource disposal, numeric editing, and real control gesture integration.
- All three gizmo modes are checked for cancel, late pointer-up, one-step undo,
  and clean continuation after cancellation.
- Pointer cancellation, lost capture, context loss and unmount are checked.
- `pnpm run build`: production build passes. The existing large-chunk warning
  remains; this phase makes no bundle-size or frame-rate acceptance claim.
- `pnpm run format:check` and Git whitespace checks pass.
- Browser verification: actual mesh picking, a translation drag followed by a
  single undo, numeric Escape cancellation, visibility, orbit/zoom, framing,
  and rotation gizmo display. A separate test session was used for the final
  checks while the original tab remained available.

See the [phase plan](plans/2026-10-28-3d-editor-lab/plan.md) and
[viewport screenshot](evidence/phase-2.1/viewport.png).
