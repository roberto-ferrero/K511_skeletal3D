# Phase 5.1.1 — asset animation collections

> Updated contract: [phase 5.1.5](phase-5.1.5-asset-scopes.md) supersedes the historical MeshObject clip ownership and selection-driven timeline described below. Timelines belong to Scene/open assemblies; skeletal GLBs are RiggedAssembly assets.

- [x] **5.1.1.1 Contracts.** Add stable-ID collection operations for imported clips and authored asset clips. Preserve old documents, original GLB bytes and source provenance; persist source-clip removal without deleting source data.
- [x] **5.1.1.2 Controls.** Extend the central selector with New, Duplicate, Rename and Delete using existing Design System components. Validate names, guard pending edits, confirm deletion and handle an empty collection.
- [x] **5.1.1.3 Publication.** Reuse Scene asset publication and asset draft Save Asset. Make collection changes undoable, preserve linked instances, and reject broken clip references.
- [x] **5.1.1.4 Verification.** Test ID stability, independent copies, legacy documents, deletion/undo, validation, UI flows and publication. Run targeted/full regression, lint, typecheck/build and real-browser checks.
- [x] **5.1.1.5 Documentation.** Record evidence and check completed tasks in the main plan.

> UI update: [5.1.2](phase-5.1.2-instance-tracks.md) moves the collection into Inspector → Animations and adds Scene/assembly instance tracks. The central selector below is historical.

## UI and Design System

The existing central timeline panel keeps its layout and blue PanelHeader.

```text
Timeline411
Animation [selected clip v]   Asset name
[New] [Duplicate] [Rename] [Delete]
[Save animation] [Discard animation] [Rest pose]
Timeline411 editor
```

Use existing @tmog/react Select, Button, Input and Modal. New/Duplicate/Rename
open a named-animation form; Delete identifies the clip and offers Delete/Cancel.
Names must be nonempty, at most 160 characters and unique within the collection.
Failed validation keeps the form open. Loading/decode errors remain visible.
A dirty clip must be saved/discarded before collection actions. Opening a form
also guards background selection/history. Cancelling a form creates no history.

## Contract

IDs, rather than source array positions or names, identify selection and edits.
A duplicate owns independent snapshot/binding data and a new stable ID; renaming
preserves the ID. Removing an embedded source clip persists a suppression entry,
so it cannot reappear on reselection. Undo restores it without touching GLB bytes.
Existing importedClips overrides remain readable.

New clips start empty at one second and 30 fps. Assemblies and primitive assets
can manage their clip collections now; assigning parts, bones and IK channels
remains 5.1.2, and grouped Insert Pose remains 5.1.3. Existing imported tracks
remain editable and playable. Collection actions publish immediately in Scene,
or update the current draft; Save Asset publishes draft changes. Referenced clips
cannot be published as deleted while event rules still address them.

Inside Edit Asset, the collection belongs to the current definition, including
when a child is selected. Enter the child asset to manage its own clips.
Unsupported imported clips remain diagnosed; they can be removed from the
collection, but require an editable source adapter before duplication/renaming.

## Evidence

- **229 tests in 34 files** pass in the full laboratory regression.
- The subsequent keyboard/history check passes **7 tests in 3 files**.
  Ctrl/Cmd+Z works from collection controls; the shared key editor retains its own history.
- Core/application TypeScript, lint, dependency boundaries, production build and
  existing TMOG game-editor compatibility build pass. Formatting and Git whitespace
  checks pass. The pre-existing bundle-size warning remains.
- New domain tests cover stable source IDs, legacy overlays, independent duplicate
  snapshots, source suppression through JSON round trips, deletion/publication undo,
  case-insensitive name validation, empty clips, unsupported-source deletion, and
  rejection of deletion when an event still references the clip.
- Component tests exercise New/Duplicate/Rename/Delete, invalid names, cancellation,
  empty states, Scene history, imported source removal, retained GLB bytes, assembly
  draft history and Save Asset. Existing pending-edit/StrictMode tests still pass.
- Isolated Chromium with the supplied character verifies duplication, editing only
  the copy, dirty-action guards, source deletion and undo, rename, empty-clip
  creation/removal, Edit Asset publication, reselection and playback. No page or
  console errors were captured. The original GLB was not modified or added to Git.
- No shared Timeline411 source was changed in this increment; the existing shared
  editor, quaternion support and row window are reused.

![Animation collection and edited variant](evidence/phase-5.1.1/animation-collections.png)

Next: **5.1.2**, assign parts, bones and IK controls to authored clips. Collections
and imported variants are ready; this increment does not claim assembly rig-track
evaluation or the Insert Pose workflow.
