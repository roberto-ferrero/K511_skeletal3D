# Phase 3.2: asset drafts and atomic revision publication

> Historical phase report: the separate draft screen and row buttons described
> below have been superseded by the [unified GUI refinement](gui-refinement.md).
> Publication, revisions, conflict rules and draft protection still apply.

Phase 3.2 edits existing library definitions in an isolated draft. **Edit asset**
is available beside every library asset, including assets used only by another
assembly and assets without a scene instance.

## Workflow and context

The full-screen editor identifies the project, library or selected scene instance,
asset, published revision, dirty state, and the number of dependent assemblies and
scene instances. Placement and the selected instance's local overrides are not
copied into the definition draft.

```text
Asset draft                                                    [Back to scene]
Project > Scene > Tower A > Asset: Sample tower
Draft / Published revision                 Affected assemblies and instances
[Edit another asset]                       [Asset name]
[Child undo] [Redo] [Frame] [Move / Rotate / Scale]
[Children / parent / order]                 [Isolated 3D viewport]
                                           [Child transform / properties]
[Back to scene]                             [Discard] [Save Asset]
```

- Assemblies reuse the phase 3.1 child editor: add/remove/reorder/nest references,
  rename children, edit local transforms/visibility and mesh-root colors.
- Primitive definitions expose name, shape, color, roughness and metalness.
  Their preview uses the renderer's existing defaults for omitted material values.
- Imported whole GLB and part definitions expose their name and a read-only source
  preview. Geometry/material replacement is not introduced. Use assembly children
  for part transforms and local colors.
- **Save Asset** validates and publishes one revision, then reopens that published
  definition as a clean draft. It clears local child history and reports the
  revision and affected counts. It does not place another instance.
- **Discard** reloads the latest published definition and clears local changes
  and child history. It never modifies the live document.
- **Back to scene**, the close button, Escape and **Edit another asset** request
  navigation. A dirty draft presents **Save Asset / Discard / Cancel**. Save
  publishes before navigating; Discard navigates without publishing; Cancel
  retains the draft and current context.

The existing numeric transform fields apply on Enter/blur and cancel on Escape.
Unapplied child name/color inputs count as pending changes. Until they are applied
or reset, Save, child removal and child history navigation are disabled, and
selecting another child is rejected with an explanation. **Reset child fields**
restores those inputs. The leave dialog still offers Discard and Cancel.

A dirty draft installs a native beforeunload warning. It is removed on Save,
Discard or unmount. Browsers control whether that warning is shown; embedding
hosts must not silently unmount the whole editor with pending work. Session data
is still volatile: reloading loses the entire in-memory project, even after
publishing an asset revision.

## Isolation and publication contract

`openAssetDraft(project, assetId)` returns separate copied base and candidate
definitions. The lab edits a separate DocumentStore with independent render
resources. No draft preview, input edit or child-history entry touches the host
document, its redo stack or its published resource bytes.

`assetDraftChanged` compares authored content and treats omitted/empty node
override lists equivalently, so opening an older assembly does not make it dirty.

`prepareAssetPublication(latestProject, draft)`:

1. Validates the current project and both asset definitions.
2. Checks the current asset against the complete base definition, including its
   revision. Stale, removed or changed source assets reject publication. Identity,
   kind and schema version remain fixed; the draft cannot assign its own revision.
3. Rejects no-op saves; otherwise advances exactly one revision.
4. Validates the entire replacement project, including dependency cycles, stable
   targets, clips, rig bindings and override references.
5. Registers transitive dependent assembly IDs and affected scene instance IDs,
   deduplicated even when an asset is referenced repeatedly.
6. Returns a reversible command guarded against changes between preparation and
   execution. The command owns a snapshot, so later caller edits cannot alter it.

Unrelated host changes made while the draft was open are retained: preparation
uses the latest host document. A conflicting change to the edited asset rejects
Save and keeps the draft visible. Discard can then load the current version.
If the source asset is removed, the draft remains visible with an explicit notice;
Save and reload are unavailable, while navigation remains protected.

Publication replaces one definition atomically. Dependent definitions keep their
own authored revisions; their references resolve the new definition, and the
existing scene adapter refreshes affected render occurrences. Instance placements,
names and explicit overrides are not rewritten. Incompatible updates, including
removed overridden targets, reject the whole publication without deleting data.
Interactive conflict staging and resolution remain in phase 3.3.

## Affected-object registration and history

`EditorCommand.publication` describes the edited asset, previous/next revision,
dependentAssetIds and instanceIds. DocumentStore records a copied descriptor with
the successful history entry and exposes it through `lastChange`, along with
label, direction (`execute`, `undo`, `redo`) and a monotonically increasing
sequence. Embedded consumers can subscribe and process each sequence once; preview
notifications do not represent new publication events.

Undo restores the previous project snapshot, including the definition revision.
Redo restores the published snapshot. Both expose the original publication
descriptor with the corresponding direction. Returned change data is copied.
Drafts, publication notifications and history remain editor/session state and are
not added to serialized ProjectDocument.

The current library is the asset collection inside DocumentStore. Publication
uses that authoritative transaction and history; it does not write a second,
independent MemoryAssetRepository and risk divergent state.

## UI states and Design System

| Surface                                  | Shared component / behavior                             |
| ---------------------------------------- | ------------------------------------------------------- |
| Library entry and footer actions         | `@tmog/react` Button                                    |
| Draft and unsaved-change dialog          | `@tmog/react` Modal; scrollable body and visible footer |
| Asset name, navigation, primitive fields | Input, Select, ColorInput, NumberInput                  |
| Assembly child hierarchy                 | `@k511/ds` HierarchyTree                                |
| Preview and child editing                | Shared AssemblyEditor, Viewport and inspectors          |

Clean drafts disable Save/Discard. Empty assemblies retain the existing Add child
empty state. Invalid drafts keep their input and an error message. Resource loading,
missing-byte errors, retry and unavailable WebGL use the existing viewport states;
numeric editing remains available. No new backend permission or authentication
state is introduced. Controls and messages are localized in English and Spanish.

## Verification — 2026-10-29

- **147 tests pass across 17 files**, including 17 new tests: nine core publication
  tests and eight draft-editor tests.
- Core tests cover copy isolation, no-op detection, exact revision advancement,
  transitive impact registration, private notification snapshots, rendered inherited
  colors, preserved local colors/placements, undo/redo, stale/removal checks,
  unrelated host edits, preparation races, identity restrictions, dependency cycles,
  incompatible target rejection and immutable prepared commands.
- Component tests cover context, clean/dirty state, isolated child editing,
  Save/Discard/Cancel, guarded asset switching, beforeunload registration/removal,
  unapplied child fields, invalid-input retention/recovery, stale revisions,
  primitive editing and actual imported-GLB metadata/byte preservation.
- All prior phase 1–3.1 tests remain green, including composition, cancellation,
  resource ownership and independent Timeline411 players.
- TypeScript (including the DOM/Node-free core), ESLint, module-boundary checks,
  production build, formatting and Git whitespace checks pass. The previous
  production bundle-size warning remains.

Browser verification on a fresh localhost:5110 load covers:

1. Editing Sample tower's cap to Y=3.3 in an isolated dirty draft.
2. Leaving through the Save/Discard/Cancel dialog; Cancel retains the edit.
3. Saving revision 2 and verifying two linked scene instances retain their placement.
4. Undo/redo restoring revision 1/2.
5. Discarding a pending name while navigating to Blue block.
6. Saving its color as #00aa88, registering one dependent assembly and two instances,
   and observing both rendered towers update.
7. Spanish labels and no warnings/errors in the fresh tab's console.

The Vite development server was restarted after stale hot-reload modules were
detected during editing; the final browser checks used a fresh tab after restart.
Evidence: [isolated draft](evidence/phase-3.2/draft.png),
[leave guard](evidence/phase-3.2/unsaved.png), and
[published linked instances](evidence/phase-3.2/published.png).

The rejection-only behavior at this checkpoint is superseded by
[phase 3.3 override reconciliation](phase-3.3-overrides.md), including interactive
conflict resolution. Rigging, IK, scene animation and database persistence remain
in later phases. No upstream TMOG or Timeline411 source was changed.
