# K511 3D editor • Agent handoff

This guide describes the editor as implemented through **5.1.6**. Start with the running lab, reproduce the examples below, then follow the links to the code that owns each operation. An assembly can be animated in its parent and own several internal animations at the same time. The editing scope determines which collection the author sees. Synchronized playback between a parent clip and a child clip is the next runtime problem, tracked separately in phase 5.4.

| Read in order                                           | What you should be able to do afterwards                                                                        |
| ------------------------------------------------------- | --------------------------------------------------------------------------------------------------------------- |
| 1. This guide                                           | Reconstruct the working source, run it and recognize the acceptance scenarios.                                  |
| 2. [Assets, library and rigging](assets-and-rigging.md) | Choose an asset type, publish a shared edit, import a GLB and manipulate a skeleton in the UI.                  |
| 3. [Timeline411 and nested clips](timeline411.md)       | Bind a target, activate a channel, evaluate a pose, save the clip and navigate between parent and child scopes. |
| 4. [TMOG integration](tmog-integration.md)              | Identify host services, keep existing page timelines compatible and locate the remaining integration work.      |

## 1. Reconstruct this version

The **source handoff ZIP** contains the K511 working source, workspace configuration, lockfile, tests, historical evidence and this documentation. Its root is the K511 project root. A second input is a TMOG source checkout containing Timeline411 and the TMOG Design System. The previously delivered web deployment ZIP contains compiled JS/CSS and is intended for serving the editor.

The source handoff was prepared on 2026-11-15 from the K511 working tree based on `4d3f04ad9d321d4f2ba2507ef0d55a844e8a6832`. The implementation extends that commit with local changes. Use the supplied source tree or a later commit that contains those changes. For the matching TMOG dependency use base `c9da6b72cf31cf1cf9d83b1062522b359afc16be` plus the [six-file Timeline411 patch](tmog-timeline411.patch). It contains the atomic quaternion integration and changes for selection, folding and virtual rows. A plain checkout of either base alone omits part of this version.

### 1.1 Connect the two source trees

On the original Windows machine, K511 lives at `D:/Trabajo/Proyectos_LEGION/26_200_Kaizen/Tarea511_skeletal3D/_Repos/K511_skeletal3D` and TMOG at `C:/Users/elsur/projects/tmog`. On another machine, extract the source ZIP anywhere and obtain the TMOG checkout separately. The commands below use the extracted K511 root as the current directory. Set `$tmog` to a **dedicated TMOG checkout at the base above** when reconstructing the original version.

```powershell
$tmog = 'C:/path/to/tmog'
$patch = (Resolve-Path './docs/handoff/tmog-timeline411.patch').Path
git -C $tmog rev-parse HEAD
git -C $tmog apply --reverse --check $patch
```

If the reverse check succeeds, the dependency already contains the changes. If it fails on a fresh checkout of the documented base, apply the patch once:

```powershell
git -C $tmog apply --check $patch
if ($LASTEXITCODE -eq 0) { git -C $tmog apply $patch }
```

If both checks fail on a different revision, compare the six patch paths against the host source before porting. A modern host may already provide some of the capabilities.

Build the host Design System if its packages lack `dist/index.js`. Use the package manager declared in each repository: the recorded TMOG root pins pnpm 9.14.2, whereas K511 pins pnpm 11.25.0. The lab was developed with Node 24.14.0. From the **TMOG root**, use its install/build workflow:

```powershell
pnpm install --frozen-lockfile
pnpm run build:frontend-ds
```

From the **K511 root**, with the same absolute TMOG path:

```powershell
pnpm install --frozen-lockfile
pnpm run setup "$tmog"
pnpm run dev
```

Open `http://127.0.0.1:5110/`. The editor stores the document and resource bytes for this session. Reloading starts an empty project. Setup creates local junctions or symlinks in `.external/` and records their source in `.local/upstream.json`. They are regenerated on the destination machine. If setup reports a missing built DS package, inspect its named directory in TMOG. [Setup implementation](../../scripts/setup.mjs) · [Aliases](../../scripts/aliases.mjs)

### 1.2 Verify the reproduction

From the K511 root:

```powershell
pnpm run typecheck
pnpm run lint
pnpm run test
pnpm run test:upstream
pnpm run build
pnpm run build:compatibility
```

The release checkpoint recorded **253 K511 tests in 42 files** and **136 upstream tests in 25 files**. The upstream command covers the shared engine/view and four existing game-editor suites. The compatibility build compiles the real TMOG TimelineLevel consumer and the shared HTML view. [Recorded evidence](../phase-5.1.6-component-editing.md) · [Compatibility build entries](../../vite.compatibility.config.ts)

On 2026-11-15 the handoff ZIP was extracted to a different path. Applying the supplied Timeline411 patch to the clean TMOG base reproduced all six changed files. In that workspace 40 focused K511 checks passed, including the TypeScript example from this guide set, along with all 136 upstream tests. The production and compatibility builds succeeded. This run reused installed dependencies and built DS packages from the host machine. The install commands above describe how to supply them on another machine.

For a static server under `/k511/`, run `pnpm run typecheck` and `pnpm exec vite build --base ./` from K511. Serve the **contents** of `packages/editor3d-lab/dist/` over HTTPS, with `index.html` next to `assets/`. HTTPS provides the secure browser context used by `crypto.randomUUID()`.

## 2. Follow an edit through the modules

| Layer                | Responsibility and entry point                                                                                                                                                                                                                                                                                                     |
| -------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Serializable domain  | Project, asset definitions, placements, target addresses, validation and schema migration. Commands enter document history. [Model](../../packages/editor3d-core/src/model.ts) · [Validation](../../packages/editor3d-core/src/validation.ts) · [History](../../packages/editor3d-core/src/history.ts)                             |
| Shared content       | Library organization, revisioned asset drafts, publication, dependent instances and conflict reconciliation. [Library commands](../../packages/editor3d-core/src/libraryCommands.ts) · [Draft publication](../../packages/editor3d-core/src/assetDraft.ts) · [Conflicts](../../packages/editor3d-core/src/publicationConflicts.ts) |
| Three.js adapter     | Resolve a definition into an occurrence, apply transforms, clone skins, share resources, pick and manipulate objects. [Scene graph](../../packages/editor3d-three/src/sceneGraph.ts) · [Viewport](../../packages/editor3d-three/src/viewport.ts)                                                                                   |
| Animation            | A small K511 package forwards core/view imports to TMOG. K511 supplies target binding, evaluation and publication. [Core bridge](../../packages/timeline411/src/core.ts) · [View bridge](../../packages/timeline411/src/view.ts) · [Editor controller](../../packages/editor3d-lab/src/ImportedTimeline.tsx)                       |
| React application    | Mount the standalone lab or inject a host document store and resource repository. Workspace owns navigation, selection and drafts. [EditorLab](../../packages/editor3d-lab/src/EditorLab.tsx) · [Workspace](../../packages/editor3d-lab/src/Workspace.tsx)                                                                         |
| UI and Design System | Shared blue panel headers, accessible hierarchy, resizable splitters, orientation gizmo, library preview, viewport Item transforms, orthographic/perspective controls, ES/EN and undo/redo. [GUI decisions](../gui-refinement.md) · [Shared controls](../../packages/editor3d-ds/src/index.ts)                                     |

Follow three kinds of state when adding a feature. JSON describes the authored project. Session state holds open scopes, selection, draft history and current clip. Three.js objects, decoded resources, player clocks and preview poses exist at runtime. A successful gizmo edit commits in the correct scope. Playback and scrubbing update render state. [Foundations](../phase-1-foundations.md)

## 3. Acceptance walkthrough for the receiving agent

| Exercise                                                                                                                                                            | Visible result                                                                                                                                                    |
| ------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Load the example scene. Select Tower A and create a Scene clip. Add the selection and activate position with the row's **+**.                                       | The timeline belongs to Scene. A newly added object has zero property tracks until activation.                                                                    |
| Double-click Tower A, create an internal clip, select body and add its reference. Expand position and edit a key. Save animation, then Save Asset. Return to Scene. | Body is a target inside the tower. Scene still has its own clip and can target the tower placement. Reopening either scope restores that scope's edit.            |
| Open Blue block from the Library, add Orange sphere from the Library and move the sphere away from the origin. Save the asset and inspect a linked occurrence.      | Blue block contains two private mesh elements with one shared asset origin. The source Orange sphere remains an independent library definition.                   |
| Import the supplied [two-bone GLB](two-bone.glb). Double-click its Library item, select Tip in Instances, and follow the Base/Animation exercise.                   | Type is RiggedAssembly, Root and Tip appear in the hierarchy, and the internal collection includes bend and lift. The gizmo and inspector move the selected bone. |
| Create a second assembly made from rigid pieces, build a connected two-bone arm, bind the pieces, then drag a target and pole in Pose.                              | The pieces follow the solved arm. Reopening Structure shows the authored rest skeleton. [Detailed steps](assets-and-rigging.md)                                   |

The included GLB is generated from K511's [original fixture](../../tests/skinnedGlbFixture.ts). For static materials use the [textured parts GLB](../../tests/fixtures/textured-parts.glb). The earlier character, fox and butterfly runs are documented with screenshots and observed clip counts. [Imported skeletons](../phase-4.5-imported-skeletons.md) · [Legacy materials](../phase-4.6-legacy-materials.md) · [Component editing](../phase-5.1.6-component-editing.md)

## 4. Resume development

Use the [numbered plan](../plans/2026-10-28-3d-editor-lab/plan.md) as the completion ledger and the [specification](../plans/2026-10-28-3d-editor-lab/spec.md) for intended behavior. A checked subtask records delivered behavior. The first open authoring task after this checkpoint is **5.1.2.5**, targeting FK bones and IK controls on a rigid rig created in K511. Imported bone keying is already available. **5.1.3** is Insert Pose, **5.2.3** is CUBICSPLINE, **5.3–5.5** cover isolated players and deterministic nested schedules, and **6** covers events, project transfer and acceptance. **4.5.4.2** also retains its specific visual check on two separately placed skinned copies. For older guides, use 5.1.5 and 5.1.6 for the current scope, asset classification and row behavior.
