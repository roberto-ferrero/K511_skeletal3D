---
issue: null
status: in-progress
scope_status: approved
implementation_status: phase-5.1.1-5.1.4-5.1.5-5.1.6-complete
created: 2026-10-28
updated: 2026-10-30
repository: K511_skeletal3D
baseline_repository: tmog
baseline: c9da6b72cf31cf1cf9d83b1062522b359afc16be
supersedes: null
---

# Modular 3D editor laboratory — phased implementation plan

Read [the specification](spec.md) for accepted scope, nomenclature, architecture,
behavior, UI/UX, Design System inventory, and source references. This plan
records implementation progress. Phases 1–4.4 are implemented and verified.
The added 4.5 imported-skeleton support passes automated checks; visual acceptance
still requires its two-copy visual scenario. Phases 5.1.1, 5.1.4, 5.1.5 and 5.1.6 now deliver
scope-owned animation collections, editable imported clips/components, on-demand timeline rows and static mesh content editing; the rest of phases 5–6
remains outstanding. See the evidence below.

The working repository is `K511_skeletal3D`, located at
`D:/Trabajo/Proyectos_LEGION/26_200_Kaizen/Tarea511_skeletal3D/_Repos/K511_skeletal3D`.
It owns this documentation and the laboratory implementation. The inspected
TMOG checkout at `C:/Users/elsur/projects/tmog` is an upstream reference for shared
code and later integration. The recorded baseline commit belongs to TMOG.

## Progress rules

- `[x]` means completed and supported by evidence. `[ ]` means outstanding.
- IDs are stable references: phase `4`, subphase `4.2`, task `4.2.1`.
- Check a parent only when every required child and its exit criteria pass.
- Record validation evidence beside the relevant phase before checking it off.
- Update this plan and the specification when implementation changes the design.
- Discovery, accepted decisions, and the original phases 1–4.4 are complete. Later work
  remains unchecked. No issue number, assignee, estimate, or implementation PR
  is implied by this document.

## Delivery sequence

| Phase | Outcome                                                                        | Depends on                           |
| ----- | ------------------------------------------------------------------------------ | ------------------------------------ |
| 1     | Modular core contracts, shared dependencies, independent lab shell.            | Accepted scope and discovery.        |
| 2     | Scene editing and session asset/resource library.                              | 1                                    |
| 3     | Nested reusable assemblies and override-preserving propagation.                | 2; hierarchy UI dependency from 1.5. |
| 4     | Authorable rigid rigs with FK and two-bone IK.                                 | 3                                    |
| 5     | Multiple clips, Timeline411 bindings, and deterministic nested playback.       | 4; Timeline411 boundary from 1.4.    |
| 6     | Event-driven behavior, portable projects, acceptance demo, and TMOG readiness. | 5                                    |

The first product release includes all six phases. An intermediate FK-only
milestone does not satisfy the agreed release scope.

## 1. Modular foundations and laboratory shell

- [x] **1. Complete the modular foundation and independently runnable lab shell.**
  - [x] **1.1 Confirm the product direction.**
    - [x] **1.1.1** Choose a modular core and a laboratory screen, independent of
          TMOG runtime services and intended for later integration.
    - [x] **1.1.2** Accept `Object3D`, `MeshObject`, `Assembly3D`,
          `RiggedAssembly3D`, asset/instance separation, and named animation clips.
    - [x] **1.1.3** Choose a serializable model with a Three.js adapter.
    - [x] **1.1.4** Include two-bone IK in the first version and preserve local
          overrides when linked asset instances receive updates.
  - [x] **1.2 Complete initial discovery.**
    - [x] **1.2.1** Review the reference video's rigid-parenting and IK workflows.
    - [x] **1.2.2** Inspect Timeline411 sheets, evaluation, playback, event tracks,
          property types, and the current per-level editor integration.
    - [x] **1.2.3** Inspect prefab contracts, GLTF utilities, DS exports, and the
          separate scope of the existing #511 draft.
  - [x] **1.3 Establish the domain contracts and module boundaries.**
    - [x] **1.3.1** Define versioned project, asset, instance, resource, rig, clip,
          event-rule, and override records; validate finite transforms and IDs.
    - [x] **1.3.2** Define stable nested occurrence addressing and reject cyclic
          asset dependencies, invalid parents, and missing required references.
    - [x] **1.3.3** Implement asset/resource repository interfaces with memory
          implementations and explicit domain/editor/runtime state separation.
    - [x] **1.3.4** Define reversible editor commands and atomic gesture
          preview/commit/cancel; exclude playback updates from authored history.
  - [x] **1.4 Prove shared Timeline411 packaging.**
    - [x] **1.4.1** Compare current imports and tests; determine the smallest
          shared core/view package boundary without duplicating the implementation.
    - [x] **1.4.2** Build a minimal lab consumer and verify serialization,
          evaluation, and two isolated players without Game Editor stores.
    - [x] **1.4.3** Preserve the existing Game Editor consumer and snapshot
          compatibility. Exit the investigation only when both consumers build
          and the existing timeline suite passes.
  - [x] **1.5 Establish the editor shell and Design System dependencies.**
    - [x] **1.5.1** Create the standalone startup/composition root and embeddable
          editor shell using the layout in specification section 7.
    - [x] **1.5.2** Verify DS styles/tokens, icons, keyboard controls, and ES/EN
          localization without authentication or Phoenix startup.
    - [x] **1.5.3** Resolve the missing generic hierarchy control: demonstrate
          supported reusable behavior or specify `HierarchyTree` through the DS
          component workflow, then implement its generic interaction dependency
          before phase 3. Record the result in the specification inventory.
  - [x] **1.6 Validate and record phase evidence.**
    - [x] **1.6.1** Verify serialization round trips, invalid references/cycles,
          state isolation, command undo/redo, and the absence of UI/renderer imports
          in the domain core.
    - [x] **1.6.2** Launch the lab without starting or requiring backend services. Record the
          verified package names, startup commands, and build/test commands here.

Context: specification sections 2–3 and 7; workspace package patterns;
`timeline/core`, `timeline/view`, and existing timeline tests. Exit: an
independent shell consumes the shared core, and both Timeline411 consumers
remain compatible. Phase 1 validation completed on 2026-10-28.

### 1.7 Verification evidence

- [x] **1.7.1** `pnpm run typecheck`: workspace and core-only ES2022 configuration
      pass; the core compiles without DOM or Node globals.
- [x] **1.7.2** `pnpm run lint`: ESLint and AST-based core dependency checks pass.
- [x] **1.7.3** `pnpm run test`: 32 tests pass across 4 files, covering domain
      validation, nested identities, repositories, atomic history, state isolation,
      the Three.js adapter, two Timeline411 players, hierarchy keyboard access,
      embedding, and ES/EN parity.
- [x] **1.7.4** `pnpm run test:upstream`: 130 original tests pass across 23 files.
      Includes Timeline411 core/view, Theatre.js snapshots, and the existing
      TimelineLevel/TimelineSession/TimelineEditing/TimelinePersistence consumers.
- [x] **1.7.5** `pnpm run build` and `pnpm run build:compatibility`: the independent
      lab, actual TimelineLevel consumer, and Timeline411 HTML view compile.
      This verifies the consumer boundary, not a full TMOG application build.
- [x] **1.7.6** `pnpm install --frozen-lockfile --offline`, formatting, and Git
      whitespace checks pass. Dependencies are locked; no upstream source was copied.
- [x] **1.7.7** Browser verification at `http://127.0.0.1:5110/`: DS styles/icons,
      language switch, project rename/undo, and probe A playback/midpoint while
      probe B remains at zero. No backend was started; local ports 4000/4001 were
      unreachable while 5110 served the laboratory.

Implemented packages: `@k511/core`, `@k511/three`, `@k511/ds`, `@k511/lab`,
and the `@tmog/timeline411` development bridge. Source checkout/build-time access
to TMOG and built DS packages is still required. Runtime requires no TMOG service.
The current bundle reports a size warning from DS/icon imports; no performance
target or full production distribution is claimed.

See [startup commands](../../../README.md), [phase 1 architecture and limits](../../phase-1-foundations.md),
and [HierarchyTree's DS contract](../../components/hierarchy-tree.md).

## 2. Scene editor and session library

- [x] **2. Complete scene editing and the asset/resource library.**
  - [x] **2.1 Implement the Three.js adapter and viewport interaction.**
    - [x] **2.1.1** Map domain entities to render objects with an explicit
          instance placement root and stable target lookup.
    - [x] **2.1.2** Add orbit, zoom, frame selection, picking, visibility, and
          translate/rotate/scale gizmos synchronized with the inspector.
    - [x] **2.1.3** Commit each completed manipulation as one undoable operation;
          Escape/cancel restores the previous authored transform.
  - [x] **2.2 Add primitive and GLB asset authoring.**
    - [x] **2.2.1** Create box, sphere, cylinder, and plane assets with basic
          material settings and editable transforms.
    - [x] **2.2.2** Import GLB geometry/materials/textures, preserve internal
          transforms, and report unsupported or missing resources explicitly.
    - [x] **2.2.3** Retain original binary resources and create stable resource
          references; do not persist temporary object URLs.
    - [x] **2.2.4** Present loading, empty, populated, error, and retry states.
  - [x] **2.3 Implement placement and resource lifetime.**
    - [x] **2.3.1** Place multiple named instances of each asset and manage
          scene selection through the tree and viewport.
    - [x] **2.3.2** Isolate mutable materials/poses while safely sharing immutable
          geometry/textures; document ownership and disposal.
    - [x] **2.3.3** Keep camera framing independent of authored scale and pivots.
  - [x] **2.4 Validate and record phase evidence.**
    - [x] **2.4.1** Place two copies of one GLB, edit one material, remove one
          copy, and verify the other remains correct and usable.
    - [x] **2.4.2** Verify failed imports and canceled loads leave the existing
          project intact; verify transforms after parent changes.

Context: specification sections 3–4; `shared/utils/gltfModel.ts`; existing
viewport and import behavior as reuse references. Exit: usable scene editing
with primitives and imported assets, entirely in memory. The complete phase 2
acceptance scenario and subphase verification are complete; see 2.4 evidence.

### Phase 2.1 evidence — 2026-10-28

`@k511/three` now maps authored instances and nested definitions into a render
tree with explicit placement roots and stable target lookup. The lab provides
local move/rotate/scale gizmos, numeric transforms, selection, visibility,
orbit/pan/zoom, and selection/all framing. An undoable sample-scene command
demonstrates the viewport without claiming asset-authoring/import completion.

- `pnpm run test`: **54 tests pass in 7 files**, including 22 added tests.
- Real Three.js TransformControls verify all three manipulation modes, Escape,
  cancellation, late pointer-up, single-entry undo, context loss, and disposal.
- Mapping tests cover repeated nested occurrences, transformed parents, stable
  addressing, visibility-aware picking, camera framing, and resource ownership.
- Inspector tests cover preview/commit/cancel, invalid scale, visibility,
  selection synchronization, and the no-WebGL fallback.
- `pnpm run typecheck`, `pnpm run lint`, `pnpm run build`, formatting and Git
  whitespace checks pass. The existing bundle-size warning remains.
- Browser checks verify picking, actual translation drag and single undo,
  numeric Escape, visibility, orbit/zoom, framing, and rotation gizmo display.

See [phase 2.1 behavior and limits](../../phase-2.1-viewport.md).
Gizmos are disabled for non-uniform/reflected parent scale; numeric local editing
remains available. GLB resources use explicit placeholders; textures, overrides,
rig evaluation, and bone/control editing belong to later phases. No shared TMOG
or Timeline411 implementation was changed in this subphase.

### Phase 2.2 evidence — 2026-10-29

The library now creates box, sphere, cylinder and plane definitions with color,
roughness and metalness. It imports static GLB geometry, PBR materials and
embedded PNG/JPEG textures without changing internal transforms. Each asset
gets its first editable instance as one undoable operation. This supersedes
the GLB placeholder limitation recorded at the phase 2.1 checkpoint above.

- **2.2.1:** primitive command tests cover all four shapes, material validation,
  unique sibling names and undo/redo. Component/browser checks cover the creation
  dialog, selection and existing numeric transform editing.
- **2.2.2:** actual GLTFLoader tests verify nested transforms, PBR values,
  geometry, picking and bounds. Preflight reports external dependencies,
  unsupported extensions and malformed resources. A texture-loader failure is
  rejected explicitly; browser evidence shows a two-mesh GLB with a rendered
  four-color PNG and identity instance placement.
- **2.2.3:** tests compare retained source bytes, check stable serializable
  references and exercise undo/redo without losing resources. Cancellation and
  failed publication roll back staged bytes. Late decoded results and unused
  textures are disposed. Object URLs never enter the document.
- **2.2.4:** component tests cover empty/populated/loading/error/retry/cancel
  states. Resource-cache tests verify missing-byte diagnostics and recovery.
- `pnpm run test`: **88 tests pass across 10 files** (34 added since phase 2.1).
- `pnpm run typecheck`, `pnpm run lint`, `pnpm run build`, formatting and Git
  whitespace checks pass. The existing bundle-size warning remains.
- Browser verification also covers GLB undo/redo, library selection, primitive
  color/shape entry, numeric transforms and camera framing.

See the [asset guide](../../phase-2.2-assets.md) and
[viewport evidence](../../evidence/phase-2.2/viewport.png).
The self-contained GLB profile rejects decoder-dependent compression, skins,
morph targets and line/point geometry explicitly. Static animations, unused
cameras and additional scenes receive notices. At this milestone, repeated
placement and resource sharing were deferred to 2.3 (now completed below).
The complete phase 2 acceptance scenario was deferred to 2.4 (now verified below).
Asset-draft publication remains in phase 3. No shared TMOG or
Timeline411 source was changed.

### Phase 2.3 evidence — 2026-10-29

- **2.3.1:** each asset has a **Place** action with a unique suggested name.
  Mesh and assembly placements reuse the asset ID and receive independent
  instance IDs. Rename, removal of a scene subtree, transform and local color
  edits are undoable. Tests verify duplicate-name rejection, serialization,
  tree selection and independent transforms. Browser checks verify selection
  through both tree and viewport, renaming, removal and undo.
- **2.3.2:** primitive geometry is pooled by shape; GLB copies share source
  geometry and textures. Every occurrence owns its pose nodes and material
  clones. Tests verify private poses/colors, survivor object identity and
  picking after removal, two-graph resource leases, exact final disposal,
  source-byte retention, reload after removal and late-load invalidation.
  A mesh-root color override can be applied or reset in the inspector.
- **2.3.3:** repeated all/selection framing tests use transformed GLB instances
  at portrait and landscape aspect ratios. Authored transforms, internal
  offsets and geometry stay unchanged while bounds fit the camera. Browser
  framing preserves the selected copy's non-uniform scale.
- `pnpm run test`: **102 tests pass across 12 files**, including 14 new tests.
- `pnpm run typecheck`, `pnpm run lint`, `pnpm run build`, formatting and Git
  whitespace checks pass. The existing bundle-size warning remains.
- Browser verification reports no console warnings/errors. The desktop
  inspector scrolls independently so its added controls do not stretch the
  viewport. Shared Design System controls and EN/ES labels are retained.

See [instance behavior and ownership](../../phase-2.3-instances.md) and
[browser evidence](../../evidence/phase-2.3/instances.png).
The browser scenario uses primitive copies; decoded GLB sharing and lifetime
are covered by automated tests. At this milestone the complete textured-GLB
acceptance scenario and phase 2 closure were deferred to **2.4**, now verified below. General nested overrides,
asset drafts and propagation remain in phase 3. No TMOG or Timeline411 source
was changed.

### Phase 2.4 evidence — 2026-10-29

- **2.4.1:** browser acceptance imports the repository's original textured GLB,
  places a second named copy, moves the copies apart and applies `#80aaff` only
  to the second copy. After removing that copy, the original retains both
  textured parts and remains selectable, movable and frameable. Undo restores
  the removed copy with its local color. An integration test connects actual
  GLTFLoader decoding, import publication, resource repository, scene graph,
  commands and history, verifying survivor identity, picking and transforms.
- **2.4.2:** new tests begin with an imported asset, two instances, a local
  override and a pending redo entry. Read failure, malformed GLB, texture
  decode failure, persistence failure after staging, and an ID collision all
  preserve the document, original bytes and history. Cancellation during read,
  decode and persistence is gated deterministically; late completion is ignored
  and staged bytes/private decoded resources are released. A superseded read
  cannot overwrite a later successful import.
- **2.4.2 parent changes:** a GLB and its scene descendant move between rotated,
  uniformly scaled parents and the scene root. Assertions verify known world
  positions, unchanged local transforms, undo/redo and atomic cycle rejection.
  Non-uniform ancestry disables gizmos while numeric editing remains valid.
  A real TransformControls test verifies local-axis movement after reparenting
  and a single undo entry. These changes use host document commands; the visual
  hierarchy authoring workflow remains in phase 3.
- `pnpm run test`: **114 tests pass across 13 files**, including 12 new tests.
- `pnpm run typecheck`, `pnpm run lint`, `pnpm run build`, formatting and Git
  whitespace checks pass. The existing bundle-size warning remains.
- Browser console: no warnings or errors during the acceptance flow. No TMOG
  service, database or upstream source change was required.

See the [acceptance report and repeatable procedure](../../phase-2.4-acceptance.md),
[two textured instances](../../evidence/phase-2.4/two-glb-instances.png) and
[the usable survivor](../../evidence/phase-2.4/surviving-instance.png).
Phase **2** is complete. Assembly composition followed in **3.1**, verified below.

The approved [GUI refinement plan](../2026-10-29-editor-gui/plan.md) is complete.
See the [implementation and verification report](../../gui-refinement.md).
Phase 3.4 consolidated acceptance is recorded below.

## 3. Nested assemblies, asset drafts, and overrides

- [x] **3. Complete reusable assemblies and safe linked-instance updates.**
  - [x] **3.1 Implement assembly composition.**
    - [x] **3.1.1** Create assemblies from selected objects; add/remove/reorder
          children and nest references to other assembly assets.
    - [x] **3.1.2** Expose existing imported mesh parts through an explicit
          conversion while preserving world appearance and assigning stable IDs.
    - [x] **3.1.3** Reject direct/indirect dependency cycles and keep duplicate
          occurrences of the same child asset individually addressable.
  - [x] **3.2 Implement asset-draft editing.**
    - [x] **3.2.1** Show the current scene/instance/asset context and isolate
          unpublished drafts from the live library.
    - [x] **3.2.2** Implement Save Asset, Discard, and Cancel, dirty indicators,
          and protection against losing pending edits on navigation.
    - [x] **3.2.3** Publish validated revisions atomically and register affected
          dependent assemblies/instances.
  - [x] **3.3 Implement property-level override reconciliation.**
    - [x] **3.3.1** Track explicit overrides by target ID/path, show inherited
          versus local values, and provide Reset to Asset.
    - [x] **3.3.2** Reconcile previous/new asset revisions with local values;
          preserve instance placement and intentional overrides.
    - [x] **3.3.3** Stage conflicts for removed/incompatible overridden targets;
          retain local data and provide explicit resolution instead of partial
          updates or silent deletion.
    - [x] **3.3.4** Make publication and propagation coherently undoable.
  - [x] **3.4 Validate and record phase evidence.**
    - [x] **3.4.1** Update a nested asset used twice in one assembly and by two
          scene instances; verify target identity and override precedence.
    - [x] **3.4.2** Verify rename/reorder stability, reset-to-inheritance,
          deletion conflicts, and undo/redo across a published update.

Context: specification sections 3.2 and 4; current prefab types and propagation
actions as comparison points, not proof that these requirements already work.
Exit: the library updates linked assemblies without losing local edits.
Subphases 3.1–3.4 and propagation acceptance are verified below.

### Phase 3.1 evidence — 2026-10-29

- **3.1.1:** an isolated full-screen composer supports blank assemblies, grouping
  scene selections, and composing a copy. Children reference library assets and
  support add/remove, sibling order, rename, local transforms, color, visibility,
  and world-preserving reparenting. Grouping replaces the selection with one
  instance, preserves source assets, and is one undoable command.
- **3.1.2:** explicit GLB conversion exposes existing Mesh parts as independent
  authored children and mesh definitions with immutable resource-part selectors.
  Actual-loader tests preserve world matrices, material/texture mappings, shared
  geometry, private materials, source bytes and undo. The source asset remains
  available and other instances remain linked to it.
- **3.1.3:** full-project validation rejects direct/indirect dependency cycles,
  invalid parents and duplicate identities. Repeated child references remain
  independently addressable after rename and reorder.
- `pnpm run test`: **130 tests pass across 15 files**, including 16 new tests.
  UI tests cover isolated edits, cancellation, stale-host rejection and decoded
  GLB conversion. Adapter tests reject shear/singular transformations explicitly.
- Typecheck, lint, core dependency boundaries, production build, formatting and
  Git whitespace checks pass. The existing bundle-size warning remains.
- Browser checks verify selection, nesting without a visual jump, child edits,
  creation, undo/redo, copy cancellation and ES labels; no console warnings/errors.
  GLB conversion is covered by automated tests, not a new browser upload run.

See the [assembly guide](../../phase-3.1-assemblies.md),
[composer evidence](../../evidence/phase-3.1/composer.png) and
[published scene](../../evidence/phase-3.1/scene.png).
**3.1** is complete. Asset-draft editing followed in **3.2**, verified below;
override reconciliation remains in **3.3**. This step publishes
new definitions only; it does not update existing asset revisions.
No shared TMOG or Timeline411 source was changed.

### Phase 3.2 evidence — 2026-10-29

- **3.2.1:** every library asset opens an isolated draft with project/library or
  scene-instance context, published revision, dirty indicator and affected counts.
  Assemblies share the child composer; primitives expose definition properties;
  imported GLB assets support name editing with their source preview.
- **3.2.2:** Save Asset publishes and resets to a clean draft; Discard restores the
  latest published definition. Closing or switching assets with pending changes
  presents Save/Discard/Cancel. Pending child fields and beforeunload are guarded.
- **3.2.3:** full-project validation precedes atomic revision publication. Transitive
  dependent assemblies and scene instances are registered in copied publication
  metadata available through DocumentStore.lastChange, including undo/redo direction
  and a change sequence. Stale and incompatible updates leave all live data intact.
- **147 tests pass across 17 files**, including 17 new core/component tests.
  They cover isolated editing, navigation, invalid/stale drafts, immutable commands,
  cycle/target rejection, dependency registration, preserved placement/overrides,
  actual GLB metadata/bytes and undo/redo. Prior tests remain green.
- Typecheck, lint, module boundaries, production build, formatting and Git whitespace
  checks pass. The existing bundle-size warning remains.
- Fresh-browser checks verify a draft cap transform, protected exit, publication to
  two linked instances, revision undo/redo, discard while switching assets, a
  primitive color update through its dependent assembly, and Spanish controls.
  The final fresh tab has no console warnings/errors.

See the [asset-draft guide](../../phase-3.2-asset-drafts.md),
[draft preview](../../evidence/phase-3.2/draft.png),
[leave guard](../../evidence/phase-3.2/unsaved.png), and
[published instances](../../evidence/phase-3.2/published.png).
**3.2** is complete. Its initial rejection-only behavior is superseded by
**3.3** staged conflict resolution, verified below.

### Phase 3.3 evidence — 2026-10-29

- **3.3.1:** explicit target-ID/property-path records, inherited/local indicators,
  typed nested-property editing and Reset to Asset. Equal-default values remain
  explicit. Node channels use whole vectors/quaternions; source GLB material
  inheritance is represented honestly.
- **3.3.2:** inner-to-outer definition overrides followed by scene overrides.
  Two revisions, repeated nested references, two instances, rename/reorder and
  reset are covered. Placement and mutable-material isolation are preserved.
- **3.3.3:** staged retained conflicts for missing/incompatible targets, explicit
  remap/discard for each record, collision rejection, Cancel and stale-project
  guards. No pending decision changes the library or scene.
- **3.3.4:** one publication transaction includes primary and reconciled dependent
  revisions, resolved overrides and impact metadata. One Undo/Redo restores or
  reapplies the complete authored state.
- **158 tests pass across 19 files**, including 11 new core/adapter/component tests.
  Actual GLB loading verifies nested material reset, private materials, shared
  geometry/textures and unchanged source bytes.
- Typecheck, lint, domain boundaries, production build, formatting and Git
  whitespace checks pass; the existing bundle-size warning remains.
- Browser checks cover local editing, deletion conflict, Cancel, remapping,
  revision 2, undo/redo, reset and ES labels. The inspector width was corrected
  after visual verification.

See the [override and conflict guide](../../phase-3.3-overrides.md),
[retained conflict](../../evidence/phase-3.3/conflict.png) and
[resolved scene](../../evidence/phase-3.3/linked-overrides.png).
**3.3** is complete; phase **3.4** consolidated acceptance is recorded below.
No shared TMOG or Timeline411 source was changed.

### Phase 3.4 consolidated acceptance — 2026-10-29

- **3.4.1:** the existing eight-test reconciliation suite was rerun as part of the full 199-test pass. Its fixture uses the same inner asset twice in one outer assembly and two scene instances. Repeated nested publications preserve explicit local position/material values while other occurrences inherit new values; instance placements stay unchanged. Additional assertions verify inner-definition, outer-occurrence and scene-override precedence.
- **3.4.2:** the same suite verifies stable IDs across rename/reorder, Reset to Asset, serialization, deletion conflict staging, cancel/remap/discard, stale publication and coherent undo/redo. The three override UI tests and contextual workspace tests also pass. Browser evidence from phase 3.3 is linked above; this checkpoint consolidates those scenarios with the current regression run.

Phase **3** is complete and its prerequisite for phase 4 is satisfied.

## 4. Rigid skeleton authoring, FK, and two-bone IK

- [x] **4. Complete the first-version rig authoring workflow, including IK.**
  - [x] **4.1 Implement rest-skeleton editing.**
    - [x] **4.1.1** Add, rename, parent, and remove bones; edit their origin,
          endpoint/orientation, length, and rest transform.
    - [x] **4.1.2** Show selectable bones and hierarchy feedback; separate
          Structure mode from Pose/Animation mode.
    - [x] **4.1.3** Validate parent cycles, invalid lengths, unsupported scale,
          and references affected by structural edits.
  - [x] **4.2 Implement rigid bindings.**
    - [x] **4.2.1** Bind each piece to one bone with a preserved rest offset;
          allow one bone to control multiple pieces.
    - [x] **4.2.2** Unbind/rebind without jumping where the transform is
          representable; keep semantic ownership and transform binding explicit.
    - [x] **4.2.3** Verify nested assembly placement is applied exactly once.
  - [x] **4.3 Implement FK and analytic two-bone IK.**
    - [x] **4.3.1** Support direct FK posing and two fixed-length segment chains
          with end-effector and pole controls.
    - [x] **4.3.2** Resolve targets in rig-local space, clamp unreachable goals,
          and handle straight/folded/collinear cases deterministically.
    - [x] **4.3.3** Display target, pole, chain, and reach feedback with numeric
          input alternatives to 3D manipulation.
    - [x] **4.3.4** Enforce one transform writer per controlled chain and
          validate conflicting/cyclic constraints.
  - [x] **4.4 Validate and record phase evidence.**
    - [x] **4.4.1** Test length preservation, attainable end positions,
          unreachable targets, pole direction, singularities, and transformed
          parent assemblies with numerical tolerances documented in the tests.
    - [x] **4.4.2** Build and pose an articulated arm, then undo its binding and
          rest edits; verify that preview did not mutate rest data.

Context: specification section 5 and its Blender references. Exit: an author
can build a rigid articulated object and control it through FK and two-bone
IK. Imported skeletal playback alone is not sufficient. Phase 4 validation
is recorded below.

### Phase 4 implementation evidence — 2026-10-29

All tasks 4.1–4.4 are verified. See the [rig authoring guide](../../phase-4-rigging.md) for controls, contracts, limitations and screenshots.

- **4.1:** the existing inspector creates a rig, edits a selectable bone hierarchy, names, parents, rest origin/orientation and length, and separates Structure from transient Pose. Reparenting preserves world rest placement. Domain validation rejects cycles, invalid lengths, unsupported scale and dangling references atomically.
- **4.2:** direct definition pieces, including complete nested assemblies, bind to one bone with a preserved rest offset; one bone can drive multiple pieces. Rebind/unbind and rest edits preserve authored placement. Semantic ownership remains unchanged. Nested parent translation, rotation and uniform scale are applied exactly once.
- **4.3:** deterministic analytic two-bone IK provides target/pole handles and numeric controls, reach/clamp feedback and fixed segment lengths. FK rotation input and gizmos are available for FK-owned bones. Active IK chains reject competing writers; independent rig-local controls avoid feedback cycles.
- **4.4:** 14 mathematical/contract tests, four rig inspector tests and a real TransformControls cancellation regression pass. The two-piece arm fixture verifies lengths to eight decimal places and endpoint error below 0.0000001 units. The browser flow creates and poses a two-bone rig, tests FK in context, undoes binding/rest edits and restores both linked instances to rest. Preview changes neither serialized rest nor authored history.
- **Checks:** 199 tests in 27 files pass; core/app TypeScript, lint and module boundaries, production build and formatting pass. The existing Vite bundle-size warning remains. No shared TMOG or Timeline411 source was changed.

Phase **4** is complete. Pose preview does not author clips; phase **5** remains outstanding.

### 4.5 Follow-up: imported GLB skeletons and clip preview

- [ ] **4.5 Complete imported skeleton support and visual acceptance.**
  - [x] **4.5.1** Accept and validate GLB skins, retain source clips and serializable metadata.
  - [x] **4.5.2** Isolate cloned skeletons, materials and animation state per occurrence; preserve shared immutable resources and disposal.
  - [x] **4.5.3** Expose skeleton identification and transient clip selection, play/pause, seeking and rest reset in the inspector.
  - [ ] **4.5.4** Complete verification.
    - [x] **4.5.4.1** Verify invalid data, deformation, independent copies, unnamed targets, resource lifetime, serialization, undo, the import dialog and actual supplied files.
    - [ ] **4.5.4.2** Finish the two-copy browser placement/isolation scenario. Character/fox texture rendering and playback are now verified by 5.1.4.

Automated evidence: **205 tests in 29 files** in the full run, followed by
**12 passing tests in 3 files** after adding two regression cases. The real
character imports with 11 bones and three clips; both byte-identical fox files
import with 32 bones and one clip. CPU sampling is finite. The headless fox
check substitutes its image texture, so it does not verify texture appearance.
The original browser attempt stopped at URL verification. Phase 5.1.4 later
verified real character/fox rendering and playback in isolated Chromium; the
separate two-copy placement/isolation visual scenario is still pending.

See the [imported skeleton guide](../../phase-4.5-imported-skeletons.md) for the
workflow, limits and evidence. Imported MeshObjects retain their skeleton and
clips; they are not converted into editable rigid rigs. Timeline411 authoring
remains phase 5.

### 4.6 Follow-up: legacy specular/glossiness materials

- [x] **4.6.1** Identify the supplied butterfly's required legacy material extension.
- [x] **4.6.2** Support its BRDF inputs, textures and clone lifetime in the Three.js adapter without rewriting source bytes.
- [x] **4.6.3** Verify material regressions and import/play the actual file with real image decoding and shader compilation.
- [x] **4.6.4** Complete regression/build/lint/format checks and record evidence.

All 215 tests in 30 files pass; core/app TypeScript, production build, lint,
module boundaries, formatting and whitespace checks pass. The existing bundle-size
warning remains. No shared TMOG or Timeline411 source was changed.

See the [legacy material guide](../../phase-4.6-legacy-materials.md). Browser
verification uses an isolated Chromium test session with WebGL2/SwiftShader;
the butterfly displays its textures and plays its 9.6-second clip without
JavaScript or shader errors. This material compatibility extension does not
complete Timeline411 authoring or the separate outstanding 4.5 visual checklist.

## 5. Multiple animation clips with Timeline411

- [ ] **5. Complete asset-local animation authoring and independent playback.**
  - [ ] **5.1 Implement clip collection and authoring bindings.**
    - [x] **5.1.1** Create, rename, duplicate, select, and remove clips with
          stable clip IDs and Timeline411 sheets. See the [collection guide](../../phase-5.1.1-animation-collections.md).
      - [x] **5.1.1.1** Stable-ID collection contracts, source overlays and suppression, independent copies and legacy compatibility.
      - [x] **5.1.1.2** New/Duplicate/Rename/Delete controls, named forms, validation, deletion confirmation and empty states.
      - [x] **5.1.1.3** Scene/draft publication, history and referenced-clip protection.
      - [x] **5.1.1.4** Complete automated, browser and build verification.
      - [x] **5.1.1.5** Record evidence and update the documentation.
    - [ ] **5.1.2** Add selected Scene/assembly instances, bones, and IK controls to the open scope timeline;
          edit keyframes, duration, frame grid, and supported easing curves.
      - [x] **5.1.2.1** Move animation collection management to an Inspector list above Rig.
      - [x] **5.1.2.2** Add selected Scene/assembly instances with stable IDs and undoable references; activate properties individually (5.1.6).
      - [x] **5.1.2.3** Preview instance tracks, reveal/highlight selection and restore authored transforms.
      - [x] **5.1.2.4** Complete automated/browser verification and the [instance track guide](../../phase-5.1.2-instance-tracks.md).
      - [ ] **5.1.2.5** Add authored rigid-rig bone and IK control target authoring and evaluation integration; imported bone editing is covered by 5.1.6.
    - [ ] **5.1.3** Add Insert Pose as one undoable multi-channel edit and
          preserve the distinction between rest data, static values, and keys.
    - [x] **5.1.4** Deliver the accepted [imported animation workbench](../../phase-5.1.4-imported-timeline.md).
      - [x] **5.1.4.1** Full-height sidebars, central viewport and resizable Timeline411.
      - [x] **5.1.4.2** Serializable GLB clip import with stable bone/node bindings.
      - [x] **5.1.4.3** Editable keys, easing, scrubbing and isolated preview.
      - [x] **5.1.4.4** Save/discard, guarded navigation and undoable asset publication.
      - [x] **5.1.4.5** Automated and real-browser evidence and compatibility checks.
    - [x] **5.1.5** Deliver [asset content editing and timeline scopes](../../phase-5.1.5-asset-scopes.md).
      - [x] **5.1.5.1** Serializable private mesh elements, imported assemblies, Scene clips and legacy migration.
      - [x] **5.1.5.2** Mesh element selection, transforms/materials, origin-relative publication and history.
      - [x] **5.1.5.3** Canonical imported Assembly3D/RiggedAssembly classification and intact skeleton rendering.
      - [x] **5.1.5.4** Scope-owned timeline: selection retains scope; entering an asset changes scope.
      - [x] **5.1.5.5** Automated regression, real-browser selection/gizmo/clip evidence, builds and documentation.
    - [x] **5.1.6** Deliver [component editing and on-demand timeline rows](../../phase-5.1.6-component-editing.md).
      - [x] **5.1.6.1** Reference-only addition, native property catalog and collapsed, lazily mounted rows/keyframes.
      - [x] **5.1.6.2** Independent MeshObject copies in either context with private IDs, undo and publication.
      - [x] **5.1.6.3** Imported component hierarchy, selectable meshes/bones and isolation with intact skin bindings.
      - [x] **5.1.6.4** Base overrides, Animation transform keys, controller/gizmo integration and selection synchronization.
      - [x] **5.1.6.5** Automated/browser verification, production/compatibility builds and documentation.
  - [ ] **5.2 Complete quaternion/interpolation integration.**
    - [x] **5.2.1** Prove a quaternion value/interpolator path through the core
          and its editor; verify normalization and shortest-path interpolation.
    - [x] **5.2.2** Preserve existing document and Euler-track behavior. Close
          this investigation with round-trip and interpolation regression tests,
          not merely a viewport demonstration.
    - [x] **5.2.3** Import and edit glTF CUBICSPLINE tangents without changing interpolation.
          See [CUBICSPLINE curves and timeline events](../../phase-5.2.3-cubicspline-and-timeline-events.md).
  - [ ] **5.3 Implement isolated runtime evaluation.**
    - [ ] **5.3.1** Give each instance independent playback time and pose;
          keep shared definitions immutable to players.
    - [ ] **5.3.2** Evaluate controls before IK and rigid attachments after IK;
          restore authored state when leaving preview.
    - [ ] **5.3.3** Verify that arbitrary seek produces the same pose as forward
          evaluation at the same time without accumulating transform deltas.
  - [ ] **5.4 Implement deterministic nested clip schedules.**
    - [ ] **5.4.1** Model child clip references, start offsets, and local-time
          mapping separately from gameplay event rules.
    - [ ] **5.4.2** Derive child poses from parent time and enforce ownership
          between scheduled and independent playback; diagnose overlaps/cycles.
    - [ ] **5.4.3** Close the investigation with equivalent poses after direct
          seek, continuous playback, pause, and loop boundaries for a nested example.
  - [ ] **5.5 Validate and record phase evidence.**
    - [ ] **5.5.1** Animate Idle and Wave on a rig, including IK control tracks,
          and run different clips/times on two linked instances.
    - [ ] **5.5.2** Verify rename/update stability, undo/redo, clip duplication,
          snapshot round trips, and existing TMOG Timeline411 regressions.

Context: specification section 6.1; Timeline411 evaluator, property types,
player, object API, view, and existing editor integration tests. Exit: several
editable clips work with independent instances and deterministic nested timing.
Phase 5 validation has not run.

### 5.1.5 Evidence — 2026-10-30

237 tests in 36 files pass. Production and compatibility builds, TypeScript,
lint and dependency boundaries pass. Chromium verifies the real character GLB
as RiggedAssembly, scoped selection/entry, edited clip save/reopening/playback,
Scene collection isolation, static textured submesh picking, gizmo dragging and
undo, numeric position/rotation/scale, Save Asset and reopening. Source bytes
remain unchanged. See the [guide and screenshots](../../phase-5.1.5-asset-scopes.md).
Scene/assembly target authoring, rigid-rig channels and nested playback remain
unchecked in 5.1.2/5.3/5.4. No shared Timeline411 source changes were needed.

### 5.1.1 Evidence — 2026-10-29

The [collection guide](../../phase-5.1.1-animation-collections.md) records contracts,
controls and evidence. New, duplicate, rename, select and delete work with stable
IDs for imported and authored asset clips. Scene publication and draft Save Asset
are reversible; deleted source clips stay suppressed while the GLB stays intact.
229 tests in 34 files pass, followed by 7 targeted keyboard/history tests. TypeScript,
lint, production/compatibility builds, formatting and whitespace checks pass.
The real-character browser flow verifies all operations, isolated copy edits,
dirty guards, publication and playback. No new shared Timeline411 changes.

### 5.1.4 Evidence — 2026-10-29

The [workbench guide](../../phase-5.1.4-imported-timeline.md) records the new layout,
editable GLB tracks, publication workflow, source preservation and scope limits.
220 laboratory tests and 134 shared Timeline411/TMOG tests pass. Targeted checks
also pass after the row-window optimization. TypeScript, lint, production and
compatibility builds pass. Real character, fox and butterfly clips render/play;
character editing, both save workflows, undo/redo and resizing are verified.
Quaternion integration preserves the existing Euler/document tests. Phase 5
remains open for authored rig clips, IK channels, CUBICSPLINE and nested schedules.

## 6. Events, portable projects, and integration readiness

- [ ] **6. Complete the first-release behavior and acceptance demonstration.**
  - [ ] **6.1 Implement event-driven animation control.**
    - [ ] **6.1.1** Add declarative rules for object click, custom event, clip
          completion, and timeline-marker sources with explicit instance targets.
    - [ ] **6.1.2** Implement play/stop/emit actions and explicit replacement
          policies; distinguish completion from pause/stop.
    - [ ] **6.1.3** (Timeline markers on authored clips, rule sources and Test Scene
          dispatch for rule-started clips done on 2026-12-09; default looping clips,
          custom events and emit remain.) Dispatch markers once per crossing/iteration, handle large
          time steps, suppress gameplay events on seek, and diagnose invalid rules.
    - [ ] **6.1.4** Bound queued event chains, report cycles, and expose an event
          log; Test Scene is isolated from editing and restores authored state.
  - [ ] **6.2 Implement portable project packages.**
    - [ ] **6.2.1** Export a versioned manifest plus all required model/texture
          bytes, asset definitions, rigs, clips, rules, and overrides.
    - [ ] **6.2.2** Validate package versions, paths, IDs, and resource references
          before replacing the active project; failure preserves current data.
    - [ ] **6.2.3** Import into an empty session and verify appearance and
          behavior without relying on the original object URLs or cached resources.
  - [ ] **6.3 Document and verify TMOG integration boundaries.**
    - [ ] **6.3.1** Map domain identities to graph/prefab/Drive references and
          assess existing Timeline snapshots and Rules integration points.
    - [ ] **6.3.2** Demonstrate host injection with an in-memory adapter and
          document the embed/startup contract without adding production endpoints.
    - [ ] **6.3.3** List remaining production frontend/backend work separately;
          do not declare #511 or production integration complete from the lab demo.
  - [ ] **6.4 Run the end-to-end acceptance scenario.**
    - [ ] **6.4.1** Build a robot from primitives and an imported piece; create
          an arm skeleton, rigid bindings, and a two-bone IK control.
    - [ ] **6.4.2** Save the robot asset and create two named instances. Override
          one instance's material color.
    - [ ] **6.4.3** Author Idle and Wave; trigger Wave on only the clicked robot,
          emit a marker, and return to Idle using a completion rule.
    - [ ] **6.4.4** Publish an asset change; verify both linked instances receive
          it while the local color and independent playback remain intact.
    - [ ] **6.4.5** Export and import the project into an empty session; repeat
          the interaction and check a nested synchronized-clip example.
  - [ ] **6.5 Complete release checks and documentation.**
    - [ ] **6.5.1** Run targeted unit/component tests and the full acceptance
          flow; record commands, results, and remaining limitations.
    - [ ] **6.5.2** Verify keyboard access, empty/error/conflict states, i18n
          parity, and the standalone lab build.
    - [ ] **6.5.3** Finish the startup, asset-editing, rigging, animation, event,
          and export/import guides in English; update these documents to reflect
          the delivered implementation before marking the phase complete.

Context: specification sections 3.1, 6.2, and 7; Timeline411 event-track tests;
the existing prefab, Drive attachment, and Rules contracts. Exit: the full demo
passes from an empty session and from an imported package. Phase 6 validation
has not run.

## Validation commands and evidence policy

K511 contains the phase 1 workspace. Verified root scripts are `typecheck`,
`lint`, `test`, `test:upstream`, `build`, `build:compatibility`, `format:check`,
and `dev`. Connect dependencies with `pnpm run setup "C:/Users/elsur/projects/tmog"`.
The [README](../../../README.md) contains the complete startup procedure.

Once the laboratory tooling is installed, run documentation checks from the
K511 repository root:

```bash
pnpm exec prettier --check docs/plans/2026-10-28-3d-editor-lab/*.md
git diff --check
```

The following existing compatibility checks belong to TMOG. Run them from
`C:/Users/elsur/projects/tmog` when changing or validating shared dependencies;
these full-application commands are separate from K511's verified consumer checks:

```bash
pnpm --filter tmog-frontend-react exec vitest run src/features/timeline/tests
pnpm --filter tmog-frontend-react exec vitest run src/features/game-editor/components/TimelinePanel
pnpm --filter tmog-frontend-react exec eslint src --ext ts,tsx --report-unused-disable-directives --max-warnings 0
pnpm --filter tmog-frontend-react run tsc
pnpm --filter tmog-frontend-react build
pnpm -w lint
git diff --check
```

For phase 1, run the timeline compatibility tests before and after dependency
extraction. For later phases, add focused tests for each phase's invariants and
run the affected packages' checks. The TMOG root `pnpm -w lint` currently delegates
to DS lint; it is not a substitute for frontend or new-package lint/type checks.
Use the referenced TMOG Playwright guidance when implementing the acceptance E2E flow;
the standalone lab flow must not acquire a Phoenix/authentication dependency.

Record correctness and resource-lifetime evidence before broader performance
optimization. Measure representative nested scenes and multiple rigged instances,
document the fixture/hardware, and report results without inventing an agreed
frame-rate or maximum-scene-size target.

## Documentation baseline

The checked discovery/decision tasks refer to the conversation and source
inspection at the recorded baseline. Checked phase 1 tasks refer to the
implementation and evidence in section 1.7. Existing unrelated files in TMOG,
including the #511 draft, are outside this implementation.

### 5.1.2 Instance increment evidence — 2026-10-30

Inspector Animations now owns collection management; the center retains the shared
timeline and compact controls. Scene and assembly instances can be added with
position/rotation/scale keys. Selection highlights/reveals existing rows without
duplicates. 244 K511 tests, 135 upstream tests, targeted preview-isolation tests,
TypeScript/lint/format checks, production and compatibility builds pass.
Chromium verifies body/cap tracks, interpolated preview, persistence/reopening,
scope isolation and real character.glb regression without browser errors.
See the [guide and screenshots](../../phase-5.1.2-instance-tracks.md).
The parent 5.1.2 checkbox stays open for bone/IK authoring; 5.3/5.4 retain runtime
scheduling and nested playback work.

### 5.1.6 Component editing evidence — 2026-10-30

The [component guide](../../phase-5.1.6-component-editing.md) records reference-only
target addition and native property activation, private MeshObject copies, imported
component selection/isolation, Base overrides and Animation transform keying.
253 K511 tests and 136 upstream tests pass, plus 19 focused runtime regressions.
Actual character.glb is verified in Chromium without browser errors. TypeScript,
lint, formatting, production and TMOG compatibility builds pass. Shared Timeline411
adds opt-in initial collapse/lazy keyframe DOM while preserving its default behavior.
Rigid-rig bone/IK channels, Insert Pose and nested playback remain unchecked.
