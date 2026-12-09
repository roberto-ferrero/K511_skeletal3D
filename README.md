# K511 skeletal 3D laboratory

To reproduce this version or continue it in TMOG, start with the [agent handoff](docs/handoff/README.md).

New to the editor? Press **Tutorials** in the header for guided walkthroughs; see [guided tutorials](docs/tutorials.md) to maintain them.

A standalone laboratory for the modular 3D editor described in the
[phased plan](docs/plans/2026-10-28-3d-editor-lab/plan.md).
Phases 1–4 provide serializable domain contracts, memory repositories,
undo/redo, an interactive Three.js viewport, a reusable hierarchy control,
primitive creation, GLB import, named copies with private materials, and an independent React shell.
The center column now integrates the shared Timeline411 editor for imported clips. Assemblies support reusable nested assets, rigid skeletons, FK and two-bone IK.

Use **Add primitive** or **Import GLB** to build a session library and create
editable scene instances. The [asset guide](docs/phase-2.2-assets.md) describes
material settings, supported GLB files, cancellation, retry and resource ownership.
Original GLB bytes stay in memory through undo/redo; reloading clears the session.
Legacy specular/glossiness GLBs, including the supplied animated butterfly, are
supported by the [material compatibility adapter](docs/phase-4.6-legacy-materials.md).

Select a library asset to preview it, then drag it into the viewport to place a
linked copy. **Place selected** opens the named-placement dialog at the origin. Select it in the tree or viewport to move it, rename it, set a local
color, or remove it. All these changes support undo/redo. Geometry and textures
are shared; materials and poses remain independent. See the
[instance and lifetime guide](docs/phase-2.3-instances.md).

Use **Load example scene** in an empty project to try picking, orbit/zoom,
framing, visibility, and local move/rotate/scale gizmos. The numeric inspector
and gizmos share undoable commands; Escape cancels a manipulation. See the
[phase 2.1 guide](docs/phase-2.1-viewport.md) for controls and tested limits.

Phase 2 acceptance is complete: see the [acceptance report](docs/phase-2.4-acceptance.md)
for the two-GLB-copy browser scenario, failure/cancellation isolation and parent
transform checks. Phase 3.1 now exposes visual child reparenting inside the composer.

Ctrl/Cmd-select scene objects and choose **Group selection** to compose a reusable
assembly. Add, remove, reorder or parent children in its isolated 3D view; Create
replaces the selection atomically, and Cancel discards the composition. Use
**New assembly**, **Compose a copy**, or **Convert GLB parts** for the other
creation flows. See the [assembly guide](docs/phase-3.1-assemblies.md).

Double-click a library item to edit its definition without context, or double-click
a scene instance to edit in context. The same panels remain visible; surrounding
objects are veiled and locked. Double-click child assemblies to descend and use
the breadcrumb path to return.
**Save Asset** publishes a revision; **Discard** reloads the published definition.
Leaving or switching assets with pending edits offers Save/Discard/Cancel.
Organize library items with folders, rename and drag/drop. See the
[GUI refinement guide](docs/gui-refinement.md) and the [draft guide](docs/phase-3.2-asset-drafts.md) for revision and dependency rules.

Select an assembly instance to edit **Linked properties**, distinguish inherited
values from local overrides, or **Reset to Asset**. Publications with removed or
incompatible overridden targets require explicit remap/discard decisions and are
coherently undoable. See the [override guide](docs/phase-3.3-overrides.md).

Open an Assembly3D and choose **Inspector → Rig → Create rig**. In **Structure**,
add bones and bind pieces; in **Pose**, rotate FK bones or move IK targets and
poles. Save Asset publishes the skeleton and bindings; pose preview remains
transient. See the [rig authoring guide](docs/phase-4-rigging.md).

The timeline always belongs to the open editing scope. Scene has its own animation
collection; selecting a mesh or assembly instance does not switch to its internal
clips. Double-click an assembly to edit its internal timeline. GLBs with skeletons
are **RiggedAssembly** assets; animated GLBs without skeletons are **Assembly3D**.

Select clips in **Inspector → Animations**, above Rig. The list uses the same rows
as Library and Instances, with New/Duplicate/Rename/Delete controls.
Edit key values/times, easing and duration, scrub or play. **Save animation** updates
the draft; **Save Asset** publishes it. Source bytes and source clip IDs are preserved.
See the [imported animation guide](docs/phase-5.1.4-imported-timeline.md).

Inside **MeshObject**, select private static elements in the viewport or **Mesh
element** selector. Move, rotate, scale, hide or edit their material properties,
then Save Asset. Geometry moves relative to the fixed asset origin; scene instance
placements remain unchanged. MeshObject has no internal timeline. The same
transform controls work in context, with numeric input, gizmos and undo/redo.

New/Duplicate/Rename/Delete animation operate on Scene or the open assembly.
New clips are empty. Select a Scene/assembly instance and use **Add selection to
timeline** in the compact timeline toolbar. This adds a reference only. Use the row's
**+** menu to activate position, quaternion rotation or scale individually. Each chosen
property starts at its authored value. Existing targets are highlighted and revealed instead
of duplicated. Use a track's diamond to add a key at the playhead, then edit its value.
See the [instance track guide](docs/phase-5.1.2-instance-tracks.md).
Imported meshes, groups and bones are selectable in Instances and the viewport.
Use **Base** for permanent local edits or **Animation** to key transforms at the
playhead. Double-click a mesh/group to isolate it; double-click empty space to
return to its parent. Components and property groups start collapsed; descendants
and keyframes are mounted only while expanded. MeshObject editing also accepts
independent copies of other MeshObjects from the Library. See the
[component editing guide](docs/phase-5.1.6-component-editing.md).
Rigid-rig bone/IK target authoring remains **5.1.2**;
nested playback and events remain later phases. LINEAR/STEP imported transform
tracks are editable; CUBICSPLINE, imported weight/topology editing and retargeting
remain pending. Phases **5.1.1, 5.1.4, 5.1.5 and 5.1.6** are implemented.
See the [scope and content guide](docs/phase-5.1.5-asset-scopes.md), which supersedes
the earlier MeshObject clip ownership and selection-driven timeline behavior.

## Start locally

Verified with Node.js 24.14.0 and npm 11 on Windows. From the repository root:

```powershell
npm install
npm run dev
```

Open [the laboratory](http://127.0.0.1:5110/). No Phoenix, login, database, Docker
startup, or TMOG API is required. Changes stay in memory; use **Save project** to
keep them in a file.

Each panel header has an ⓘ button with that panel's help, in pages; the Asset
library help lists the asset types with their icons. The help is a modal: Close
or Escape returns to the editor. Texts are in
`packages/editor3d-lab/src/helpMessages.ts`.

The repository is self-contained. Timeline411 (with the patches
`docs/handoff/tmog-timeline411.patch` and
`docs/handoff/tmog-timeline411-spline-events.patch` and
`docs/handoff/tmog-timeline411-vector3.patch` applied, in that order), the built TMOG Design System
packages and the TimelinePanel/shared modules used by the compatibility tests
are vendored in `vendor/tmog`, and `vendor/tmog/SOURCE.json` records the TMOG
commit they came from. No TMOG checkout is needed to run, test or build.

To bring in a newer Timeline411 or Design System, build the Design System in a
TMOG checkout and run `npm run setup "C:/path/to/tmog"`. It replaces the folders
in `vendor/tmog` and updates `SOURCE.json`; review and commit the result.

## Workspace

| Package             | Responsibility                                                                           |
| ------------------- | ---------------------------------------------------------------------------------------- |
| `@k511/core`        | JSON schema, references, stable targets, memory ports, document commands.                |
| `@k511/three`       | Scene graph, stable targets, picking, framing, transform controls, and render ownership. |
| `@k511/ds`          | Generic `HierarchyTree` and `VerticalSplit` with TMOG Design System controls.            |
| `@k511/lab`         | Embeddable `EditorLab` and standalone startup.                                           |
| `@tmog/timeline411` | Separate core/view development entry points forwarding to one TMOG source.               |

## Verify

```powershell
npm run typecheck
npm run lint
npm test
npm run test:upstream
npm run build
npm run build:compatibility
npm run format:check
git diff --check
```

`typecheck` also compiles the domain core without DOM or Node globals.
`lint` checks that core imports cannot cross its module boundary.
`test:upstream` runs the original Timeline411 suite and the existing
TimelineLevel/TimelineSession/TimelineEditing/TimelinePersistence tests through
the local source links. `build:compatibility` bundles the actual TimelineLevel
consumer and the Timeline411 HTML view. It is not a full TMOG frontend build.

See [phase 1 architecture and evidence](docs/phase-1-foundations.md),
[HierarchyTree design](docs/components/hierarchy-tree.md), and the
[full specification](docs/plans/2026-10-28-3d-editor-lab/spec.md).

All current and future editor panels use the shared [PanelHeader convention](docs/components/panel-header.md): a blue title strip above controls and a separately scrollable body.
