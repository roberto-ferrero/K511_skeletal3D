# GUI refinement — implementation plan

Approved on 2026-10-29. Inserted before the phase 3.4 acceptance checkpoint.

## 1. Library

- [x] **1.1** Add serializable library folders and asset locations with stable IDs, cycle validation, rename and reversible moves.
- [x] **1.2** Add a fixed, independently framed 3D preview and a compact scrollable tree with type icons.
- [x] **1.3** Single click previews; double click edits without scene context. Drag rows to folders to organize, or to the viewport to place linked instances. Keep a keyboard placement action.

## 2. Unified workspace

- [x] **2.1** Keep the library, hierarchy, viewport and inspector in the same positions for scene and asset editing.
- [x] **2.2** Put navigable hierarchy breadcrumbs on the left and transform/framing tools on the right.
- [x] **2.3** Keep explicit Save/Discard/Cancel, conflict resolution, local history and pending-field guards.

## 3. Contextual editing

- [x] **3.1** Single click selects; double click edits the selected instance's asset in context.
- [x] **3.2** Keep the occurrence's world transform, veil and block picking of its surroundings, and descend through nested assemblies.
- [x] **3.3** Navigate outward through breadcrumbs, protect pending drafts, and add dropped assets to the active assembly with cycle checks.
- [x] **3.4** Verify core commands, real Three.js context/picking/transforms, React interactions, existing regressions and browser evidence.

## UI / UX

```text
Library                   Scene > Robot A > Arm       [Move Rotate Scale Frame]
+----------------------+  +-------------------------+ +---------------------+
| Selected asset       |  |                         | | Selection / asset   |
| independent preview  |  | Shared 3D viewport      | | definition fields   |
+----------------------+  |                         | |                     |
| + Import Folder ...  |  | Active contents editable| | Save / Discard      |
| scrollable folders   |  | Surroundings veiled     | |                     |
|   icon  asset name   |  +-------------------------+ +---------------------+
+----------------------+  Timeline area remains in place
| Scene / child tree   |
+----------------------+
```

Empty library shows creation/import actions; no selection shows a neutral preview.
Resource loading/failure/retry retain existing behavior. Invalid names, folder
cycles and asset cycles are rejected without partial mutation. WebGL failure
keeps tree/inspector editing available. This local session has no permissions
or backend state. Out-of-scope runtime rig/clip editing remains unchanged.

Drop coordinates use the active editing space's ground plane (local Y=0).
Dropping outside the viewport never creates an instance. Folders organize the
library independently of scene parentage. New primitive/import dialogs retain
their existing initial-placement behavior; dragging creates additional copies.
Draft navigation protects pending changes before changing level. Asset edits
publish shared definitions and preserve linked-instance overrides.

## Design System inventory

| Control                       | Component                              | Status                                                             |
| ----------------------------- | -------------------------------------- | ------------------------------------------------------------------ |
| Actions / breadcrumb segments | @tmog/react Button                     | Existing                                                           |
| Rename / asset properties     | Input, NumberInput, ColorInput, Select | Existing                                                           |
| Save/discard/conflict guards  | Modal                                  | Existing                                                           |
| Hierarchy / library tree      | @k511/ds HierarchyTree                 | Extend reusable tree with activation, icons and drag/drop hooks    |
| Type icons                    | @tmog/icons Icon                       | Existing                                                           |
| 3D preview / viewport         | @k511/three SceneViewport              | Extend adapter for contextual render layer and independent preview |

No new backend or shared TMOG source changes are needed.

## Validation

Run targeted domain/adapter/component tests per block, then typecheck, lint,
the complete test suite, production build, format and whitespace checks.
Record browser checks for preview, folders, double-click entry, nested contexts,
drag/drop and return navigation. Mark boxes only after verification.

Verified on 2026-10-29: 168 tests / 22 files, typecheck, lint/domain boundaries,
production build, Prettier and whitespace checks pass. Browser evidence and
interaction contracts are recorded in the [GUI report](../../gui-refinement.md).
The main phase 3.4 acceptance checkpoint remains pending.

## 4. GUI follow-up: form bounds and asset identity

- [x] **4.1** Make creation/placement form columns shrink within modal bounds; verify the primitive dialog without horizontal clipping.
- [x] **4.2** Show the canonical asset type and a localized description in the shared inspector for isolated and contextual editing.
- [x] **4.3** Verify affected interactions and document the available composition workflow and the proposed explicit type conversion.

The existing Modal/Input/Select/NumberInput/ColorInput components are retained.
The inspector adds read-only type text immediately below Asset definition:

```text
Asset definition
Asset type
MeshObject | Assembly3D | RiggedAssembly3D
Description
Publication impact
Asset name / editable properties
```

No new loading, error or permission state is introduced. Type conversion is a
proposal, not an editable type selector in this follow-up.

## 5. Provisional controls and resizable left panels

- [x] **5.1** Mark the example loader and all calibration-player controls with the DS purple accent and a provisional tooltip. Move the example loader beside the lab title, preserving empty-project guards and undo.
- [x] **5.2** Add a draggable horizontal divider between the library and hierarchy, with minimum heights, keyboard adjustment and session-only layout state preserved across editing contexts.
- [x] **5.3** Explain the provisional Timeline411 diagnostics in the UI/docs; verify header behavior, pointer/keyboard resizing, panel scrolling and unchanged scene history.

UI: `Editor Lab [Load example scene: purple] [Phase] ... [Language]`.
The left column remains `Library / draggable divider / Hierarchy`. Dragging
changes panel space without changing the document. Arrow Up/Down adjusts the
divider; Home/End reach its bounds; Escape cancels a drag. Existing loading/error
and empty-project states remain. Timeline diagnostics remain visible and marked
provisional; replacing them with real clip editing belongs to the animation phase.

DS inventory: existing `@tmog/react Button` with `variant="accent"` (purple),
existing icons and labels. Add a generic `VerticalSplit` layout control under
`@k511/ds`, following the local HierarchyTree extension boundary. It owns only
panel sizing, pointer capture and separator accessibility; no asset semantics or
new dependencies. Check focused tests, typecheck, lint, build, format and browser
evidence before marking completion.

Verified follow-up: 170 tests / 23 files, typecheck, lint/domain boundaries and
production build pass. Browser evidence covers purple header/probe actions,
pointer and keyboard resizing, scroll bounds and preserved context sizing.
See the [GUI report](../../gui-refinement.md#6-provisional-controls-and-adjustable-panels).

## 6. Consistent panel headers

- [x] **6.1** Introduce a shared PanelHeader under @k511/ds with a subtle primary-blue background, white title, inherited font family and semantic heading level.
- [x] **6.2** Apply it above controls/content in library, hierarchy, viewport, inspector, Timeline, probe cards and assembly-composer panels. Keep panel bodies independently scrollable and preserve the resizable divider.
- [x] **6.3** Verify scene/asset layouts and scroll bounds in the browser; run existing affected tests, typecheck, lint, build and formatting checks. Document the convention for future panels.

UI contract for every panel:

```text
[ Soft blue header | White title                 optional status ]
[ Existing actions / navigation                                  ]
[ Scrollable content, existing empty/loading/error state          ]
```

Scene hierarchy places its title above New assembly / Group selection. The
viewport keeps its existing breadcrumbs and right-aligned transform tools below
its title. Header appearance stays the same in scene, isolated and contextual
asset editing. Field groups inside the inspector remain subordinate content.
This session-only editor introduces no new permission or loading states.

DS inventory: existing Button, Icon, inputs, tree and splitter remain in use.
The existing TMOG Panel is a decorative card shell without a heading slot; a
small semantic PanelHeader extension in @k511/ds supplies the reusable header
using the current primary/ground tokens. It introduces no interaction or data
state and does not require changes to shared TMOG sources.

Verified: 19 affected tests / 5 files, typecheck, lint/domain boundaries and
production build pass. Header colors, ordering, scrolling and context/composer
layouts verified in the browser. See the [GUI report](../../gui-refinement.md#7-uniform-panel-headers).

## 7. Return to the parent from the viewport

- [x] **7.1** Emit a context-exit request when a primary double-click hits no editable asset content, including veiled surroundings; exclude previews and consumed transform/orbit gestures.
- [x] **7.2** Navigate exactly one editing level upward using the existing Save/Discard/Cancel guard. Restore selection of the exited occurrence; return to Scene from the outermost scene context and keep isolated library roots unchanged.
- [x] **7.3** Verify runtime picking, React callback updates, nested navigation and dirty drafts with focused tests and browser checks; run typecheck, lint, build and formatting checks.

Interaction: `Scene / Assembly / Child -- double-click outside Child --> Scene / Assembly`.
The shared viewport, breadcrumb and existing TMOG Modal provide the complete UI;
no new controls or DS components are required. Double-clicking editable content
still enters that child. Background clicks in Scene or an isolated library root
have no navigation effect. Unsaved, invalid and active-preview states retain the
existing navigation protection; navigation itself does not create document history.

Verified: 18 affected tests / 4 files, typecheck, lint/domain boundaries and
production build pass. Browser checks confirm nested return, veiled/background
hits, selection restoration and unsaved-draft protection. See the
[GUI report](../../gui-refinement.md#8-double-click-outside-to-edit-the-parent).

## 8. One contextual instance-list title

- [x] **8.1** Replace the alternating scene/assembly panel labels with Instances in: [context] (EN/ES), using the scene label, contextual occurrence name or isolated asset name.
- [x] **8.2** Preserve the current level's instance list and use an explicit no-instances message for MeshObject. Apply the same convention in the assembly composer and accessible tree names.
- [x] **8.3** Verify scene, nested/contextual and isolated editing, asset renaming and both locales; run affected regression suites, typecheck, lint, build and format checks.

UI: `[Instances in: Scene | Tower A | cap | Sample tower]` above the existing
controls/list. The caption follows the editing level, not selection within it.
MeshObject shows `This asset contains no instances.` The existing PanelHeader,
HierarchyTree and localization provide the UI; loading/error/permission behavior,
selection, grouping, resizing and draft protection stay unchanged.

Verified: 23 affected tests / 6 files, typecheck, lint/domain boundaries and
production build pass. EN/ES scene, context, mesh and isolated library captions
verified in the browser. See the [GUI report](../../gui-refinement.md#9-instances-in-the-current-editing-level).

## 9. Shared asset and instance row presentation

- [x] **9.1** Use the same compact tree rows and type icons in the library, current-level instance panel and assembly composer.
- [x] **9.2** Show asset names in green and instance names in white. Show each instance's source asset beside its name, with a full-name tooltip and accessible description.
- [x] **9.3** Apply the name convention to previews, context captions, breadcrumbs and name fields. Keep folder labels neutral.
- [x] **9.4** Remove Child parent and Move child up/down from both contextual/isolated editing and the assembly composer.
- [x] **9.5** Verify scene, contextual/isolated editing, composer, long names and keyboard behavior; run regressions, typecheck, lint, build and formatting checks.

UI: [type icon] [white instance name] · [green source asset name]. Both trees
use 28px rows, 12px labels, identical selection/focus styling and existing
indentation. Long names truncate inside the panel and retain full accessible
labels and tooltips. MeshObject uses the box icon, Assembly3D uses boxes, and
rigged assemblies retain the library's bone icon.

DS inventory: extend the existing generic HierarchyTree with optional secondary
text and label class hooks; keep asset kinds and color semantics in the lab.
Existing Button, Icon, PanelHeader and input components provide the remaining UI.
Selection, double-click editing, drag/drop, draft protection and document history
remain in their current owners. Removing controls does not remove the core
reparent/reorder commands or change saved data.

## 10. Viewport orientation, projection and Item sidebar

- [x] **10.1** Add Three.js Y-up orientation state, six axis-aligned views, a perspective/orthographic toggle with matching target-plane framing, and colored X/Z ground axes. Preserve view state through context navigation.
- [x] **10.2** Add a reusable accessible orientation control in @k511/ds and a collapsible Item tab at the viewport's upper right. Keep all UI interactions separate from canvas picking and contextual double-click navigation.
- [x] **10.3** Show selected-instance Position, Rotation · degrees and Scale in Item. Reuse transform gestures for live preview, Enter/blur commit and Escape cancel; synchronize with the existing inspector.
- [x] **10.4** Preserve the existing inspector as the source of transform editing behavior. Keep Item synchronized with selection, context changes, gizmos, undo and redo. Do not add locks or dimensions (user clarification).
- [x] **10.5** Verify projection, axis views, framing, context transitions, synchronized numeric editing/history, fallback and preview behavior. Run tests, typecheck, lint, build, formatting and browser verification; document evidence.

UI/UX: scene, contextual and isolated asset viewports, plus the assembly composer.
Library thumbnails keep their compact preview. Only Item is introduced; Tool,
View and Animation tabs are outside this request.

```text
[ viewport                           [orientation XYZ] [Item] ]
[                                    [projection]     [tab ] ]
[                            +-----------------------+      ]
[                            | Item                  |      ]
[                            | selected instance     |      ]
[                            | Transform             |      ]
[                            | Position X/Y/Z        |      ]
[                            | Rotation X/Y/Z · deg  |      ]
[                            | Scale X/Y/Z           |      ]
[                            +-----------------------+      ]
```

The orientation control stays in screen space and uses Three.js conventions:
X red, Y green, Z blue; the horizontal world plane is XZ. Axis clicks snap around
the existing orbit target. Orthographic means parallel projection and preserves
the current orientation; diagonal views therefore appear isometric-like.
Camera changes remain outside document history. Item reuses the inspector's
local Position, Rotation · degrees and Scale fields, including its existing
quaternion conversion. The user explicitly requested this scope instead of a
Blender clone: no locks, dimensions or additional transform modes.

States: no selection explains how to select an instance; isolated MeshObject has
no editable placement. Resource loading/error retains the existing notices. WebGL failure retains the existing inspector and retry UI.
Item scrolls internally, stays within the viewport and preserves underlying
selection when clicked. No account, permissions or backend states are introduced.

DS inventory: Button, NumberInput, Icon and PanelHeader already exist; use them.
Add a generic OrientationGizmo extension to @k511/ds accepting projected axis
points and an activation callback. Domain/camera math remains in @k511/three.
The established local DS extension boundary avoids modifying the shared TMOG
repository. The initial lock/dimension question was resolved by the user: reuse existing
inspector transform fields only. Item starts collapsed and remains a view
preference, outside the document.

Verified: 179 tests across 25 suites, typecheck, lint/domain boundaries and
production build pass. Browser verification and screenshots are recorded in the
[GUI report](../../gui-refinement.md#11-viewport-orientation-projection-and-item).

## 11. Fixed viewport controls and orthographic ground clipping

- [x] **11.1** Place the axis gizmo and projection icon in one fixed upper-right row, with the projection icon immediately to the right at the gizmo's vertical midpoint.
- [x] **11.2** Place Item in a separate row below the camera controls. Opening/closing it must not change the controls' screen position or size; keep internal scrolling within the remaining viewport height.
- [x] **11.3** Correct orthographic depth clipping after projection changes, zoom, orbit and context restoration. Retain the existing framing, target and finite grid extent.
- [x] **11.4** Verify layout stability in the browser and add a regression reproducing clipped ground vertices before the fix. Run relevant tests, typecheck, lint, build and format checks; record evidence.

UI/UX:

```text
[ viewport                         [ XYZ gizmo ][projection] ]
[                                         [Item panel][Item] ]
[                                         [fields... ][tab ] ]
```

The top row stays anchored to the upper-right corner regardless of Item state.
The projection button keeps its icon, localized tooltip and accessible pressed
state; the caption becomes part of its tooltip so it fits directly beside the
gizmo. Item retains its shared blue header and existing field/history behavior.
No-selection, resource, WebGL fallback and compact preview states are unchanged.

DS inventory: reuse OrientationGizmo, Button, Icon, PanelHeader and NumberInput.
Only the lab layout changes; no new generic component or document field is needed.

Reproduction: switching the sample scene to orthographic and zooming out exposes
a straight cut across the near side of the grid. The same grid geometry extends
past this cut; the close orthographic camera's near plane removes it. Moving an
orthographic camera along its viewing direction preserves apparent size, so depth
fitting can keep the ground and visible scene in front of the near plane without
changing the user's composition. The 40-unit grid remains finite.

Verification: the clipping regression failed before the fix and passes afterward.
Browser measurements confirm identical gizmo/button positions and sizes with Item
closed and open. Typecheck, lint/boundaries, build and formatting pass. The full
run passed 179/180 tests; the sole failure was a 5-second assembly test timeout
during concurrent compilation. Its unchanged suite passes all 6 tests when run
alone (the previously timed-out test completes in 3.51 seconds). See the GUI
refinement report, section 12, for screenshots and the debugging record.

## 12. Compact application header

- [x] **12.1** Remove the project-name strip and project-name editor. Place active Undo/Redo immediately before the language switch in the main header.
- [x] **12.2** Recover the removed strip's height for the upper workspace. Keep asset publication status and Save/Discard/Back controls in the inspector, including contextual editing.
- [x] **12.3** Verify scene and draft history, language switching, panel geometry and the existing workspace regressions; run typecheck, lint, build and formatting.

Layout: [brand / provisional example loader] [Undo] [Redo] [language], followed
directly by the library, viewport and inspector headers. Asset publication
actions appear above the definition fields inside the inspector. Reuse the
existing Button and header styles; no new DS component or document change.

Verified: 22 tests across the five affected workspace/inspector/history suites,
typecheck, lint/domain boundaries, build and formatting pass. Browser geometry
confirms the workspace starts immediately below the main header and gains about
55px at the checked desktop size. See GUI report section 13 for evidence.
