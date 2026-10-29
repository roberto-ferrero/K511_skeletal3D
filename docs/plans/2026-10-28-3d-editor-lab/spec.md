---
issue: null
status: in-progress
scope_status: approved
implementation_status: phase-3.3-complete
created: 2026-10-28
updated: 2026-10-29
repository: K511_skeletal3D
baseline_repository: tmog
baseline: c9da6b72cf31cf1cf9d83b1062522b359afc16be
supersedes: null
---

# Modular 3D editor laboratory — specification

This specification records the product direction approved by the user on
October 28, 2026. Phases 1, 2, 3.1, 3.2 and 3.3 are implemented and verified; the remaining phases are
the accepted implementation design. Follow the numbered checklist in
[the implementation plan](plan.md). These documents have no assigned GitLab
issue and do not replace the existing #511 plan.

The working repository is `K511_skeletal3D`, located at
`D:/Trabajo/Proyectos_LEGION/26_200_Kaizen/Tarea511_skeletal3D/_Repos/K511_skeletal3D`.
It owns this documentation and the laboratory implementation. The inspected
TMOG checkout at `C:/Users/elsur/projects/tmog` is an upstream reference for shared
code and later integration. The recorded baseline commit belongs to TMOG.

Source links into TMOG below are explicit workstation-local references. They do
not imply copied sources in K511. Phase 1 connects the shared sources through
ignored local links; see [the implemented boundary](../../phase-1-foundations.md).

## 1. Purpose and accepted scope

Build an independent graphical editor for reusable 3D assets and scenes, with
a modular core and a laboratory screen. Prepare its interfaces for later TMOG
integration. The laboratory must work with session memory without requiring
Phoenix, authentication, a database, or an active TMOG project.

The approved first version includes:

- Primitive shapes and imported GLB models, including materials and textures.
- A session asset library, reusable nested assemblies, and named instances.
- Asset editing and propagation to linked instances while preserving overrides.
- Rigid rig creation, bone hierarchies, FK and two-bone IK from the first release.
- Multiple named animation clips per assembly using the existing Timeline411 core.
- Events that start animations and timeline markers that emit events.
- Undo/redo, isolated preview/runtime state, and project export/import.
- A serializable domain model rendered through a Three.js adapter.

Later work includes deformable skinning authoring, weight painting, retargeting,
general mesh editing, advanced animation blending, physics, arbitrary scripting,
collaboration, and database persistence. Actual TMOG production integration is
a later delivery; integration contracts and a compatibility assessment belong
to this laboratory plan. Synchronized nested clips are included in phase 5;
general multi-track animation blending is not.

## 2. Vocabulary

| Name               | Meaning                                                                                                                                                |
| ------------------ | ------------------------------------------------------------------------------------------------------------------------------------------------------ |
| `Object3D`         | Common domain concept for spatial entities: identity, name, local transform, visibility, and hierarchy. Distinct from the renderer's `THREE.Object3D`. |
| `MeshObject`       | One or more render meshes treated as one logical object, with materials/textures and no editable semantic children. Replaces `SimpleMesh`.             |
| `Assembly3D`       | An editable hierarchy of mesh objects and nested assembly instances, with clips and event rules. Replaces `MeshGroup`.                                 |
| `RiggedAssembly3D` | User-facing specialization of an assembly with an optional `Rig` component. Replaces `RiggingBody`.                                                    |
| `AssetDefinition`  | A reusable library definition. An assembly asset is a `Prefab`. Assets and clips are data, not spatial nodes.                                          |
| `AssetInstance`    | A placed occurrence of a definition, with independent identity, overrides, and runtime state.                                                          |
| `Rig`              | Rest skeleton, rigid bindings, and controls that articulate an assembly.                                                                               |
| `Bone`             | A spatial node in the rig, with parent, local rest transform, and length.                                                                              |
| `IKControl`        | A spatial target or pole control for a two-segment chain.                                                                                              |
| `AnimationClip`    | A named animation definition, mapped to a Timeline411 sheet. Distinct from a live player or a Three.js animation object.                               |

Use composition for the optional rig rather than a deep inheritance hierarchy.
Reserve `RigidBody` for physics, consistent with existing TMOG terminology.
Instance names are editable labels and human-readable addresses; persistent
bindings use stable IDs. Keep instance names unique among siblings while IDs
remain authoritative across rename and reparent operations.

## 3. Architecture and module boundaries

```text
Laboratory application: React + @tmog/react + editor panels
                         |
                   Editor commands
                         |
           Serializable project and asset documents
                 /                 \
      Asset/resource ports       Runtime evaluation
      Memory implementation      Timeline411 -> rig solver -> pose
      Package import/export                 |
      Future TMOG adapters            Three.js adapter
                                            |
                                         Viewport
```

The domain core owns validation, IDs, references, commands, asset resolution,
override reconciliation, and rig/animation contracts. It must not import React,
DOM APIs, Three.js scene objects, TMOG graph stores, or HTTP clients. The Three.js
adapter creates and updates render objects and manages resource ownership.

The editor shell consumes these interfaces and can later be mounted inside TMOG.
The lab owns its startup and composition root. Implemented workspace packages are
`packages/editor3d-core`, `packages/editor3d-three`, `packages/editor3d-lab`,
`packages/editor3d-ds`, and `packages/timeline411`. Phase 1 verifies their
contracts, shared DS consumption, and the independent build. Phase 2.1 adds
scene rendering and transform interaction. Rig solving and complete
animation/event authoring follow later phases.

Reuse a single maintained Timeline411 implementation. Phase 1 provides separate
core/view forwarding entry points to the connected TMOG source and verifies
the existing editor consumer and original tests. This development bridge is
not yet a published shared package.
Do not create a permanently divergent copy or import Game Editor session stores
into the standalone laboratory.

### 3.1 Persistent, session, and runtime state

| Layer             | Contents                                                                                                 | Lifetime                                   |
| ----------------- | -------------------------------------------------------------------------------------------------------- | ------------------------------------------ |
| Project document  | Schema version, scene roots, instances, library references, and authored configuration.                  | Serializable and exportable.               |
| Asset definitions | Stable node IDs, hierarchy, rest transforms, resource references, rig, clips, event rules, and revision. | Session library; later repository storage. |
| Resource store    | Original model/texture bytes and resource metadata keyed by stable resource IDs.                         | Memory with package export/import.         |
| Editor session    | Selection, expanded rows, active asset draft, selected clip, camera, and gesture preview.                | Local editor state.                        |
| Runtime           | Render objects, evaluated poses, active players, event queues, and GPU resources.                        | Rebuildable and instance-local.            |

No functions, object URLs, renderer UUIDs, mixers, or live Three.js objects belong
in serialized documents. Keep original resource bytes available for export;
metadata-only JSON cannot restore imported binary assets. Session memory is
volatile across reloads. Project export contains a versioned manifest plus all
required resources, with dependency validation before import is committed.

Repository interfaces cover asset lookup/save and resource read/write; the
first implementations use memory. Future TMOG adapters map external identities
at the boundary, including Drive attachment by `{node_type, node_id}`. This
specification does not introduce a backend endpoint or change its contract.

### 3.2 Identity, hierarchy, and transforms

Separate asset IDs, definition-node IDs, placed instance IDs, clip IDs, and bone
IDs. Within a resolved instance, address nested targets using stable occurrence
IDs along the instance path plus the local node ID. Two uses of the same child
asset must remain distinguishable. Names and array positions are never keys.

Semantic hierarchies have one owner/parent and no cycles. Validate the asset
dependency graph as well as the resolved scene tree. A rigid binding is an
explicit transform relationship, not an accidental second semantic parent.

Store local translation, normalized quaternion rotation, and scale. Display
angles in user-friendly units in the inspector. Separate instance placement
from asset-internal animation so moving an instance does not rewrite its clips.
Reject unsupported shear and non-uniform rig scale instead of approximating
them silently. Reparenting preserves the world transform where representable.

## 4. Library, editing, and linked instances

Users can create primitives, import GLB files, create assemblies, and place
multiple instances in the scene. Preserve an imported model's internal offsets;
framing the camera must not rewrite authored geometry or rest transforms.

An imported multi-mesh model initially behaves as one `MeshObject`. An explicit
conversion can expose existing mesh parts as editable assembly children while
preserving their transforms. A single fused mesh is not automatically segmented;
prepare separate parts externally until mesh editing is introduced.

Editing an asset opens a separate draft. Saving validates the draft, publishes
one new in-memory revision, and reconciles dependent assemblies and live
instances. Discard restores the published definition. Merely selecting a clip
or previewing a pose does not publish edits or create overrides.

Overrides are explicit property-level records keyed by stable target identity
and property path. Keep their presence even when the value currently equals the
asset default. Resetting an override restores inheritance. Placement remains
instance-owned. A property override does not constitute a private replacement
for the complete rig or animation document.

Propagation uses the previous definition revision, the new revision, and local
overrides. Update inherited fields, preserve explicit overrides, and reconcile
dependencies in a validated order. Stage unresolved updates rather than leaving
a partially updated instance. Removed or incompatible overridden targets create
a visible conflict with retained local data; resolution either maps that data
to a valid target or explicitly discards the affected override. Renaming and
reordering alone do not invalidate bindings. Undo restores publication and
propagation as one coherent editing operation.

Geometries and textures may be shared with explicit lifetime ownership. Clone
mutable material state when an instance overrides it. Disposing a preview must
not invalidate another instance or remove bytes needed for export.

## 5. Rigid rig and two-bone IK

Structure mode edits the rest skeleton and rigid bindings. Pose/Animation mode
edits the evaluated pose or active clip. Preview must never overwrite rest data.
Changing rest data after clips exist requires revalidation of their targets.

Each rigid piece binds to at most one bone; a bone may drive several pieces.
At bind time store the piece's transform relative to the bone so it does not
jump. In a common coordinate space, `offset = inverse(boneRest) * pieceRest`;
at evaluation, `piecePose = bonePose * offset`. Account for the instance root
exactly once. Unbinding preserves the visible transform when representable.

An IK chain contains two fixed-length segments and three joint positions, with
an end-effector target and a pole target defining its bend plane. Implement an
analytic solver with no stretching for the first version. Solve in rig-local
space, then apply the assembly/instance transform consistently.

Targets beyond reach clamp to the reachable range. Zero-length segments are
invalid. Fully straight/folded chains and collinear pole targets need a stable
fallback derived from rest/configuration data, not previous playback frames;
arbitrary seeking must remain deterministic. Unsupported cyclic or competing
constraints produce an authoring error.

FK writes bone rotations directly. For an IK-controlled chain, animate its
controls and let the solver own the resulting bone rotations. Do not let a
gizmo, clip, and solver independently write the same transform. Seamless IK/FK
blending and arbitrary-length solvers are later features; both direct FK posing
and two-bone IK authoring are part of the first delivery.

## 6. Animation and events

### 6.1 Timeline411 integration

Each assembly owns a clip collection. Each clip has a stable ID, editable name,
and a Timeline411 sheet with duration, frame grid, property tracks, keyframes,
interpolation, and event markers. The timeline panel edits one selected clip.
An Insert Pose action creates a grouped, undoable edit across selected channels.

Use asset-local target IDs for authoring and an instance resolver at runtime.
Definitions can be shared; playback time, evaluated poses, and subscriptions
cannot. A first implementation may construct isolated Timeline411 sessions per
instance if needed; it must not share mutable authoring state between players.

Use linear/hold/Bezier easing as supported by the core. Quaternion rotation
requires an explicit value/interpolator integration and editor representation;
interpolating its four scalar components independently is not sufficient.
Preserve existing Euler-track compatibility in TMOG. Full-turn rotation authoring
needs scalar angle semantics and must not be confused with shortest-path SLERP.

Parent animation may move a child assembly's placement while that child animates
its own internals. Synchronized child clips use explicit clip references, start
times, and time mappings derived from the parent playhead. Reconstruct state on
seek without replaying gameplay side effects. Prevent competing ownership when
a child is scheduled by a parent; independent playback and scheduled playback
must have an explicit active owner. Implement these features in the adapter
unless a generic core extension is demonstrably required.

The evaluation pipeline is: resolve inherited defaults and overrides, evaluate
the active clip and child schedules, solve IK, compute rigid piece poses, apply
the Three.js adapter, then dispatch queued runtime events. Scrubbing uses the
same pose evaluation without gameplay dispatch.

### 6.2 Event behavior

The first rule editor exposes source event, target instance, action, and clip.
Support object click, custom named events, clip completion, and Timeline411
markers. Actions include starting/stopping playback and emitting a custom event.
One clip is active per assembly; play actions explicitly choose replace/restart
or ignore-if-playing behavior. Completion is distinct from pause or stop.

Use structured, serializable rules rather than user-authored JavaScript. Resolve
targets in the correct instance scope so two robots do not trigger each other
accidentally. Validate missing targets/clips and preserve unresolved rules for
repair. Editor selection clicks do not trigger runtime click rules; Test Scene
mode does. Leaving that mode restores authored state.

Crossing a marker during forward playback dispatches it once per crossing and
loop iteration, including large time steps. Seeking and previewing never fire
gameplay events. Queue chained events with a bounded dispatch budget and show
cycle diagnostics in the event log. Playback state and queued events are not
saved as asset overrides.

## 7. UI/UX

Surfaces: standalone laboratory screen, asset library/import flow, scene tree,
asset-draft editor, viewport, inspector, rig controls, clip selector/timeline,
event-rule editor/log, export/import flow, and update-conflict dialog. A visible
breadcrumb identifies scene instance versus asset draft and the current mode.

```text
[Project] [Undo] [Redo]                    [Save asset] [Test scene]
Context: Scene > robot_1 > Editing asset Robot     [Draft / Published]
+-------------------+--------------------------+--------------------+
| Library           |                          | Inspector          |
| [Import] [+Shape] |        3D viewport       | Transform/material |
| Assets and search |                          | Inherited/override |
+-------------------+ Scene / Structure /      | Bone / IK target   |
| Scene hierarchy   | Pose / Animation         | Event rules        |
| Parts / bones     |                          |                    |
+-------------------+--------------------------+--------------------+
| Clip [Wave v] [+] [Duplicate]        [Play] [Pause] [Loop]          |
| Timeline411: target rows, property tracks, keys, event markers     |
+------------------------------------------------------------------+
| Event log / import diagnostics / update conflicts                 |
+------------------------------------------------------------------+
```

Save Asset publishes the current draft. Save, Discard, and Cancel cover leaving
a dirty draft. Export Project saves a portable package; the UI distinguishes
this from saving to volatile session memory. The browser's native unload warning
protects pending work where supported. Stop Preview restores the authored pose.

| State                                   | Expected response                                                                                                       |
| --------------------------------------- | ----------------------------------------------------------------------------------------------------------------------- |
| Empty library/scene                     | Explain the next action; show Import and Add Primitive.                                                                 |
| Loading/importing                       | Show progress/state; do not place incomplete resources.                                                                 |
| Ready                                   | Synchronized tree, selection, inspector, viewport, and active clip.                                                     |
| Dirty asset                             | Visible draft indicator and Save/Discard/Cancel flow.                                                                   |
| Invalid model or missing texture        | Specific diagnostic and retry; preserve existing scene and resources.                                                   |
| Missing target or incompatible revision | Visible repair/conflict state; do not silently discard local changes.                                                   |
| Invalid IK chain or unreachable target  | Reject invalid setup; show reach feedback for otherwise valid chains.                                                   |
| WebGL unavailable or resource failure   | Explain failure and keep authored data available for export/recovery.                                                   |
| Import package failure                  | Keep the current project intact; report validation failures.                                                            |
| Read-only host/no permission            | Future host adapter disables writes and preserves readable state; standalone memory mode has no remote permission flow. |

Provide keyboard focus, accessible names, numeric input alternatives to gizmos,
and status announcements. Documents are English. Product strings use i18n with
English/Spanish parity, `@tmog/icons`, and shared tokens.

### 7.1 Design System inventory

| Control                                  | Implementation                                  | Status                                                                                                                                                     |
| ---------------------------------------- | ----------------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Actions and transport                    | `Button`, `Toolbar`, `ToolbarButton`, `Tooltip` | Exported by `@tmog/react`.                                                                                                                                 |
| Names, transforms, color, clip selection | `Input`, `NumberInput`, `ColorInput`, `Select`  | Exported by `@tmog/react`.                                                                                                                                 |
| Modes and panel tabs                     | `Tabs`, `TabsList`, `TabsTab`, `TabsPanel`      | Exported by `@tmog/react`.                                                                                                                                 |
| Dialogs, feedback, progress              | `Modal`, `Alert`, `Badge`, `Text`, `Progress`   | Exported by `@tmog/react`.                                                                                                                                 |
| Generic hierarchy control                | `HierarchyTree` in `@k511/ds`                   | Generic selection, disclosure, keyboard traversal, ARIA state, and shared DS composition implemented in phase 1; additive multi-selection verified in 3.1. |
| Viewport, bone/IK handles, timeline      | Three.js adapter and Timeline411 view           | Editor surfaces, not substitutes for DS form controls.                                                                                                     |

The hierarchy's generic accessible control belongs in the DS; scene semantics
and drag validation belong in the editor. Follow the DS `component:create`
workflow for missing generic controls. If GitLab work is later defined, record
that component as a separate dependency. No direct Mantine workaround.
The [HierarchyTree contract](../../components/hierarchy-tree.md) records props,
states, accessibility, styling, and tests. It lives in K511's separate DS extension
package until an upstream DS contribution is scheduled; scene semantics stay
outside the component.

### 7.2 Implemented laboratory surface

The shell follows the panel layout above. Phase 2.1 replaces the viewport
placeholder with a Three.js scene, stable instance selection, local transform
gizmos and numeric fields, visibility, orbit/pan/zoom, and framing. A sample
assembly can be loaded into an empty project to verify these interactions.
Manipulations commit once or cancel to their baseline. The separate Timeline411
calibration players and ES/EN switching remain available.

Phase 2.2 adds primitive authoring (box, sphere, cylinder, plane) with color,
roughness and metalness, plus static GLB import with embedded PNG/JPEG textures.
Each operation adds the asset and its first instance atomically. Source bytes
are retained by stable ID in a session resource repository; undo/redo never
depends on temporary object URLs. Loading, error, cancellation and retry states
are available, including missing-resource recovery in an embedded host.
Internal GLB transforms are preserved without recentering or normalization.
See the [phase 2.2 guide](../../phase-2.2-assets.md) for the supported import
profile, rejected features, binary retention and verification.

Phase 2.3 adds named repeated placement, instance rename/removal and mesh-root
color overrides with reset and undo/redo. The scene graph preserves unaffected
occurrences while sharing immutable geometry/textures and isolating material
and pose state. Resource leases release decoded sources after their final
scene reference disappears; original bytes remain available for undo/reload.
Camera framing preserves authored model space. The desktop inspector scrolls
independently of the viewport. See the [phase 2.3 guide](../../phase-2.3-instances.md)
for ownership rules and tested behavior.

Phase 2.4 closes scene/library acceptance. The browser verifies two textured
GLB copies, a local material edit, removal and continued use of the survivor.
Automated tests preserve populated documents, resources and redo history
through import failures and cancellation, and verify local transforms and
real gizmo behavior after host-driven parent changes. No visual reparenting
control is introduced here; hierarchy composition remains in phase 3. See
the [phase 2.4 acceptance report](../../phase-2.4-acceptance.md).

Phase 3.1 adds Ctrl/Cmd additive scene selection and an isolated full-screen
assembly composer. New, Group selection and Compose a copy create new library
definitions. Grouping replaces selected subtrees with one origin-anchored
instance while preserving appearance; undo restores the original selection.
Child references support add/remove/reorder, rename, transforms, visibility,
mesh-root colors and world-preserving reparenting. Invalid cycles and
nonrepresentable shear are rejected before publication.

Convert GLB parts creates authored children for existing source meshes, retaining
source materials/textures and the selected placement. Optional resource-part
selectors address immutable decoded topology; authored child IDs remain stable
through rename/reorder. Optional node overrides preserve grouped local colors.
Create publishes atomically; Cancel leaves the live project unchanged and a stale
host document prevents publication. This is a new-asset composition workflow,
not revision publication to an existing asset. See the
[phase 3.1 guide](../../phase-3.1-assemblies.md) for contracts and evidence.

Phase 3.2 introduced definition drafts; the GUI refinement now exposes them in
the shared workspace. Library double-click opens isolated editing; scene or child
double-click opens contextual editing with veiled, unpickable surroundings.
Breadcrumbs navigate enclosing occurrences. The library has a fixed 3D preview,
scrollable typed rows, serializable folders, rename and drag/drop placement.
Revision, dirty state and affected-object counts remain visible.
See the [GUI refinement guide](../../gui-refinement.md). Existing assemblies use
the shared hierarchy, viewport and inspector. Primitive definitions expose
name, shape and material fields; GLB definitions expose name and source preview.
Save Asset publishes one validated revision, Discard restores the current published
definition, and leaving/switching with pending edits offers Save/Discard/Cancel.
Unapplied child fields and browser unload receive pending-edit protection.

Publication uses the latest host project, rejects stale source definitions and
validates the complete replacement before one undoable commit. It registers
transitive dependent assembly IDs and affected instance IDs in session-only
publication metadata exposed by DocumentStore.lastChange. Placements and overrides
remain instance-owned. Incompatible target changes reject publication without
losing data; conflict reconciliation remains in 3.3. See the
[draft guide](../../phase-3.2-asset-drafts.md) for contracts and evidence.

Gizmos do not operate through non-uniform/reflected parent scale; the inspector
explains the limitation and keeps local numeric editing available. Standalone
texture overrides, other instance overrides and rig poses still produce an explicit
notice. Override conflict reconciliation, rigging, clip editing and
events remain in later subphases. See
[phase 2.1 behavior and evidence](../../phase-2.1-viewport.md) and the historical
[phase 1 report](../../phase-1-foundations.md).

## 8. Baseline evidence and references

These observations describe the inspected checkout, not an assertion about the
current remote default branch or an implemented laboratory.

| Existing source                                                                                                                                                                                                    | Reuse and limitation                                                                                                        |
| ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ | --------------------------------------------------------------------------------------------------------------------------- |
| [Timeline411 core](C:/Users/elsur/projects/tmog/tmog-frontend-react/src/features/timeline/core/timeline.ts)                                                                                                        | Sheets, players, bindings, serialization, and event triggers exist. No assembly-level controller is provided by this alone. |
| [Timeline model](C:/Users/elsur/projects/tmog/tmog-frontend-react/src/features/timeline/core/model.ts), [property types](C:/Users/elsur/projects/tmog/tmog-frontend-react/src/features/timeline/core/propTypes.ts) | Reuse the document format; quaternion is not currently a named property type.                                               |
| [TimelineLevel](C:/Users/elsur/projects/tmog/tmog-frontend-react/src/features/game-editor/components/TimelinePanel/TimelineLevel.ts)                                                                               | Current editor binding is per project/level; keep that integration compatible.                                              |
| [Transform adapter](C:/Users/elsur/projects/tmog/tmog-frontend-react/src/features/game-editor/components/TimelinePanel/timelineTransforms.ts)                                                                      | Current transform channels use Euler angles; migration must not reinterpret existing data.                                  |
| [Prefab model](C:/Users/elsur/projects/tmog/tmog-frontend-react/src/shared/types/prefab.ts)                                                                                                                        | Existing linked-instance and override concepts; nested rig/clip compatibility still needs assessment.                       |
| [GLTF utilities](C:/Users/elsur/projects/tmog/tmog-frontend-react/src/shared/utils/gltfModel.ts)                                                                                                                   | Existing loader/resource behavior provides reuse candidates; ordinary cloning is not proof of skeletal isolation.           |
| [DS exports](C:/Users/elsur/projects/tmog/tmog-frontend-ds/packages/react/src/index.ts), [DS knowledge](C:/Users/elsur/projects/tmog/docs/notes/knowledge_ds.md)                                                   | Verified control inventory and component workflow.                                                                          |
| [Existing #511 draft](C:/Users/elsur/projects/tmog/docs/plans/511-rigging-phase-1.md)                                                                                                                              | Imports/previews existing skeletal clips; it does not implement this rig-authoring laboratory.                              |

External references reviewed during discovery:

- [Joey Carlino: rigid rigging, from 5:34](https://www.youtube.com/watch?v=DDeB4tDVCGY&t=334s), and [IK, from 7:32](https://www.youtube.com/watch?v=DDeB4tDVCGY&t=452s).
- [Blender object/bone parenting](https://docs.blender.org/manual/en/5.0/scene_layout/object/editing/parent.html).
- [Blender IK controls](https://docs.blender.org/manual/en/4.5/animation/constraints/tracking/ik_solver.html).
- [Three.js Object3D](https://threejs.org/docs/pages/Object3D.html), [Bone](https://threejs.org/docs/pages/Bone.html), and [Quaternion](https://threejs.org/docs/pages/Quaternion.html).
- [Three.js CCDIKSolver](https://threejs.org/docs/pages/CCDIKSolver.html): designed for `SkinnedMesh`; the proposed rigid two-bone solver has a different boundary.

Check the installed Three.js version before using current documentation APIs.
No product decision remains unanswered for documenting this scope. Packaging,
quaternion support, hierarchy UI reuse, and nested-clip evaluation are bounded
technical investigations with completion criteria in the implementation plan.
