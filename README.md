# K511 skeletal 3D laboratory

A standalone laboratory for the modular 3D editor described in the
[phased plan](docs/plans/2026-10-28-3d-editor-lab/plan.md).
Phases 1, 2, 3.1, 3.2 and 3.3 provide serializable domain contracts, memory repositories,
undo/redo, an interactive Three.js viewport, a reusable hierarchy control,
primitive creation, GLB import, named copies with private materials, and an independent React shell with two
Timeline411 calibration sessions. Assembly composition now adds reusable nested assets.

Use **Add primitive** or **Import GLB** to build a session library and create
editable scene instances. The [asset guide](docs/phase-2.2-assets.md) describes
material settings, supported GLB files, cancellation, retry and resource ownership.
Original GLB bytes stay in memory through undo/redo; reloading clears the session.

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

Phase **3.4** is the next acceptance checkpoint; rig authoring, IK, clips and events
follow in later phases. The separate Timeline411
calibration players do not animate the authored scene yet.

## Start locally

Verified with Node.js 24.14.0 and pnpm 11.25.0 on Windows. Install those tools
through your usual environment; this repository does not install global tools.

From the repository root:

```powershell
pnpm install --frozen-lockfile
pnpm run setup "C:/Users/elsur/projects/tmog"
pnpm run dev
```

Open [the laboratory](http://127.0.0.1:5110/). No Phoenix, login, database, Docker
startup, or TMOG API is required. Changes are session-only; reloading starts
a new document.

The setup command needs a local TMOG checkout containing Timeline411 and built
Design System packages. It creates ignored directory junctions on Windows
(symlinks on other systems) in `.external/` and records the source path in
`.local/upstream.json`. It validates the source layout and refuses to overwrite
an existing unrelated path. It never copies or modifies the upstream implementation.
See [the dependency boundary](docs/phase-1-foundations.md#shared-timeline411-and-design-system).

The production bundle is self-contained. The source checkout still needs the
TMOG development dependency at build/test time. A published shared package is
a future distribution task.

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
pnpm run typecheck
pnpm run lint
pnpm run test
pnpm run test:upstream
pnpm run build
pnpm run build:compatibility
pnpm run format:check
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
