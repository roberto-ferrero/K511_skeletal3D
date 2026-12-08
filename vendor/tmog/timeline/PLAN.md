# Timeline 411 integration plan for TMoG

Updated: 2026-10-15. Milestones A, B, and C are implemented. Phases 3.1–3.6 and
4.1–4.2 are complete; phase 5 remains pending. Historical validation of A/B/C
includes a pre-existing global TypeScript limitation verified by comparison.
New validation after the MR !539 rebase is tracked separately in
[`docs/plans/411-timeline-mr539-review.md`](../../../../docs/plans/411-timeline-mr539-review.md).
Player execution (#817) and Rules Engine integration (#818) are outside MR !539.
The dated records below describe the revisions tested then, not a fresh run.

**Initial-state rule (2026-09-16, extended by persistence):** a new level's
editor timeline starts empty. The Torus Knot example used for the first
validation is no longer loaded. A level with a saved snapshot now loads it.

## Agreed objective and scope

Add a **Timeline** tab next to **Behaviors** in the game editor's lower central
panel. First integrate the working timeline, then bind its tracks to the
editor's 3D objects.

Decisions confirmed by the user:

- The first milestone was validated with example data. At the user's request
  on 2026-09-16, each editor timeline starts **empty**, without demonstration
  objects, tracks, or keyframes; without an additional 3D viewer or modifications
  to the project's real objects.
- Persistent saving was scheduled for a later integration and is now implemented
  in phases 4.1–4.2 with explicit Save, not autosave.
- Each **page/level has its own timeline**, independent of the others.
- This document records progress, decisions, and actions performed.
- 411's own code, tests, examples, documentation, and this plan are concentrated
  in `tmog-frontend-react/src/features/timeline`, with the core in `core/` and
  view in `view/` (2026-09-17 decision, replacing the initial package).
- First milestone: pause when hiding the tab or changing levels, retain edits
  in memory during the editor session, and restore example data when reopening
  the project (confirmed on 2026-09-15). The 2026-09-16 request replaces restoring
  the example with an empty timeline; pausing and temporary retention during the
  visit remain. Phase 4 later adds saved-snapshot recovery.
- **Do not create any commit without a specific user instruction** (instruction
  of 2026-09-16). Preparing files in the index does not authorize committing,
  merging, or publishing changes. Later explicitly authorized deliveries are
  recorded in their own plans.
- 3D scope confirmed on 2026-09-16: local position, rotation, and scale of
  `object3d`; an empty timeline per level and a button to add the Scene selection.
  Pause preserves the pose; hiding, changing levels, or entering game mode
  restores the editor transform. End preview before editing with Inspector/gizmos;
  preserve deleted objects' tracks as missing and do not automatically copy
  animation when duplicating objects.
- Confirmed 3.2 clarification: starting an interaction in the viewport or
  Inspector ends preview and restores the pose, including moving the camera.
  Play or changing time in Timeline previews again. Phase 3.3 below supersedes
  this restoration-on-interaction rule.

## Agreed location and organization

Current decision accepted by the user on 2026-09-17: Timeline is a frontend
feature. Canonical folder:
`tmog-frontend-react/src/features/timeline`; this document lives in its `PLAN.md`.
Destination paths in the plan are relative to the TMoG root.

```text
tmog-frontend-react/src/features/timeline/
├── core/                 TypeScript engine and utilities without a renderer
├── view/                 HTML/SVG view, curve editor, and CSS
├── tests/
├── docs/
├── examples/
│   ├── example.ts
│   ├── state.json
│   └── original/         Demo archive, not executed in the editor
├── tsconfig.json
├── README.md
└── PLAN.md
```

- `core/` imports neither React, Three.js, the view, nor TMoG stores. It retains
  the model, playback, evaluation, editing, serialization, and pure utilities.
- `view/` depends on `core/`. The frontend imports modules directly and loads
  the view on demand; the `@tmog/timeline-411` package no longer exists.
- The React container, sessions, 3D adapter, and Dockview registration remain
  in `game-editor`; translations remain in i18n. The core knows none of them.
- Tests and dependencies are managed from the frontend, with TMoG's lockfile.
  No separate Timeline package installation or prebuild is required.
- Source examples and documents remain as references. The original demo is
  excluded from TypeScript and ESLint. New editor timelines still start empty.
- `docs/source-manifest.json` retains source hashes and maps source paths to
  their current locations; those hashes do not describe the TMoG adaptations.
- Persistence required backend work, now delivered with #781 and the frontend
  adapter in phase 4. Moving files in phase 3.6 itself changed neither saving
  behavior nor user data. The core remains independent of React and persistence.

**History:** on 2026-09-15, `packages/timeline-411` was selected and implemented
in phase 1.2. Phase 3.6 replaces that organization. References to that package
in completed-phase records describe the state and commands at that time;
consult this section and `README.md` for current paths and commands.

## Maintaining this document

- `[ ]` = pending. `[*]` = complete. This notation is intentional even though
  some Markdown viewers do not render it as an interactive checkbox.
- Change to `[*]` only after meeting the subphase's completion criterion.
- Complete its record with date, decisions, actions, affected files, and
  validation results. Do not present planned commands as already executed.
- If a subphase is partial, retain `[ ]` and note progress and the blocker.
- If scope changes, record the reason and the user's decision before updating
  dependent phases.
- A main phase ends when all its subphases are complete.

## Verified technical context

### Repositories

- Destination: `C:/Users/elsur/projects/tmog`, active frontend `tmog-frontend-react`.
- Inspected local source:
  `D:/Trabajo/Proyectos_LEGION/26_200_Kaizen/Tarea411_Timeline/_Repos/K411_theatrejs`.
- The initial source review found branch `main`, commit `0357b66`, and additional
  local changes, including events. That commit alone does not represent all
  inspected code. Phase 1.2 fixed the complete version at
  `13f1b7fb4bf8db1caffb1893c804fd480df2c7d1`.

### Integration points

| Area              | Evidence and purpose                                                                                                                                               |
| ----------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| Editor tabs       | `tmog-frontend-react/src/features/game-editor/pages/GameEditor.page.tsx` uses Dockview. Behaviors is registered below Viewport and initially shows a placeholder.  |
| Active panel      | `tmog-frontend-react/src/features/game-editor/stores/usePanelStore/index.ts` identifies the focused panel.                                                         |
| Shortcuts         | `tmog-frontend-react/src/app/editor-shortcuts.ts` defines global undo/redo; coordinate them with 411 history.                                                      |
| Scene             | `tmog-frontend-react/src/features/game-editor/components/Viewport/index.tsx` uses React Three Fiber and synchronizes the editor scene.                             |
| Identity and data | `tmog-frontend-react/src/shared/types/pageGraph.ts` contains page and block identifiers.                                                                           |
| Synchronization   | `tmog-frontend-react/src/features/game-editor/stores/useGameEditorStore/index.ts` applies graph operations and sends them over the socket.                         |
| 411 core          | `src/timeline411/timeline.ts` offers creation, evaluation, bindings, serialization, and events. Paths in this row and below are relative to the source repository. |
| 411 view          | `src/timeline411/htmlView.ts` offers `mount`, `unmount`, `dispose`, and resizing with `ResizeObserver`.                                                            |
| Demo              | `src/timeline411Bootstrap.ts` connects an example scene; it is not the final TMoG adapter.                                                                         |
| Events            | `src/timeline411/eventTracks.ts` and `timeline.ts` contain event tracks and `event:trigger` in the inspected local copy.                                           |

The demo declares Three.js `^0.142.0`, and TMoG declares `^0.175.0`. Separate the
411 library from the demo and check its actual dependencies to avoid adding
another Three.js instance or starting Theatre Studio. The initial review was
static; phase 1.2 and 2 records contain tests and mounting checks run later.

## Milestones and order

1. **Preparation:** obtain a reproducible version and an integrable module.
2. **Milestone A — Timeline included:** working tab with example data.
3. **Milestone B — Bound objects:** animate real objects per page/level.
4. **Milestone C — Saving:** recover timelines and bindings when reopening a project.
5. **Milestone D — Events and full integration:** connect events, verify agreed
   playback behavior, and complete combined validation.

Milestone A can be delivered and reviewed before the others begin.
Analysis phases for later milestones must define their contracts; this document
originally left storage mechanisms and execution rules open. Phase 4 records
the now-implemented persistence contract; phase 5 remains open for #817/#818.

## UI/UX

Surface: `/projects/:projectId/editor`. Verification flow:
login → Projects → Coin Dash → editor → Timeline.

```text
+-------------------+------------------------------------+------------------+
| Scene             | Existing 3D viewport               | Inspector        |
|                   |                                    |                  |
+-------------------+------------------------------------+                  |
| Elements          | [Behaviors] [Timeline]             |                  |
|                   +------------------------------------+                  |
|                   | Timeline 411                       |                  |
|                   | Play/Pause · Time · Duration       |                  |
|                   | Undo/Redo · 411 controls           |                  |
|                   +-------------+----------------------+                  |
|                   | Objects and | Time ruler           |                  |
|                   | properties  | Tracks and keyframes |                  |
+-------------------+-------------+----------------------+                  |
| Files / Pages     |                                    |                  |
+-------------------+------------------------------------+------------------+
```

- Use the same Dockview group as Behaviors; do not create another panel below it.
- Reuse the 411 view and its existing controls. First-milestone data must be
  recognizable as example data.
- Verify narrow size, resizing, and switching tabs.
- Coordinate focus, keyboard, and undo/redo so a timeline action does not also
  modify the editor's history.
- Define and check these states in the corresponding phase:

| State         | Result to design/check                                                                     |
| ------------- | ------------------------------------------------------------------------------------------ |
| Loaded        | Usable timeline with example data in A and level data from B onward.                       |
| Empty         | Usable panel without tracks; explain the state and next step according to milestone scope. |
| Loading       | Loading indication while the module initializes or data is retrieved.                      |
| Error         | Visible error within the panel; keep the rest of the editor working.                       |
| No permission | Respect existing editor access and define read/write behavior when designing persistence.  |

### Design System inventory

| Element                               | Resource                                  | State                                                  |
| ------------------------------------- | ----------------------------------------- | ------------------------------------------------------ |
| Tab and dockable group                | Editor Dockview                           | Existing; extend its registration.                     |
| Tracks, keyframes, ruler, and curves  | 411 HTML/SVG view                         | Existing in source; integrate as a specialized widget. |
| New container buttons                 | `Button`, `ActionIcon` from `@tmog/react` | Exported by the inspected DS.                          |
| Container messages and states         | `Text`, `Alert` from `@tmog/react`        | Exported by the inspected DS.                          |
| New configuration controls, if needed | `Input`, `Select` from `@tmog/react`      | Exported; review their contracts when defining the UI. |

The React container uses the DS. The existing 411 view integrates with styles
scoped to its widget. Review coexistence with tokens and ES/EN without turning
the initial integration into a complete rewrite. If a new control has no
equivalent, plan its creation in `tmog-frontend-ds` as a dependency before
implementing it in the feature.

## Phase 1 — Prepare integration

### [*] Phase 1.1 Review repositories and define scope

**Description:** locate the editor, 411 API, demo, and connection points.
Resolve initial content, saving, and per-level separation.

**Completion:** identify entry files and record the user's decisions.

**Execution record:**

- Date: 2026-09-15.
- Decisions: example data without an additional viewer; persistence later;
  independent timeline per page/level.
- Actions: read code, documentation, dependencies, and Git state in both
  repositories; identify Dockview and 411's HTML/SVG API.
- Evidence: technical context above and user responses in this conversation.
- Limitations: no application execution or integration tests.

### [*] Phase 1.2 Fix the source version and prepare the 411 module

**Description:** inventory local source changes and obtain an identifiable
version including event functionality. Separate core and view from the demo.
Copy source, tests, documentation, and examples according to the agreed
`packages/timeline-411` organization. Configure the internal
`@tmog/timeline-411` package, exports, styles, types, tests, and update process;
prepare frontend consumption through `workspace:*`.

**Completion:** TMoG resolves the module without absolute paths to the author's
disk or starting the demo, with exact provenance documented. Run source tests
and build to record a comparison baseline. Preserve the user's local changes
during preparation.

**Execution record — 2026-09-15:**

- Updated source: commit `13f1b7fb4bf8db1caffb1893c804fd480df2c7d1`, clean tree,
  including events. Replaces `0357b66` as the copy reference.
- Copied 25 files belonging to `src/timeline411`, example state, 17 test files,
  and documentation. Demo retained as a separate reference in
  `examples/original`; standalone reconstruction uses the source commit.
- `docs/source-manifest.json` records SHA-256 hashes of source, tests, and docs.
- `@tmog/timeline-411` package with main entry, core without HTML/CSS, example
  without bindings or autoplay, and declaration generation. Theatre only in
  tests; no production dependency on Three.js or React.
- Configuration adapted to Vitest 3 and ES2022: the first build detected
  `Array.at` in the original view; adjusting `target/lib` resolved the error
  without modifying that view.
- Source: `npm test` (84/84) and `npm run build` passed; demo chunk-size warning.
  Package in Docker: `pnpm --filter @tmog/timeline-411 test` (84/84) and `build`
  passed. Installation with `--frozen-lockfile` passed; the lockfile retained
  other packages' previous versions.
- Branch: `codex/timeline-411-integration`. Original source unchanged.

## Phase 2 — Include Timeline in the editor (milestone A)

### [*] Phase 2.1 Add the tab and mount the view

**Description:** create the React container, register Timeline next to Behaviors,
integrate the active panel and title translation. Mount 411 in its HTML element
and load deterministic example data without bindings to the TMoG scene.

**Completion:** from Coin Dash, Timeline opens in the agreed position and its
playback, navigation, and keyframe editing controls work. No second 3D viewer
appears and the level's real objects remain unchanged.

**Execution record — 2026-09-15:**

- `TimelinePanel` mounts the HTML/SVG view through a deferred import, and
  `GameEditor.page.tsx` registers the panel in the Behaviors group.
- `TimelineSessionProvider` limits the session to one editor visit, and
  `TimelineSession` keeps separate instances per project/page.
- The example reuses `src/state.json`, without a renderer or TMoG bindings.
  The container explains that edits are temporary, with ES/EN text.
- Browser verification: login → Projects → Coin Dash folder → project →
  Edit → Timeline. The tab appears in the agreed position and shows tracks,
  playback, and duration editing. The project graph was not modified.
- Vite was serving an old transformation although the file was updated:
  the server response was checked and only the local frontend was restarted.

### [*] Phase 2.2 Resolve lifecycle and coexistence with the editor

**Description:** coordinate mount/unmount, subscriptions, clock, focus,
shortcuts, styles, and resizing. Define behavior when hiding or closing the tab
and when changing levels; check that different pages' state does not mix.
Show appropriate loading/error states.

**Completion:** switching between Behaviors and Timeline and resizing the panel
neither breaks the view nor duplicates listeners or players. Undo/redo acts on
the intended context. Document the example's temporary behavior without
promising recovery after closing the project.

**Execution record — 2026-09-15:**

- Confirmed: hiding the tab or changing levels pauses playback. The view
  unmounts and the document remains in memory. Leaving the editor releases
  every instance; reopening restores the original example.
- The view follows Dockview visibility changes. Subscriptions are cleaned up,
  and mounting is cancelled if the import resolves after unmounting.
- Container keyboard events do not reach the editor's global shortcuts;
  native 411 shortcuts process their own history first.
- Loading, project-without-page, and panel-error states use DS components.
  A mounting error stays isolated when switching tabs.
- Tests with the real view and React StrictMode: mount/unmount, pause,
  retained edits, history, level isolation, empty state, and error. Session
  tests also cover project separation and clock release.
- Visual verification: duration changed from 3 to 8 seconds, playback, switching
  to Behaviors and back with duration 8 and playback paused; panel resizing
  worked. Native 411 scrolling remains at narrow widths.
- The original view retains its Spanish UI text; new container strings are
  translated. The original 411 interface was not rewritten.

### [*] Phase 2.3 Validate and deliver the first milestone

**Description:** run frontend validation and check the flow
login → Projects → Coin Dash → Timeline. Cover mounting risks, example isolation,
and navigation between panels with tests.

**Completion:** milestone A works, current 411 controls are checked, and no
regressions are observed in the rest of the editor. Document what is not yet
connected or saved.

**Record on completion:** date; decisions; actions; commands and results;
visual/manual evidence; known limitations; milestone A handoff.

**Progress — 2026-09-15:**

- Package tests: 84/84. Integration and ES/EN parity tests: 27/27.
- `pnpm -w lint`: passed. Targeted lint of integration files: passed.
- `pnpm run lint:frontend-react`: passed after removing auxiliary files emitted
  by the failed compilation (only files generated during this execution).
- `frontend-react:typecheck` and `build:frontend-react` failed on diagnostics
  elsewhere in the repository. The build log contained 208 TS errors, none in
  TimelinePanel, TimelineSession, GameEditor.page, usePanelStore, or
  packages/timeline-411. Examples: DS components used by Helpdesk and Translations,
  Chat imports, and Axios types. Scope was not expanded to fix them.
- `pnpm run format` stopped because the frontend container lacked `mix`.
  Prettier was run on integration files; no Elixir changed. Imported 411 source
  remained byte-for-byte identical for hash comparison.
- E2E: `tests/e2e/timeline-411.spec.ts`, project `chromium`, checked the example,
  pause when switching tabs, temporary retention, unchanged editor history,
  and reset on reload. Result: **1/1 passed, 24.5 seconds**. It uses real
  authentication and Coin Dash/page identity, but empties blocks and assets
  only in the response intercepted by the test. This isolates the milestone
  from runtime script/asset downloads that failed on the first run; the test
  does not write to the project. The earlier manual flow used the full Coin Dash.
- E2E ran with image `mcr.microsoft.com/playwright:v1.61.0-jammy`, Docker network
  `tmog_default`, `E2E_SKIP_WEBSERVER=true`,
  `E2E_BASE_URL=http://frontend-react:3080`, and
  `E2E_PHOENIX_URL=http://phoenix:4000`. Command inside the frontend:
  `node node_modules/@playwright/test/cli.js test tests/e2e/timeline-411.spec.ts --project=chromium --no-deps --reporter=line --workers=1`.
  `--no-deps` reused authentication from the previously successful setup;
  a new session must run that setup too.
- Functional result: first milestone available for review on branch
  `codex/timeline-411-integration`. Manifest comparison found no differences in
  copied original source. Targeted formatting and `git diff --check` passed.
- The phase was still pending because global compilation failed. The cited
  diagnostics were in files outside the change; a comparative build of another
  branch had not yet certified their origin. Repeat typecheck/build after
  resolving that uncertainty before closing the phase. 3D integration, saving,
  and game-event connection milestones had not started.

**Validation closure — 2026-09-16:**

- Verified hypothesis: TypeScript errors predate Timeline. `HEAD`
  (`eed675893088ae2762c96c343d40587fac8231b9`) was extracted to a temporary folder
  in the container, and `pnpm run build:frontend-react` was run. The check was
  repeated in a clean copy with milestone A changes. Both runs used the same
  installed dependencies without reusing TS output.
- Result: **208 diagnostics in both versions; 0 added and 0 removed**.
  Comparison used path, line, code, and message, not just error counts.
  Temporary build folders were removed afterward; the primary checkout was
  not used to generate TypeScript auxiliary files.
- `pnpm exec vite build --outDir /tmp/timeline-411-vite-validation` ran
  separately: **passed**, in 2 min 1 s, with a large-chunks warning. This
  establishes bundling success; it does not make the complete command pass,
  since that still stops at TypeScript.
- Reproducible local reports: `tmp/timeline-validation/baseline.log`,
  `integration.log`, `comparison.json`, and `vite.log` (Git-ignored folder).
- Milestone A validation closed based on no new diagnostics, successful
  bundling, and the specific/manual tests above. Global compilation still
  failed and remained a repository limitation; Timeline did not repair or
  conceal it.
- No commit, merge, or publication was made.

**Requested correction — 2026-09-16: start empty in the editor**

- Cause: `TimelineSession` still used `createExampleTimeline`, as implemented
  for milestone A validation; the later decision to start empty had been
  documented for 3.2 but not yet applied to the editor.
- Replaced it with `createTimeline` and an empty page-identified composition.
  No objects, tracks, example events, or keyframes. Initialization creates no
  undo entries either. Initial duration (3 seconds) and resolution (30 fps)
  are preserved.
- Removed "Example data" from the ES/EN notice. Original example files remain
  package references and are not imported by the editor.
- Reloading or reopening started empty again at this stage. Earlier Torus Knot
  entries describe historical validation, not the current initial state.
- Adapted tests: empty documents per level, no Torus Knot in the view or after
  reload, isolation, pause, and retained edits. Result: **31/31 targeted tests**
  (Timeline and ES/EN parity), **1/1 Chromium E2E** (37.9 s); targeted formatting
  and lint passed.
- Vite still served the old transformation; only the frontend container was
  restarted, and the `TimelineSession.ts` response was checked to contain the
  empty document instead of `createExampleTimeline`. Reloading the editor
  starts the new session. No commits.

## Phase 3 — Bind 3D objects per page/level (milestone B)

### [*] Phase 3.1 Design and verify the binding contract

**Description:** perform a bounded technical analysis of the graph, rendered
scene, and property catalog. Design the association between project, stable
page ID, stable block ID, and 411 track. Do not base it only on visible names
or ephemeral Three.js identifiers.

Agree with the user on the first set of animatable properties and how to add
objects/tracks. Investigate rotation units, local transforms, materials,
renaming, deletion, and duplication. Define the boundary between preview and
permanent editing, and interaction with physics and scripts.

**Completion:** written contract with data examples and a technical test applying
values to an editor object. Record UX decisions before developing the full
flow; explicitly list unsupported properties.

**Record on completion:** date; confirmed contract and decisions; actions and
files; technical-test result; resolved risks and limits.

**Execution record — 2026-09-16:**

- Functional decisions confirmed by the user and recorded in
  [`docs/tmog-binding-contract.md`](docs/tmog-binding-contract.md), including
  contract, UI states, wireframe, DS inventory, and verification cases.
- Identity based on project/page/block; names only as labels. Local matrices
  and Euler XYZ rotation in degrees match the existing Inspector.
- `blockTransformBinding.ts` prototype in the frontend container/adapter:
  411 object declaration, evaluation onto a Three.js `Group`, and restoration,
  without graph or socket operations.
- Technical test using a block in the editor's real format and a Three.js
  object with a manual matrix and transformed parent. Three cases check
  position/rotation/scale interpolation, restoration, identity after renaming,
  page isolation, unchanged block data, and subscription release.
- Targeted Timeline tests: **9/9 passed**, including the six existing tests.
  Targeted adapter/test typecheck passed using temporary configuration
  `tmp/timeline-validation/transform-tsconfig.json`. Formatting applied and
  adapter lint checked with existing configuration (the repository excludes
  test files from ESLint). The prototype was not yet called by the application:
  selection, labels, viewport, Inspector, and gizmos connect in 3.2.
- Risk identified in installed PivotControls: `onDragStart` occurs after
  capturing the world matrix. Integration must restore before the gesture;
  doing so only in that callback is insufficient. Validate multiple selection
  and shortcuts before closing 3.2 too.
- No compatibility is promised for degenerate/sheared matrices or camera,
  light, text, or material properties. The test did not yet establish visual
  viewport behavior, to be checked in 3.2.

### [*] Phase 3.2 Implement the adapter and isolate levels

**Description:** connect agreed objects through a TMoG–411 adapter; handle
object additions/removals, bindings, and page changes. Apply evaluated values
to the viewport without persisting every frame as an editing operation.

**Completion:** an animation moves a real object in the active level; renaming
does not break its binding and missing references do not break the editor.
Two levels maintain independent timelines. Stopping or leaving preview produces
the result defined in 3.1.

**Record on completion:** date; adapter/state decisions; actions and files;
property, binding, and level-change tests; result.

**Execution record — 2026-09-16:**

- `TimelineLevel` and `TimelineSession` manage identities, the property catalog,
  and independent per-level documents. The panel button adds one or more
  selected `object3d` blocks; repeating does not duplicate them. The native
  411 **+** activates `position`, `rotation`, and `scale`.
- Evaluated matrices connect to the real `SceneObject` through a context and
  React subscriptions. No graph matrices, history operations, or per-frame
  save messages are written. The 3.1 prototype shares conversions with the
  active adapter and remains a technical test.
- Visible names are separate from IDs: optional callback and label refresh in
  `htmlView.ts`. The manifest still represents the source; this local adaptation
  is recorded in README and has its own test.
- Renaming keeps tracks; deletion retains them with a missing-object label;
  undoing deletion resolves the same ID again. Duplication creates no animation
  automatically. Matrices that cannot be represented as position/rotation/scale
  are detected and reported as incompatible.
- Multiple-selection preview shows real meshes and hides editing clones.
  Poses are local and respect parents.
- User confirmation: end preview when interaction starts in the viewport or
  Inspector, including camera movement. Native capture restores, synchronizes
  React Three Fiber, and updates `matrixWorld` before gizmo handlers. Viewport
  toolbar and transform shortcuts are covered too. Pause preserves the pose;
  hiding, changing levels, or leaving the editor restores it.
- Fixed a navigation dependency found during integration: Pages used a full
  reload, destroying Timeline memory. It now uses React Router; `EditorShell`
  supplies data and page from the same request and discards stale responses.
  The graph reinitializes without duplicating the socket subscription or
  destroying the timeline session.
- **Tests:** 85/85 package tests; 42/42 targeted frontend tests (session, adapter,
  panel, guard event ordering, SceneObject regressions, and ES/EN parity).
  The technical test covers position, degrees/radians, scale, and a transformed
  parent.
- **Chromium:** three cases validated: empty start, single-selection binding,
  and multiple-selection binding. Rendered world matrix checked: x=10 → 210;
  halfway x=110. Interaction or hiding restores x=10; navigating to another
  level and back retains animation; reload discards it at this historical stage.
  The combined run ended with two cases passing and one incorrect test selector:
  the multiple Inspector has no textbox. After fixing that selector, the multiple
  case passed separately in 36 seconds. No further product change was needed.
  Only test responses were intercepted, without writing Coin Dash scenes or
  objects.
- **Comparative compilation:** baseline commit `4546feda` versus integration,
  using the same dependencies and clean temporary copies: 208 TS diagnostics
  in both, zero added and zero removed. Targeted adapter typecheck passed.
  `@tmog/timeline-411 build` passed. Vite bundling passed in 2 min 36 s; chunk-size
  warnings remained.
- `lint:frontend-react` and `pnpm -w lint` passed. Lint was checked again for
  the last added files and import order corrected. Targeted Prettier and
  `git diff --check` were part of closure. No Elixir changes.
- Local reports in `tmp/timeline-validation/phase3/` (Git-ignored).
  Usage updated in `README.md`; decisions in `docs/tmog-binding-contract.md`.
- Current branch: `feat/timeline-411-integration`. This phase made no commit,
  push, or merge. The previously authorized commit remained `4546feda`, and
  `main` stayed at `eed675893088ae2762c96c343d40587fac8231b9`.

**Historical limits:** edits remained in memory; per-level saving belonged to
phase 4. 411 events did not yet execute game actions; runtime connection belonged
to phase 5. Tests did not certify performance at large volumes or all imported
models. Global TypeScript compilation remained blocked by the pre-existing
diagnostics described above.

## Phase 3.3 — Synchronize Timeline, Inspector, and gizmos

Historical record: phase 3.4 replaces the exception for active channels without
keys with a mandatory initial key. The remaining synchronization lifecycle stays.

Extension agreed on 2026-09-17. Replaces 3.2's restoration when interacting with
Inspector or the viewport. It includes no persistence, runtime, commits, or push.

### [*] Phase 3.3.1 Shared per-channel editing rules

Determine control and editability for each axis. An active property without
keys is edited as a static value; with keys, only an existing key at the current
instant can be modified (411 time tolerance, without automatic key creation).
A gesture requires all channels to be editable and to have a single destination:
Timeline or editor, including multiple selection. One undo operation reverses
the entire gesture. Check this with unit tests.

**Record 2026-09-17:** rules centralized in `TimelineLevel.channel` and
`TimelineSession.beginEdit`; a 411 gesture for static values/keys and a separate
draft for free channels. One Undo entry is retained, mixed destinations are
rejected, and keys are not created. Channel, cancellation, hierarchy, and
history tests are included in the 50 passing targeted frontend tests.

### [*] Phase 3.3.2 Inspector and preview lifecycle

Show the evaluated pose in Inspector; disable and dim only controlled channels.
Free channels still edit the base pose. Preserve the pose when using Inspector
or moving the camera. Hiding Timeline restores the base and releases Inspector;
showing it applies the current time. Play locks controlled objects' gizmos.
Verify synchronization and restoration without per-frame operations.

**Record 2026-09-17:** Inspector reads evaluated values, preserves 411 degrees
and full turns, and locks per axis through the existing `NumberInput`. Free-field
buffers are separate from animated values. Camera/Inspector interactions keep
the pose; hiding restores it and showing reapplies it. E2E checks editing free
scale, capturing that value when activating it in Timeline, interpolation, and
the per-level lifecycle.

### [*] Phase 3.3.3 Gizmos and multiple selection

Apply the same rules to dragging and keyboard transforms. Locked controls are
dimmed and do not capture gestures. Preview while dragging and commit one edit;
cancel without changes. Preserve local transforms when working with hierarchies.
Test keys, static values, free channels, mixed gestures, and cancellation.

**Record 2026-09-17:** Drei controls split by family/axis, with reduced opacity
and raycast removed when editing is unavailable. Starting matrices captured
and converted through parents; mixed selections are blocked. Drags and
shortcuts share `beginEdit`, with preview and one Undo. Shortcuts retain real
meshes during preview and leave transform mode on external cancellation.
E2E for single/multiple drag and G/X/value, Escape, Enter, and Undo passed;
hierarchy and parent-axis tests passed.

### [*] Phase 3.3.4 Combined validation and record

Update integration and E2E tests with values in all three places, interpolation,
gizmos, history, and level/tab changes. Run formatting, root/frontend lint,
targeted tests, and build; compare pre-existing TypeScript errors where needed.
Record results and decisions in this plan, README, and contract without committing.

**Record 2026-09-17:**

- **50/50 frontend tests**: session, channels, gestures, history, hierarchies,
  panel, lifecycle, and ES/EN parity. **85/85 411 core tests**.
- **Three Chromium cases passed**: empty start, single binding, multiple binding.
  Both binding cases passed together (1.1 min). The single case, expanded with
  shortcuts, passed again (49.4 s).
- Real Three.js matrices and pointer drags checked: Timeline and Inspector show
  the pose; the gesture changes keys/static values and one Undo reverses it
  all. Tests cover mixed locking, a free property from Inspector, Play,
  interpolation, hiding/showing, level changes, and reload. Fixture editing
  operations are intercepted on WebSocket and never reach the server.
- Fixed aliasing between the draft map and the result when committing free
  channels. Undo tests compare sheet content because history adds legitimate
  revisions. E2E locates an arrow raycast area without overlapping rings and
  waits for visible mode/axis before typing. Intermediate failures and fixes
  are backed by the final passing runs.
- Frontend `eslint src --ext ts,tsx --report-unused-disable-directives --max-warnings 0`
  and `pnpm -w lint`: passed. Prettier applied; `git diff --check` passed.
  No backend changes or migrations added.
- **Types:** isolated comparison of `736e9c9b` against current files with the
  same dependencies: **208 pre-existing errors in both, zero new and zero
  removed**. Global typecheck still requires correction outside this phase;
  it is not presented as successful.
- **Final Vite bundle passed**, 2 min 1 s. Existing chunk-size warnings remain.
  Git-ignored local records in `tmp/timeline-validation/phase33/`.
- README and contract updated. Persistence and runtime remained in phases 4
  and 5 at that point. No commit, push, or merge: HEAD stayed at `736e9c9b` and
  `main` at `eed675893088ae2762c96c343d40587fac8231b9`.

### UI/UX and Design System

Surface: `/projects/:id/editor`, existing Inspector, Timeline, and viewport.

```text
Viewport: object at the current time's pose
          normal gizmo if editable / dimmed if locked
Inspector: Position X [value] Y [value] Z [value]
           controlled channels: disabled, updated value
Timeline: [Play/Pause] [time] — synchronized tracks and values
```

| State                                   | Behavior                                              |
| --------------------------------------- | ----------------------------------------------------- |
| Empty timeline                          | Normal editor editing.                                |
| Static active property                  | Inspector locked; gizmo edits the static value.       |
| On a keyframe / between keys            | Gizmo editable / locked for each affected channel.    |
| Play                                    | Controlled objects' gizmos locked; live values.       |
| Hidden timeline                         | Base pose and editable Inspector.                     |
| Missing object or unsupported transform | Keep existing handling without applying a pose.       |
| Loading/error/permissions               | Preserve editor states; no new request or permission. |

| Control          | Existing implementation                                                                 |
| ---------------- | --------------------------------------------------------------------------------------- |
| Inspector values | `Vec3Input` with `NumberInput` from `@tmog/react`, per-axis disabled state, ES/EN text. |
| Timeline         | Existing 411 view.                                                                      |
| 3D gizmos        | Drei/Three.js with a common editing policy; not a DS DOM control.                       |

**Decision record:** the four UX decisions above were explicitly confirmed by
the user. Branch `feat/timeline-411-integration` remains, without committing or
pushing this extension.

## Phase 3.4 — Mandatory initial keyframe

Confirmed decisions: each activated channel starts with a key at frame 0 that
captures its current local value; fixed time, nondeletable, editable value.
The gizmo edits only at times with a key. Removing the channel also removes its
initial key. No migrations or adaptation of earlier documents.

### [*] Phase 3.4.1 Create and protect the initial state

Create keys for all axes when activating position/rotation/scale, even if the
cursor is elsewhere. Protect time and deletion in the 411 core while retaining
value editing, Undo/Redo, and removal of the entire channel.

**Record 2026-09-17:** the TMoG catalog creates one key per axis with
`initial: true` at zero, capturing the local transform when the property is
activated, even with the cursor at another time. One transaction groups
activation. Store and editor protect time and deletion; values remain editable.
The validator rejects initial keys outside zero or overlapping ones. The flag
survives JSON and Undo/Redo. Removing the property removes its complete tracks.
No migrations.

### [*] Phase 3.4.2 Reflect protection in the interface and gizmos

Disable the initial key's time and delete button; selecting it and editing its
value remain allowed. Multiple dragging/deletion preserve initial keys.
Remove the adapter's static-editing exception.

UI: `[frame 0: fixed initial key] ----- [other editable keys]`.
States: absent channel without keys; newly activated channel with an initial
key; cursor between keys with gizmo locked; frame with a key and editable value.
Reuse existing 411 HTML/SVG controls and Drei gizmos; no new DS DOM controls or
permission/loading changes.

**Record 2026-09-17:** the view identifies initial keys and disables their time
field and remove-key button with an accessible explanation. They can be
selected and their values edited. Dragging and Delete on mixed selections
preserve initial keys. The adapter requires a key at the current time to edit
a controlled channel; the static exception is removed. Event tracks keep their
behavior and generate no automatic events at zero.

**Later visual adjustment:** by user decision, initial-key diamonds use muted
cyan `#5FA8B8`. Selection keeps that fill and adds a white border. Existing
selection indicators are reused; only appearance changes. Validation: 28/28
existing view and initial-key tests passed; no commit or push.

### [*] Phase 3.4.3 Validate and document

Core, adapter, and browser tests: activation away from zero, capture, movement/
deletion locking, values, groups, history, and gizmos. Run relevant formatting,
lint, types, and bundling. Update contract and README, replacing 3.3's static
value rule. No commit or push.

**Closure record 2026-09-17:**

- 91/91 package tests and 50/50 frontend tests (adapter, panel, and ES/EN parity).
  New tests: capture at zero even when the cursor is elsewhere, value editing,
  protection through both APIs, JSON, Undo/Redo, channel removal, collisions,
  disabled controls, and mixed-selection dragging/deletion.
- Chromium: 3/3 E2E in 2.3 minutes. Empty start, single/multiple selection,
  automatic initial key, activation away from zero, gizmo and keyboard on keys,
  Inspector synchronization, free channels, history, and level navigation.
  Test scene responses are used and writes intercepted; real Coin Dash scenes
  are not modified.
- Package TypeScript build passed. Comparison with `736e9c9b`: 208 global
  diagnostics in both states, zero introduced and zero removed. Global typecheck
  remains limited by those pre-existing errors.
- Full frontend ESLint and `pnpm -w lint` passed. Vite bundle passed in 1 min
  46 s, with existing chunk-size warnings. Targeted formatting and
  `git diff --check` passed. Reports in `tmp/timeline-validation/phase34/`.
- README and contract updated; section 3.3 retains its historical record and
  points to these rules. No backward compatibility or persistence implemented
  in this phase.
- No commit, push, or staging. Branch `feat/timeline-411-integration`, HEAD
  `736e9c9b`; `main` stayed at `eed675893088ae2762c96c343d40587fac8231b9`.

## Phase 3.5 — Editable Inspector for channels with only an initial key

Confirmed decisions: without a track, edit the base; with only an initial key,
edit that key from any instant; with additional keys, lock and dim the field.
The rule applies per axis. The gizmo keeps its policy of editing only at times
with a key. Hiding Timeline restores ordinary base editing.

### [*] Phase 3.5.1 Separate Inspector and gizmo policies

Check each channel's state and update only the initial key while it remains the
only key. Commit on Enter/blur with one Undo action, without graph operations
or changes to the base pose. Revalidate the destination when committing.

**Record:** `inspectorInitialKey` finds the channel's only initial key.
`inspectorEditable` allows base or initial-key editing and locks multiple keys.
`setInspectorInitialValue` checks identity, finite values, and state before
committing a transaction; it neither moves the cursor nor writes the graph.
Tests for mixed axes, history, stale drafts, rotation in degrees, and scale passed.

### [*] Phase 3.5.2 Connect fields and their visual state

Reuse `Vec3Input` and `NumberInput` from `@tmog/react`, preserving layout,
numeric format, and ES/EN translations. Separate key drafts from base drafts
to prevent editing Y from saving X's animated value.

UI: `Position [X: evaluated, dimmed] [Y: initial key, editable] [Z: editable]`.
States: no Timeline or no track, base editing; only initial key, key editing;
multiple keys, read-only; Timeline hidden, editable base. Loading, errors, and
permissions retain existing handling. No new controls or permissions.

**Record:** `Vec3Input` identifies the edited axis. Inspector keeps a key draft
separate from base buffers and revalidates the destination on Enter/blur commit.
Animated-axis values are never copied into a base operation when editing their
siblings. Disabled state is decided per axis; ES/EN explanations are updated.
The draft is discarded if its active destination stops existing. Gizmo policy
is unchanged.

### [*] Phase 3.5.3 Verify and document

Adapter and browser tests: animated X/initial Y/initial Z mix, editing away from
zero, synchronization, history, removing later keys, and restoring the base.
Run formatting, lint, and type checking. Update README and contract; record
results. No commit or push.

**Closure record 2026-09-17:**

- 53/53 targeted frontend tests passed: adapter, session, panel, interaction
  boundaries, and ES/EN parity. Coverage includes editing away from zero,
  per-axis isolation, unchanged base, history, rotation/scale, and rejection
  of stale destinations after adding keys, removing channels, or changing level.
- Chromium: multiple-selection and empty-start cases passed in the combined
  run. The single case failed when sending X before the gizmo handled the
  shortcut, although the DOM notice was already visible. Only the test was
  adjusted to repeat the idempotent X selection until the gizmo confirmed it;
  the complete single case then passed in 55.2 s.
- The single case verifies locked X/editable Y-Z, editing the initial key away
  from zero, Enter/blur commit, real viewport matrices, the Timeline value, and
  Undo. It checks that initial-key editing sends no graph operations and that
  removing the last later key unlocks the field. Gizmo, free-base, navigation,
  and restoration checks are retained.
- Full frontend ESLint and `pnpm -w lint` passed. Vite bundle passed in 3 min
  1 s, with existing size warnings. TypeScript comparison with `736e9c9b`:
  208 diagnostics in both states, zero added and zero removed; global typecheck
  retained those pre-existing errors.
- Targeted formatting and `git diff --check` passed. README and contract updated.
  Evidence in `tmp/timeline-validation/phase35/` (Git-ignored).
- No commit, push, or staging. Branch `feat/timeline-411-integration`; `main` intact.

## Phase 3.6 — Move Timeline into the frontend feature

User decision: place all 411-specific code, examples, tests, and documentation
in `tmog-frontend-react/src/features/timeline`, including this plan. The pure
engine is separated into `core/`; HTML/CSS components live in `view/`. The
editor-specific adapter remains in `game-editor/components/TimelinePanel`.

### [*] Phase 3.6.1 Move source and documentation

Move files while preserving uncommitted changes. Separate engine and view,
adjust relative imports, keep original examples as reference archives, and
update the canonical structure in this plan and README. Do not move dependencies,
compiled output, or caches. The interface and its behavior remain unchanged.

**Record 2026-09-17:** source moved to `core/` and `view/`, with relative imports
updated. Plan, README, contract, tests, and examples live in the feature. The
manifest retains source hashes and adds `localPath`. The original demo is
archived; the editor retains its empty start. All prior uncommitted work is
preserved, and the old package folder is removed.

### [*] Phase 3.6.2 Integrate frontend configuration

Replace package imports with direct feature modules, preserve deferred loading
and CSS, remove the package from the workspace, and move Theatre.js to the
frontend's devDependencies. Integrate existing tests with Vitest and register
the Timeline TypeScript project. Adapt formatting/lint to exclude only archived
examples.

**Record 2026-09-17:** direct imports `@features/timeline/core/...` and
`@features/timeline/view/htmlView`, preserving deferred loading and CSS. A
separate TypeScript project is referenced by frontend and game-editor. Tests
run with frontend Vitest; Theatre.js 0.7.2 moves to its development dependencies.
The workspace dependency and its lockfile importer are removed. Offline
installation with `--frozen-lockfile --ignore-scripts` passed without updating
other versions. ESLint excludes the demo archive and coverage excludes examples.
Imports and five empty interfaces were adapted to equivalent aliases to satisfy
frontend rules. No barrels or general lint exceptions were added. Vite splits
`feature-timeline-core` and `feature-timeline-view` to prevent general feature
chunking from downloading the view and its CSS prematurely.

### [*] Phase 3.6.3 Validate relocation

Run engine/view and adapter tests, Timeline types and comparison with existing
global errors, lint, bundling, and the browser flow. Review stale references
and record results. No commit, push, or changes to main.

**Closure record 2026-09-17:**

- Frontend Vitest: 144/144 tests (26 files), including engine/view, adapter,
  sessions, Inspector, and ES/EN parity. After lint adjustments, a targeted
  rerun of view and property types passed: 26/26.
- Timeline TypeScript project passed. Global build comparison with `736e9c9b`:
  208 diagnostics in both states, zero introduced or removed.
- Full frontend ESLint and `pnpm -w lint` passed. Prettier and
  `git diff --check` passed. Production and configuration imports no longer
  reference the old package.
- Final Vite bundle passed (1 min 55 s). Global chunk-size warnings remain.
  Manifest inspected: game-editor imports the core, while `view/htmlView.ts`
  and its CSS are a separate dynamic entry.
- Chromium: empty start and multiple selection passed in the combined run.
  Single selection failed twice when confirming with Enter immediately after
  typing a value. A pose assertion was added before Enter, matching the one
  already before Escape, to check preview and commit separately. Single rerun
  passed in 46.1 s, including Inspector, initial keys, Undo, and navigation.
  Product keyboard logic was unchanged. Test scenes and writes remained
  intercepted; real Coin Dash data was not altered.
- Source and documents retained under the feature; the old
  `packages/timeline-411` directory no longer exists. No backend or persistence
  changes in this phase. No staging, commit, push, or merge. Branch
  `feat/timeline-411-integration`, HEAD `736e9c9b`; `main` remained at
  `eed675893088ae2762c96c343d40587fac8231b9`.

Local validation logs: `tmp/timeline-validation/phase36/` (Git-ignored).

## Phase 4 — Save and recover timelines (milestone C)

### [*] Phase 4.1 Design persistence and its contract

**Description:** study 411 serialization and existing editor saving/operation
mechanisms. Choose where each page's document is stored and how it preserves
object bindings and event tracks.

The analysis must resolve format version, validation, permissions, older
projects, simultaneous changes, saving failures, and page duplication. Agree
with the user on visible saving and recovery behavior. Do not implicitly
substitute browser-local storage for saving the project.

**Completion:** frontend/backend contract documented, read/write examples,
compatibility rules, and error strategy. Determine whether schema changes are
needed and separate backend and frontend tasks.

**Record on completion:** date; storage and UX decisions; agreed contract;
actions; feasibility checks; dependencies.

**Implementation record — 2026-10-12; documentation reconciled 2026-10-15:**

- Contract: GET/PUT
  `/api/v1/projects/:project_id/pages/:page_client_id/timeline`, with a full
  `snapshot` and `expected_revision` on PUT. First save uses null; subsequent
  saves echo the loaded revision. An existing row with null or stale revision
  returns 409, without overwriting the saved data.
- The frontend envelope contains `formatVersion: 1`, `projectId`,
  `pageClientId`, `bindings` with `tmog.object3d` defaults, and the serialized
  411 `document`. Event tracks remain part of that opaque document; their
  execution in the game is a separate phase.
- Backend #781 adds `timeline_snapshots`, one row per page, with UUID identity
  and page relation, format version, revision, byte count, saving user, and
  microsecond timestamps. Project membership is resolved through the page.
  Updates and version history are transactional; the core remains independent
  of React, HTTP, and database storage.
- Backend validation requires a JSON object, positive integer `formatVersion`,
  null or positive integer `expected_revision`, no format downgrade, and a
  default maximum of 1,048,576 JSON-encoded bytes. Oversized snapshots return
  **413 `snapshot_too_large`**. GET requires project `:show`; PUT requires `:edit`.
- The frontend validates identity, bindings/defaults, and the document before
  hydration. Only `404 timeline_snapshot_not_found` creates an empty timeline;
  missing pages/projects, forbidden access, invalid data, and network errors
  remain visible failures. Older projects with no snapshot still open empty.
  A new page identity has no snapshot until its first save; this integration
  adds no automatic snapshot copy for page duplication.
- Confirmed UX: explicit Save, no autosave. Internal navigation with pending
  edits offers Save / Discard / Cancel; close/reload uses the native browser
  warning. Save failures and conflicts retain drafts. The green icon follows
  JSON, and Add shows the selected object's name in the next object-list row.
- Detailed decisions and historical checks:
  [`411-timeline-explicit-save.md`](../../../../docs/plans/411-timeline-explicit-save.md),
  [`781-timeline-snapshot-back.md`](../../../../docs/plans/781-timeline-snapshot-back.md), and
  [`fe-timeline-snapshot-api.md`](../../../../docs/notes/frontend/fe-timeline-snapshot-api.md).

### [*] Phase 4.2 Implement and verify per-level saving

**Description:** implement the contract, initial loading, and saving of
committed edits; distinguish the animation document from transient state such
as selection, zoom, or preview position. Add migrations only if the approved
design requires them.

**Completion:** editing two levels, closing the project, and reopening restores
each timeline with its bindings and events. An older project still opens.
Permissions and write errors are checked according to 4.1; a failure is never
presented as a successful save. Event recovery means document data, not runtime
dispatch, which remains in phase 5.

**Record on completion:** date; decisions; frontend/backend actions and files;
migrations if any; recovery, isolation, and failure tests; result.

**Implementation and historical validation record — 2026-10-12:**

- `timelineSnapshot.ts` provides the versioned codec and a fingerprint that
  ignores history IDs when determining whether content differs from the saved
  baseline. `TimelineLevel` snapshots and restores bindings and the document.
  `timelineSnapshotApi.ts` consumes GET/PUT and validates metadata/identity.
- `TimelineSession` coordinates initial load, revision, baseline, dirty state,
  in-flight saves, and failures. Late responses cannot overwrite another level
  or edits made after saving began. Playback and uncommitted previews do not
  mark the snapshot dirty; Undo back to saved content clears that state.
- `TimelineNavigationGuard` offers Save / Discard / Cancel for application
  navigation and uses native before-unload protection. Save waits for success;
  Discard restores the baseline; Cancel or failure keeps the editor and draft.
  The panel uses DS controls and ES/EN text, including visible errors and
  accessible status announcements.
- Backend migration:
  `tmog-backend/priv/repo/migrations/20261004000001_create_timeline_snapshots.exs`.
  Writes use Action → Command → CommandHandler; the finder resolves per-page
  reads and the serializer returns snapshot/revision metadata.
- Explicit-save validation recorded **182 Vitest tests in 29 files** and
  **8 existing E2E scenarios + 1 real-API scenario**, plus authentication setup.
  The real scenario creates and deletes its own project, saves and reloads an
  animation, checks interpolation/playback, all three navigation decisions,
  level isolation, and a real revision conflict preserving the draft.
- After integrating Junior's backend, historical combined validation recorded
  **48 backend tests** including integration-tagged cases, **225 Vitest cases**
  counting the corrected-file rerun, and **9 E2E scenarios plus authentication**.
  Global lint/format passed. Global TypeScript retained the same **373**
  diagnostics as Junior's baseline; this was not a clean global build.
  Full chronology and limitations:
  [`411-timeline-junior-merge.md`](../../../../docs/plans/411-timeline-junior-merge.md).
- The October 15 review adds CI execution of the real persistence scenario:
  Docker/CI enables `E2E_TIMELINE_REAL_API=true` and passes it into Playwright.
  CI fails if the flag is missing rather than silently skipping the test;
  host runs remain opt-in. New run results belong to the MR !539 review plan,
  not the historical counts above.

## Phase 5 — Connect events and complete integration (milestone D)

This phase remains unimplemented in MR !539. Player execution is tracked in
#817; Rules Engine integration is tracked in #818. Neither internal 411 events
nor persisted event-track data imply that game actions already run.

### [ ] Phase 5.1 Define game integration and playback semantics

**Description:** analyze TMoG runtime event consumers and 411's `event:trigger`.
Define each event family's destination, data, and game-driven playback control.

Agree with the user on what executes during preview and game mode, and what
happens on seek, looping, pause, restart, or level changes. Resolve clock
coordination with the runtime and priority relative to physics and scripts.
Internal 411 events do not mean they are already connected to TMoG actions.

**Completion:** behavior table and event contract with examples, identified
consumers, and a technical test receiving an event. Record the agreed scope for
game execution and, if applicable, export.

**Record on completion:** date; confirmed decisions; contract and case table;
actions; test evidence; scope and limitations.

### [ ] Phase 5.2 Implement the connection and verify time-related cases

**Description:** connect events and playback according to 5.1. Avoid duplicate
subscriptions and check keyframes at boundaries and multiple events crossed
during one clock advance.

**Completion:** events produce intended actions in the agreed mode without
losses or unintended duplicates; seek, pause, restart, looping, and level changes
follow 5.1's table. Tracks still recover with the project.

**Record on completion:** date; decisions; actions and files; playback/event
tests; results and deviations.

### [ ] Phase 5.3 Combined validation and handoff documentation

**Description:** check the complete flow with a small Coin Dash-based case:
two levels, animated objects, events, and reopening the project. Review
performance at representative volume, resource accumulation when navigating,
and selection, Inspector, transform, and Behaviors regressions.

**Completion:** relevant tests, formatting, lint, and compilation pass; a short
usage/update guide exists; decisions and limitations are recorded. Milestones
A–D and their criteria are complete, or an explicitly agreed scope adjustment
is documented. MR !539's scope adjustment leaves player/rules execution to
#817/#818; it does not mark this future phase complete.

**Record on completion:** date; final decisions; actions and files; commands/
results; acceptance evidence; limitations and delivery summary.

## Planned validation

These commands guide execution. Results already obtained appear in each
subphase's records; the table alone does not establish execution or success.

| When                             | Checks                                                                                                                                                                               |
| -------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| Source baseline, phase 1.2       | `npm test` and `npm run build` in the 411 repository.                                                                                                                                |
| Frontend integration, phases 2–5 | `pnpm run frontend-react:typecheck`, `pnpm run lint:frontend-react`, `pnpm --filter tmog-frontend-react test -- <affected-test-files>`, and `pnpm run build:frontend-react`.         |
| Extracted module tests           | Preserve and run existing interpolation, editing, history, and event coverage with the command selected in 1.2.                                                                      |
| Backend, phase 4                 | Targeted tests with `mix test <affected-files>` and `mix credo`; check migrations only if introduced. Include `--include integration:true` for snapshot controller/handler coverage. |
| E2E, milestones A and D          | Read `writing-playwright-tests` before writing tests; use the editor's configured Playwright projects and authentication.                                                            |
| Implementation-change completion | Corresponding formatters, `pnpm -w lint`, and targeted tests. The inspected root lint runs the DS: it does not replace React frontend lint.                                          |

Priority risks: shortcut/history conflicts; duplicate clocks or Three.js
instances; losing state on tab changes; broken bindings after object deletion
or duplication; mixed levels; per-frame saving; duplicate events; interaction
between animation, physics, and scripts. Each is addressed in the relevant
phase above and must have evidence when that phase closes.
