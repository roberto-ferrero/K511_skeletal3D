# Phase 5.1.4 — editable imported clips in Timeline411

> Updated contract: [phase 5.1.5](phase-5.1.5-asset-scopes.md) supersedes the historical MeshObject clip ownership and selection-driven timeline described below. Timelines belong to Scene/open assemblies; skeletal GLBs are RiggedAssembly assets.

- [x] **5.1.4.1 Layout.** Remove the bottom diagnostic players. Keep Library/Instances
      and Inspector full height, with a resizable viewport/Timeline411 center column.
- [x] **5.1.4.2 Import bridge.** Build serializable editable clip snapshots from GLB
      node/bone tracks. Preserve stable node paths, original bytes, source key times,
      LINEAR and STEP interpolation, and quaternion shortest-path rotation.
- [x] **5.1.4.3 Editing and preview.** Use the actual shared Timeline411 HTML view
      for key insertion, value/time editing, deletion, easing, duration, playback,
      scrubbing and local undo/redo. Preview only the active occurrence.
- [x] **5.1.4.4 Publication.** Save edited clips into their library asset with the
      existing revision/publication command; support draft Save Asset and global
      undo/redo. Guard unsaved clip changes before switching assets or clips.
- [x] **5.1.4.5 Verification.** Run conversion/sampling, isolation, persistence and
      component tests; test the real supplied files and editing in Chromium; run
      typecheck, lint, production and Timeline411 compatibility checks.

## Accepted UI

```text
| Library       | Viewport                         | Inspector |
|---------------|----------------------------------|           |
| Instances     | Animation [clip selector]        |           |
|               | Save animation / Discard         |           |
|               | Timeline411 toolbar + tracks     |           |
```

Shared blue panel headers remain above panel controls. The horizontal divider
between viewport and timeline is adjustable. Left and right columns extend to
the session footer. Empty state asks for an imported animated asset; loading
and decode errors remain visible in the central timeline panel. The inspector
keeps skeleton/type information; playback controls move into Timeline411.

Design System inventory: existing `PanelHeader` and `VerticalSplit` from
`@k511/ds`; `Select`, `Button` from `@tmog/react`; shared
`Timeline411HtmlView` for editing, with its existing native control contract.
No independent replacement timeline or new DS component is needed.

## Editing contract

Selecting a clip opens a private working copy. Timeline411 changes and playback
preview do not modify source GLB bytes. **Save animation** publishes the edited
snapshot into the asset when in Scene, or applies it to the current asset draft
when editing its definition. **Save Asset** then publishes that draft as usual.
**Discard** returns to the saved clip. Dirty clips must be saved/discarded before
changing selection, clip or editing context. Timeline411 undo/redo edits the
working copy; global undo/redo handles publication.

Rotations are atomic quaternion tracks, normalized and interpolated by shortest
arc. Their value editor identifies x/y/z/w explicitly. Position and scale expose
numeric X/Y/Z channels. Node bindings use source child-index paths, never ephemeral
Three.js UUIDs. Instance placement remains separate from animated internal nodes.

The supplied character uses LINEAR/STEP, while fox and butterfly use LINEAR.
Unsupported CUBICSPLINE import must be identified explicitly without silently
resampling or changing the source; tangent-aware authoring is a separate pending
5.2 task. This increment does not complete rigid-rig clip authoring, nested clip
scheduling or events, which retain their existing unchecked plan tasks.

## Evidence

- Full laboratory regression: **220 tests in 32 files**. After the row-window
  change, the focused conversion/component run passes **5 tests in 2 files**.
- Shared Timeline411 and existing TMOG editor regression: **134 tests in 25 files**,
  including quaternion values, unchanged Euler/document behavior and row-window editing.
- Core/application TypeScript, K511 ESLint and targeted shared-source ESLint,
  dependency boundaries, production build and
  existing game-editor compatibility build pass. The existing bundle-size warning remains.
- Isolated Chromium with real image decoding and WebGL2/SwiftShader: character
  (11 bones, attack/idle/walk), fox (32 bones, Take 001) and butterfly
  (157 bones, Animation) import, render and play without captured console/page errors.
- Character browser flow verifies key editing, local undo, guarded clip switching,
  Save animation, global undo/redo, clip switching, playback and divider resizing.
  A separate asset-draft flow verifies Save animation → Save Asset → select the
  scene instance, with the saved value retained.
- Regression coverage verifies source bytes remain unchanged, JSON round trips,
  undoable publication, clone isolation/rest reset, StrictMode lifecycle, discard,
  and preservation of pending edits across unrelated React updates.

The butterfly contains 53,835 source channel keys. Timeline411 now has an opt-in
row window: K511 renders only visible rows plus an overscan margin while retaining
all channels/keys in the document. Scrolling, offscreen editing and undo are tested.
The default shared view behavior remains unchanged for existing consumers.

Shared changes live in the canonical TMOG Timeline411 source: atomic quaternion
property/interpolation/editor support, optional event-row hiding and row windows,
and schema registration without redundant snapshot transactions. K511 continues
to use its forwarding package; no Timeline411 fork was copied into this repository.

![Character with edited animation](evidence/phase-5.1.4/character-edited.png)
![Fox animation in Timeline411](evidence/phase-5.1.4/fox.png)
![Butterfly animation in Timeline411](evidence/phase-5.1.4/butterfly.png)

The screenshots show user-supplied models; their binaries are not included.
Fox: _Low poly fox running animation_ by
[dragonsnap](https://sketchfab.com/dragon-snap),
[source](https://sketchfab.com/3d-models/low-poly-fox-running-animation-d3ea521c69a34307b0c149864031520c),
[CC BY 4.0](https://creativecommons.org/licenses/by/4.0/), per embedded metadata.
Butterfly: _Animated Flying Fluttering Butterfly Loop_ by
[LasquetiSpice](https://sketchfab.com/LasquetiSpice),
[source](https://sketchfab.com/3d-models/animated-flying-fluttering-butterfly-loop-80f8d9a6dadc411e89ca366cb0cfb0d9),
[CC BY 4.0](https://creativecommons.org/licenses/by/4.0/), per embedded metadata.

Workspace-wide TMOG lint was attempted, but its pnpm preflight aborted with
ERR_PNPM_ABORTED_REMOVE_MODULES_DIR_NO_TTY while attempting a dependency reinstall.
No reinstall was forced. This is distinct from the passing K511 lint and the
passing targeted lint for every modified shared Timeline411 source file.
