# GUI refinement: library and contextual workspace

Implemented on 2026-10-29. See the [numbered plan](plans/2026-10-29-editor-gui/plan.md).

## 1. Library interactions

The library has a fixed 3D preview and its own scrollable tree. A single click
previews an asset without changing the scene selection. Mesh, assembly, rig and
folder rows have distinct icons. The preview can orbit independently.

Double-click an asset (or press Enter on its row) to edit its definition without
scene context. Drag an asset into the viewport to create a linked instance.
Placement uses the active space's local Y=0 plane, including rotated/translated
contextual editing spaces. **Place selected** remains available from the keyboard;
in scene mode it opens the named-placement dialog at the origin.

Select a folder and choose **New folder** to create a subfolder. **Rename** edits
the selected folder or asset name. Drag folders or assets onto a folder to move
them, or onto the **Library** header to move them to the root. Folders have stable
IDs; organization is independent of scene hierarchy and asset references.
Invalid cycles, duplicate sibling folder names and missing references are rejected
atomically. Folder changes use project undo/redo, available when back in the scene.

The optional serialized `library` field contains `folders` and `assetFolders`.
Existing documents without it remain valid. Renaming an asset publishes a revision
through the existing publication command and preserves instance names and overrides.
Primitive creation and GLB import retain their initial scene placement behavior.

## 2. Editing in one workspace

Library, hierarchy, viewport, inspector and the existing timeline area retain
their positions. The viewport header shows the hierarchy path on the left and
transform/framing tools on the right. Long paths scroll horizontally.

- Single click in the scene selects an instance.
- Double click in the viewport or hierarchy opens its shared asset in context.
- Double click a child assembly to descend into that occurrence.
- Click an ancestor breadcrumb to return to that level.
- Scene/Back to scene exits editing and restores the outer instance selection.

The active asset's children are selectable and editable. Surrounding scene objects
and siblings from enclosing assemblies are veiled and excluded from picking.
The adapter retains the active occurrence's world matrix; authored transforms
remain local and serializable. Context materials are private render copies, and
context changes acquire replacement resource leases before releasing the old layer.

Library entry starts with an independently framed isolated view. Contextual
navigation preserves the camera. A new draft viewport restores selection and
the active transform tool even if the selected child ID has not changed.
The obsolete full-screen asset draft component has been removed. The separate
new-assembly composition dialog continues to serve creation workflows.

## 3. Publication and safeguards

Asset editing changes the shared definition. Instance-specific overrides remain
owned by their instances; they are not copied into the draft. Save publishes one
validated revision and uses the existing dependent-instance update and conflict
reconciliation rules. The status and inspector show dirty state, revision and
affected definitions/instances.

Save/Discard/Cancel protects leaving or switching levels. Pending numeric edits
must be applied or cancelled first. Local draft undo/redo remains separate from
project publication history. Dropping a library asset into an assembly adds a
draft child; adding itself or a transitive ancestor is rejected. Mesh definitions
cannot contain child instances.

This refinement retains session-only storage. Rig authoring, IK and animation
editing remain in subsequent phases. Non-uniform/reflected context scale disables
the transform gizmo; local numeric editing remains available. Unsupported rig or
texture features retain the existing rendering notice. WebGL failure retains
tree/inspector authoring and retry.

## 4. Verification

- [x] **4.1** Domain tests: serialization, folder rename/move, undo, invalid hierarchy
      rejection, and asset rename with stable instance references.
- [x] **4.2** Three.js tests: nested world matrices, private ghost materials,
      exclusion from picking, contextual placement plane and missing contexts.
- [x] **4.3** Component tests: independent preview selection, folder interaction,
      unchanged panel layout, nested Save/Cancel navigation, cycle rejection,
      metadata history during child insertion and viewport lifecycle.
- [x] **4.4** Full regression suite: 168 tests across 22 files passed, including
      GLB ownership, publication conflicts, overrides and transform cancellation.
- [x] **4.5** Typecheck (including DOM-free core), lint/boundaries, production build,
      formatting and whitespace checks.
- [x] **4.6** Browser: folder create/rename/reparent, preview, native drag placement,
      double-click entry, ghost picking exclusion, nested context, protected Save and
      breadcrumb return. Fresh-session console checked after final smoke verification.

The production build succeeds with the existing large-bundle warning (main JS
about 2.58 MB before gzip); code splitting remains a separate optimization.

Browser evidence:

![Library and preview](evidence/gui-refinement/library.png)

![Context editing](evidence/gui-refinement/context.png)

![Nested context with veiled siblings](evidence/gui-refinement/nested-context.png)

The main phase **3.4** remains open as the consolidated assembly acceptance checkpoint.

## 5. Asset type and conversion

The shared asset inspector identifies MeshObject, Assembly3D or RiggedAssembly3D
in both isolated and contextual editing. A rigged assembly remains an assembly
with an optional Rig component, not a separate serialized asset kind.

**Available now:** select a mesh instance in the scene and choose Group selection
(even for one object). Creating the composition produces a new Assembly3D whose
child references the mesh asset, replaces the selected instance and preserves its
appearance. Other instances continue to reference the original mesh. Imported GLB
instances also offer Convert GLB parts for a composition with individually editable
source mesh parts. Both workflows support undo.

**Proposed, not implemented:** Convert to Assembly3D would migrate the original
asset in one undoable command. Keep its public ID/name/library location, create a
new MeshObject definition for its original geometry and materials, and reference
that mesh as an identity-transformed child. Increment the revision and update all
linked occurrences, remapping existing property addresses/overrides through that
child. Validate the entire dependency graph before publishing. Normal draft Save
currently forbids changing asset kind; conversion requires its own domain command.
A general Assembly3D-to-MeshObject conversion would require explicit flattening
and handling of rig/animation/child semantics, so it should not be a simple selector.

### 5.1 Follow-up verification

The primitive modal keeps the same 440 px outer width. Its 406 px form now has
406 px scroll width (previously 474 px), with all inputs and actions visible and
no horizontal scrollbar. Verified creation, isolated MeshObject editing and
contextual Assembly3D editing in the browser, including EN/ES labels.

All 16 targeted library/draft/workspace tests passed. Typecheck, lint/domain
boundaries, production build and formatting passed. The existing bundle-size
warning remains unchanged. Browser console contained no warnings or errors.

![Primitive dialog without clipping](evidence/gui-refinement/primitive-dialog-fixed.png)

![Asset type in the contextual inspector](evidence/gui-refinement/asset-type-inspector.png)

## 6. Provisional controls and adjustable panels

All lab-only buttons use ProvisionalButton, a small wrapper around the existing
TMOG Button with its purple accent variant, a localized provisional tooltip and
an accessible description. This currently covers Load example scene and the six
playback/seek/reset buttons in the two calibration players. Future temporary lab
actions should use the same wrapper.

Load example scene sits immediately beside the Editor Lab title. It retains its
empty-project guard and creates the sample as one undoable command. It disappears
after the project contains assets/instances.

The library and hierarchy share a draggable horizontal divider. Arrow Up/Down
adjusts it; Home/End reach its bounds. Escape cancels an active drag. Each pane
keeps its own scrolling, and the preview becomes compact when the library is
short. The split survives asset editing transitions within the current session
and never enters document history. See the [VerticalSplit contract](components/vertical-split.md).

### 6.1 Purpose of the current Timeline panel

The bottom panel is a temporary Timeline411 integration diagnostic. Probe A and
Probe B exercise independent players, playback, seeking, time evaluation and
interpolation. They do not animate scene instances, edit asset clips or represent
the selected asset's timeline. The heading, description and purple controls now
make that scope explicit in English and Spanish.

The animation phase will introduce the real per-asset clip/keyframe editor.
The current probes remain visible for laboratory verification until that work
replaces or moves them into a dedicated diagnostics view.

### 6.2 Verification

The 13 focused component tests passed, including sample loading/undo, independent
probe behavior, provisional labels, pointer/keyboard resizing and preserved layout
across asset editing. The full regression suite passed: 170 tests / 23 files.
Typecheck, lint/domain boundaries and the production build passed. The existing
bundle-size warning remains.

Browser checks confirmed the purple header action, sample loading, divider drag,
compact library scrolling, keyboard resizing, preserved sizing in contextual
editing and independent seeking in Probe A while Probe B remains at zero.
The verification session had no browser warnings or errors.

![Provisional sample loader in the header](evidence/gui-refinement/provisional-header.png)

![Resized library and hierarchy](evidence/gui-refinement/resizable-panels.png)

![Provisional Timeline diagnostics](evidence/gui-refinement/provisional-timeline.png)

## 7. Uniform panel headers

Library, hierarchy, viewport, inspector, Timeline, probe cards and assembly-composer
panels now use the shared [PanelHeader](components/panel-header.md). Every title
sits at the top on the same subtle blue strip, with white text in the current font.
Scene hierarchy places its New assembly / Group selection controls below that
strip. The viewport retains its breadcrumbs and right-aligned tools below its title.

Panel bodies own their padding and scrolling, keeping headers visible during
internal scrolling. The vertical divider, preview resizing, asset-context
transitions and provisional purple buttons remain available. Future panels must
use this shared header and follow its documented layout convention.

### 7.1 Verification

All 19 existing affected tests passed across five files: workspace, hierarchy/lab,
viewport/inspector, vertical split and assembly workbench. Typecheck, lint/domain
boundaries, production build, formatting and whitespace checks pass. The build
retains its existing bundle-size warning.

The browser confirmed identical header background colors and white titles,
Scene hierarchy ordering, library/list sizing at the divider minimum, retained
layout in contextual editing, a stationary Inspector header after 556 px of body
scroll, composer panel headers and Timeline/probe headers. The browser console
contained no warnings or errors.

![Uniform panel headers](evidence/gui-refinement/uniform-panel-headers.png)

![Context editing with independent inspector scrolling](evidence/gui-refinement/uniform-headers-context.png)

![Timeline and nested player headers](evidence/gui-refinement/uniform-headers-timeline.png)

## 8. Double-click outside to edit the parent

While editing an asset in context, a primary double-click in the viewport outside
its editable content requests navigation to the immediately containing level.
Veiled surroundings count as outside: they remain excluded from picking. Clicking
editable content still activates that child.

For example, Scene / Tower / cap returns to editing Tower, with cap selected.
Repeating the gesture from Tower returns to Scene, with the tower instance selected.
A nested library context returns to its isolated library root. Scene and isolated
library roots do not navigate upward on a background double-click.

The existing Save/Discard/Cancel guard protects dirty drafts. Cancel stays in the
current editor; Discard returns without publication; Save publishes the validated
revision and then returns. Active transform previews block navigation. Completed
orbit/transform drags and cancelled pointer sequences do not trigger a context exit.
No new history entry is created by navigation itself.

The Three.js viewport emits an optional onExitContext callback only for a context
background hit. The React bridge forwards it to the latest workspace callback;
the workspace owns parent-route selection and draft protection. Event listeners
are released with the existing viewport lifecycle.

### 8.1 Verification

All 18 affected tests pass across runtime, React viewport lifecycle, workspace and
context navigation suites. Coverage includes editable/veiled/empty picking,
read-only previews, active gestures, non-primary input, consumed/cancelled drags,
disposal, current callback routing, nested mesh/assembly navigation, isolated
library roots, selection restoration and Cancel/Discard/Save with undo.

One multi-action navigation test initially exceeded Vitest's default five-second
limit while typing asset names character by character. Updating the field through
its change event keeps this navigation test focused on draft transitions; the
same assertions pass without changing timeout limits or application behavior.
Typecheck, lint/domain boundaries, production build, formatting and whitespace
checks pass. The existing bundle-size warning remains.

Browser verification: entered Tower A / cap, double-clicked a veiled tower to
return to Tower A with cap selected, then double-clicked empty space to return
to Scene with Tower A selected. Also verified the unsaved-changes dialog, Cancel
preserving the draft, and Discard restoring the original asset. No browser
warnings or errors were recorded.

![Returned to the parent assembly with the exited component selected](evidence/gui-refinement/context-exit-parent.png)

![Unsaved changes protected during viewport navigation](evidence/gui-refinement/context-exit-unsaved.png)

## 9. Instances in the current editing level

The former Scene hierarchy / Assembly children panel now uses one title:
Instances in: [context] (Instancias en: [context] in Spanish). The title and the
accessible tree name identify the same editing level.

| Editing level          | Title source                                 | Contents                                          |
| ---------------------- | -------------------------------------------- | ------------------------------------------------- |
| Scene                  | Localized Scene / Escena label               | Scene instances                                   |
| Contextual Assembly3D  | Current occurrence name, for example Tower A | Instances contained in that assembly              |
| Contextual MeshObject  | Current occurrence name, for example cap     | This asset contains no instances.                 |
| Isolated library asset | Edited asset name, for example Sample tower  | Its instances, or the same MeshObject empty state |

Selecting a child does not change the title. Entering that child or returning to
its parent updates the context. The library-root caption follows edits to the
asset name; during an empty name entry it retains the original name. The assembly
composer uses the same convention and follows its draft assembly name.

The existing tree, selection, nesting, commands and resizable divider are
preserved. Related accessible hints use instance-list terminology. The shared
blue PanelHeader remains the single visual implementation.

### 9.1 Verification

All 23 affected tests pass across six suites: unified workspace, context
navigation, assembly workbench, asset library, instance library and hierarchy/lab.
Existing tests now cover the distinction between occurrence and definition names,
selection-independent titles, isolated asset renaming, composer naming, parent
navigation and the MeshObject empty state. A stale no-selection text expectation
was updated to the new instance-list wording; its regression suite passes.
Typecheck, lint/domain boundaries, production build, formatting and whitespace
checks pass. The pre-existing bundle-size warning remains.

Browser checks covered English and Spanish scene titles, Tower A in context,
its nested cap mesh with the explicit empty message, and Sample tower opened
without context from the library. The console contained no warnings or errors.

![Instance name used for contextual editing](evidence/gui-refinement/instances-context-caption.png)

![MeshObject with no contained instances](evidence/gui-refinement/instances-mesh-empty.png)

## 10. Shared library and instance presentation

The library, current-level instance list and assembly composer now use the same
compact HierarchyTree rows: 28px height, 12px labels, type icons, selection and
keyboard focus. MeshObject references use a box, Assembly3D references use boxes,
and rigged assemblies retain the bone icon. The icon mapping is shared in the
lab, so a definition and its instances always use the same visual type.

Each instance row shows its name in white, followed by a dot and its source asset
name in green. For example: base · Blue block. Library asset names and preview
captions are green; folder names retain their neutral styling. The convention
also applies to breadcrumbs, contextual panel captions, asset/instance name
fields and the composer's asset picker. The header prefix remains white against
the shared blue background; an isolated asset name within it is green.

Long names truncate inside the panel. The instance name has priority up to 55%
of the row, with the source name using the remaining space. A native tooltip
contains both full names. The accessible row name stays the instance name, with
an additional Asset: [name] description, preserving keyboard selection and
activation while exposing the source relationship without relying on color.

Child parent and Move child up/down are removed from the current-level panel and
the assembly composer. Existing documents, core reparent/reorder operations,
selection, double-click editing, grouping, additions and undo/redo retain their
behavior. This change does not introduce new document fields or persistence.

### 10.1 Verification

All 174 tests pass across 24 suites. Updated workspace and composer regressions
verify source-asset descriptions, distinct instance identities and the absence
of the removed controls; the composer still edits/adds references and publishes
atomically. Existing keyboard traversal, nested editing, overrides, save guards
and undo/redo suites also pass. Typecheck, lint/domain boundaries, production
build, formatting and whitespace checks pass. The existing bundle-size warning
remains.

Browser verification covers scene assemblies, MeshObject children in context,
isolated editing, composer mesh/assembly icons, source asset selection and long
asset names. Computed styles confirm 28px rows and 12px labels in both lists,
green asset names (#00FF88) and white instance names (#FFFFFF). Long names remain
inside the panel, and renaming a library asset updates its scene row references.
The browser console contains no warnings or errors.

The running development server retained an old version of the main Tailwind
stylesheet during verification. The small semantic name stylesheet is colocated
with the shared asset presentation helper, and both development and production
now include it without changing the user's session or restarting the server.

![White instance names and green source assets during contextual editing](evidence/gui-refinement/instances-style.png)

![Consistent MeshObject and Assembly3D rows in the composer](evidence/gui-refinement/instances-composer-style.png)

## 11. Viewport orientation, projection and Item

The upper-right viewport overlay now contains a Three.js-oriented axis indicator,
a projection toggle and one collapsible Item tab. The user clarified that Blender
is a layout reference: Item reuses the existing inspector's Position,
Rotation · degrees and Scale fields. No locks, dimensions or additional tabs
are introduced.

### 11.1 Camera and axes

- X is red, Y is green and vertical, and Z is blue. Red X and blue Z lines cross
  the horizontal world grid. Helper lines are disposed with the viewport and
  hidden in compact library previews.
- The orientation indicator follows orbit rotation. Clicking an endpoint aligns
  the view with the positive or negative world axis around the current target.
- The projection icon toggles perspective and orthographic cameras. Switching
  preserves orientation, target and apparent size at the target plane. Parallel
  projection retains the current viewing angle; it does not force a diagonal
  isometric angle.
- Orbit, zoom, selection, transform controls, drop rays and framing use the active
  camera. Context view memory retains projection, orthographic height and zoom.
  Camera actions do not add document history and are disabled during transforms.

### 11.2 Item

Item starts collapsed. It opens beside the view controls, uses the shared blue
PanelHeader and scrolls internally within the viewport. The selected instance
name stays white. Position, Rotation · degrees and Scale use the same
TransformInspector component, conversion, validation and InstanceTransformGesture
as the existing inspector. Numeric changes preview in both panels, Enter/blur
commits one history operation, and Escape cancels. Selection, gizmo changes and
undo/redo refresh both surfaces.

With no editable instance selected, Item shows the existing selection hint.
This includes isolated MeshObject definition editing, which has no editable
placement. Resource notices and the WebGL fallback remain available; thumbnails
have no overlay. Panel interactions never pick scene geometry or trigger
context-exit double-clicks. Drag/drop on the overlay does not place assets behind it.

### 11.3 Verification

All 179 tests pass across 25 suites, together with typecheck, lint/domain
boundaries, production build and formatting checks.

The camera regressions cover target-plane framing, live orthographic wheel zoom,
projection/view restoration, all six aligned directions, orthographic selection
framing and camera controls during an active transform. Item regressions cover
preview/commit/cancel, invalid zero scale, synchronized Rotation edits, selection
changes, undo/redo, keyboard camera activation and the empty state.

The first isolated Viewport component check required the same ThemeProvider used
by the application once real DS controls were added; the fixture now supplies it.
Browser inspection also caught the NumberInput's nested wrapper and the plain
Button's explicit icon slot; the final composition uses the actual DS structure.

Browser checks confirm Y-up orientation, world X/Z lines, perspective/orthographic
views, Item edits synchronized with the inspector, undo, context preservation,
canvas orbit updates, no context exit from panel double-clicks, empty selection,
panel bounds and previews without controls. No console warnings or errors were
reported. The existing large-bundle build warning remains.

![Contextual editing with orientation controls and synchronized Item fields](evidence/gui-refinement/viewport-item-context.png)

![Y-up orthographic top view and colored horizontal axes](evidence/gui-refinement/viewport-orthographic.png)

## 12. Fixed viewport controls and orthographic depth

### 12.1 Layout

The 104px orientation gizmo and 30px projection button occupy one fixed row at
the viewport's upper-right corner. The button touches the gizmo's right edge and
is centered vertically. Its tooltip identifies the current projection and switch
action; the pressed state and accessible label remain available.

Item occupies the row below, with a 4px gap. Expanding it leaves the camera
controls in exactly the same position and size. Its existing Position, Rotation
in degrees and Scale fields scroll within the remaining height.

Browser geometry checks with Item closed/open produced identical gizmo bounds
(823, 213.625, 104, 104) and button bounds (927, 250.625, 30, 30). The Item panel
starts at y=321.625, below the controls' bottom edge at y=317.625.

### 12.2 Ground clipping correction

The perspective camera's close pose was reused when switching to orthographic.
Part of the grid then lay behind the near clipping plane: zooming out exposed a
straight cut across its foreground. This was separate from the grid's natural,
finite boundary.

Orthographic depth fitting now includes the active scene, contextual geometry
and full world grid. It moves the camera backward along its viewing direction
when needed and adjusts the far plane. Orthographic screen X/Y, apparent size,
orbit target and zoom remain unchanged. The check runs on projection changes,
view restoration, alignment, framing and subsequent renders after orbit/zoom.
The grid remains 40 units wide; this change does not introduce an infinite grid.

### 12.3 Verification

A new regression projected ground vertices outside the depth range before the
fix (NDC z=-1.01115, below -1). It passes after the fix, including wheel zoom,
axis alignment, framing and restoring a close orthographic view. Document data
and history stay unchanged. The focused camera/Item/component run passes all
17 tests.

The complete run passed 179 of 180 tests. One unchanged assembly-workbench test
hit its 5-second timeout while the production build ran concurrently. The same
suite passes all 6 tests in isolation; that test takes 3.51 seconds. No timeout
or assertion was relaxed. Typecheck, lint/domain boundaries, build and formatting
checks pass. The pre-existing production bundle size warning remains.

Browser verification confirms the fixed layout with Item open/closed, a complete
orthographic grid after zooming out, and no console warnings or errors.

![Fixed upper control row with Item below](evidence/gui-refinement/viewport-controls-fixed.png)

![Orthographic ground without the near-plane cut after zooming out](evidence/gui-refinement/orthographic-ground-fixed.png)

## 13. Compact application header

The project-name strip and inspector's project-name form have been removed.
Undo/Redo now sit immediately before the language button in the main header.
They still target the active scene or asset draft and preserve the existing
pending-edit guards, disabled states and keyboard shortcuts.

Asset publication status and Back to scene, Discard and Save Asset now appear
at the top of the inspector body. The shared blue panel header stays above
them. The publication and unsaved-edit workflows remain available in isolated
and contextual editing without restoring a separate application toolbar.

On desktop the header and workspace fill the viewport height together, with
the workspace taking the remaining space. Browser measurements at 1265px wide
and 720px high show the workspace moving from y=132.625 to y=77.625 and growing
from 588px to 642.375px. The header stays 77.625px high. Scene selection properties
also start directly inside the inspector without the old project form or its
separator spacing.

Verification: 22 tests pass in hierarchy-lab, gui-workspace, asset-draft-editor,
context-navigation and viewport-inspector. The existing host/history test now
uses the example-scene command to exercise Undo/Redo instead of the removed
rename UI. Typecheck, lint/domain boundaries, production build and formatting
pass. The existing bundle-size warning remains. Browser checks cover scene and
asset layouts, control order and absence of the project field/strip; no console
warnings or errors were reported.

![Compact header and enlarged scene panels](evidence/gui-refinement/compact-header-scene.png)

![Asset publication controls inside the inspector](evidence/gui-refinement/compact-header-asset.png)
