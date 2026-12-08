# Timeline 411

Frontend feature in `tmog-frontend-react/src/features/timeline`. It contains the
TypeScript engine in `core/`, the HTML/SVG interface and CSS in `view/`, tests,
examples, documentation, and the plan. The core does not depend on React,
Three.js, or editor stores. Theatre.js is a frontend development dependency
used exclusively by the JSON compatibility tests.

## Structure and usage

```text
timeline/
├── core/                 Engine, model, editing, evaluation, and pure utilities
├── view/                 HTML/SVG view, curve editor, and styles
├── tests/                Tests run by the frontend's Vitest configuration
├── examples/             Test data and archived original demo
├── docs/                 TMoG contract, source documents, and manifest
├── tsconfig.json         TypeScript project referenced by the frontend
├── README.md
└── PLAN.md
```

Consumers import the module they need directly, without a barrel or workspace
dependency. For example:

```ts
import { createTimeline } from "@features/timeline/core/timeline";
import { Timeline411HtmlView } from "@features/timeline/view/htmlView";
```

Importing `view/htmlView` includes its CSS. The editor panel loads this module
on demand. `core/` does not import `view/`, examples, or `game-editor` code.
The React container, per-level sessions, persistence, and adapter for TMoG
objects remain in `game-editor/components/TimelinePanel`; translations remain
in the frontend's i18n system. The dependency direction is
`game-editor → timeline/view → timeline/core` (the adapter also uses core).
This keeps the engine independent of React and the game's application model.

## Validation

From `tmog-frontend-react`:

```sh
pnpm exec vitest run src/features/timeline/tests src/features/game-editor/components/TimelinePanel
pnpm exec tsc -p src/features/timeline/tsconfig.json --noEmit
pnpm exec eslint src/features/timeline src/features/game-editor/components/TimelinePanel --max-warnings 0
pnpm exec vite build
```

No separate package needs to be built before starting Vite. Dependencies and
the lockfile belong to the frontend and the TMoG workspace. These are commands
to run, not a claim that the current revision has passed every check. Dated
validation results and repository-wide limitations are recorded in `PLAN.md`.

## Provenance and updates

Source: `K411_theatrejs`, commit `13f1b7fb4bf8db1caffb1893c804fd480df2c7d1`,
with a clean working tree on 2026-09-15. The source `package.json` declares an
MIT license. The source does not contain a separate LICENSE file.
Hashes of the original source, tests, and documents are in
[`docs/source-manifest.json`](docs/source-manifest.json).

The manifest retains the paths and hashes of the source commit; `localPath`
identifies each file's location after the move. Hashes describe the original
files, not the source adapted for TMoG. Local imports and some engine/view
behavior have changed during integration. `.prettierignore` preserves their
formatting style; active code is checked with ESLint.
`examples/original/` contains the demo's supporting files as a reference:
their configuration and paths are the originals, not a second application
installed in the workspace. Use the source commit to reconstruct the standalone
demo. The source repository's `node_modules`, `dist`, and Git directory are
not distributed.

To update: identify the new commit and working-tree state, compare files with
the manifest, review local adaptations, run tests, and update the manifest and
this record. Do not overwrite TMoG adapter files with the demo bootstrap.

Integration plan and decisions: [`PLAN.md`](PLAN.md).

## Opening Timeline in the editor

Open a project with a page and select **Timeline** next to Behaviors.
Each level loads its own saved snapshot. A level with no saved snapshot starts
with an empty three-second timeline: no demonstration objects, tracks, or
keyframes. Hiding the tab or changing levels pauses playback.
The original first milestone retained edits only during the editor visit;
phases 4.1–4.2 now add explicit persistence. The green Save icon immediately
after JSON saves the snapshot to the project. The native 411 JSON button
exports the document; it does not save the project snapshot or its bindings.

Torus Knot remains exclusively in the feature's example data and files for
reference and testing; the editor does not import or load that example.

New container text is available in ES/EN; the 411 view retains its original
Spanish UI text. Narrow panels support horizontal scrolling or resizing the
Dockview group.

## Animating editor objects

1. Select one or more `object3d` blocks in **Scene** and click
   **Add <selected object name>**. Repeating this action does not duplicate an
   object.
2. Click **+** next to the object's name and choose `position`, `rotation`,
   or `scale`. Rotation uses Euler XYZ degrees, and transformations are local.
   This creates an initial key for each axis at **frame 0**, using its current
   value even if the cursor is elsewhere. Its time is fixed and it cannot be
   deleted; its value can be edited. Removing the property also removes its keys.
3. Add more keys with the diamond next to each channel, change the time, and
   edit its value. Play and the time cursor preview in the existing viewport.
4. Click the green **Save** icon to persist confirmed edits. The snapshot
   includes project/page identity, object bindings and defaults, and the 411
   document. Loading or saving failures and revision conflicts remain visible
   and preserve the local draft.

Pause preserves the pose, including when using Inspector or moving the camera.
Hiding Timeline, changing levels, or leaving for the game restores the editor's
base pose. Showing Timeline reapplies its current time. Preview does not modify
graph matrices or send operations to the server.

Inspector shows evaluated values and locks, per axis, only channels with keys
beyond the initial one. A channel with only its initial key can be edited from
Inspector at any time: Enter or leaving the field commits the value to that key,
synchronizes the viewport, and adds one Timeline Undo action.
Channels without a track still edit the base pose. Editing a key does not modify
that base or send a graph operation to the server; Save persists it later as
part of the snapshot. Values synchronize during dragging as well as on commit.

Gizmos edit active channels only at the time of an existing key, including the
initial one. Between keys, even when only the initial key exists, locked
controls appear dimmed. Keys are not created automatically. Play disables
gizmos for controlled objects. A plane, rotation, or multiple selection
requires all its channels to be editable and to share a destination (Timeline
or editor). The local axes of a rotated object can affect several local
position channels; locking accounts for that combination. Keyboard shortcuts
use the editor's axes and follow the same policy.

Each committed gesture is one undo action in its destination. Escape, pointer
cancellation, losing focus, changing time/level, or hiding Timeline cancels an
unfinished gesture. Confirmed edits remain pending until Save succeeds.

The session keeps separate timelines when switching levels through Pages.
Renaming preserves the binding; deletion preserves tracks as a "missing object";
duplication does not copy animation. Degenerate matrices, shear, and perspective
are rejected. Cameras, lights, text, and materials are outside this phase.

Navigating within the application with pending edits offers **Save / Discard /
Cancel**. Save waits for server success; Discard restores the saved baseline;
Cancel stays in the editor. Closing or reloading the browser uses its native
leave/stay prompt. Save explicitly before reloading to keep edits.

Persistence (phases 4.1–4.2) is implemented. Game-player execution and Rules
Engine event integration remain pending under #817 and #818, outside MR !539.

## Local adaptations of the source

- `src/timeline411/htmlView.ts`: optional `getObjectLabel` callback and
  `refreshLabels()` method for names and missing references without changing
  `objectKey`. Accessible property controls also use the visible label.
- `src/core.ts`: entry point without HTML/CSS that exposes the core and its
  property catalog to the TMoG adapter.
- `tests/objectLabels.test.ts`: regression coverage for labels, identity, and
  safe text.
- `propertyCatalog.ts`: `initialKeyframe` option, enabled by TMoG, to capture
  values in initial keys per axis. Event tracks retain their semantics.
- `model.ts`, `store.ts`, `editor.ts`, `validation.ts`, and `htmlView.ts`:
  serializable `initial` flag, time/deletion protection, and accessible controls.
  Tests in `tests/initialKeyframe.test.ts`. Earlier documents are not migrated.

The manifest retains the imported commit's hashes. Local differences in the
files above are intentional and must be reviewed when updating from the source.
