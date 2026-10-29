# Phase 3.3 — linked properties and publication conflicts

Implemented and verified on 2026-10-29 in K511_skeletal3D.

## 3.3.1 Explicit local values

Select an Assembly3D instance and open **Linked properties** in its inspector.
Choose an **Asset part** and **Property**, edit the value, then choose **Apply
local value**. The inspector shows whether the value is inherited or local and
also displays the inherited value. Applying a value equal to the current default
still records explicit intent. **Reset to Asset** removes that record and
immediately reads the latest inherited value.

The same inspector is available for nested assembly children in a definition
draft. Those edits belong to that child occurrence in the containing asset.
Pending fields must be applied or canceled before selecting another child or
saving the draft. All controls use the shared TMOG Design System; labels are
available in English and Spanish.

Records retain the existing serializable shape:

```json
{
  "target": { "kind": "node", "occurrenceIds": ["left-arm"], "id": "hand" },
  "propertyPath": ["transform", "position"],
  "value": [0, 2, 0]
}
```

The path follows definition occurrence IDs, then a stable target ID; it never
uses names or child-array indexes. Renaming or reordering preserves identity.
Node transforms use position, quaternion rotation and scale channels; each
channel is one property value. Axes are edited numerically together and reset
together. The UI presents rotation in degrees.

Supported authored properties:

| Target               | Properties                            | Validation                                                                  |
| -------------------- | ------------------------------------- | --------------------------------------------------------------------------- |
| Definition node      | Position, rotation, scale, visibility | Finite vectors, normalized quaternion, invertible scale, boolean visibility |
| Mesh occurrence root | Color, roughness, metalness           | Hex color, finite values in [0, 1]                                          |

Scene placement transforms and visibility remain owned by the scene instance,
outside asset overrides. Standalone mesh instances retain their existing color
editor. Original GLB materials may vary across internal meshes; the inspector
reports **Original imported materials**, and Reset restores those source values.

## 3.3.2 Inheritance and propagation

Evaluation order is:

1. Published target definition.
2. Inner child-occurrence overrides, followed by outer occurrence overrides.
3. Scene-instance overrides.

A publication compares the frozen previous definition with its candidate and
the latest live local records. Only valid inherited properties adopt the new
definition. Explicit records remain explicit even when their value equals an
old or new default. Unrelated host edits made before Save are included in the
prepared project; changes after preparation invalidate that transaction.

The Three.js adapter applies nested transforms, visibility and material
properties in that order. Material changes affect only the target mesh asset's
content, excluding semantic child placements. Geometry/textures remain shared;
materials and poses are private. Root mesh color edits retain the existing fast
path without replacing the material. Other nested changes can rebuild the
affected occurrence from shared resource data.

The core property registry, inherited-value reader and command are exported as
`propertyPaths`, `listOverrideTargets`, `inheritedOverrideValue` and
`setInstanceOverride`. Pass `undefined` as the command value to reset a property.
Known property values are checked when loading a document as well as when editing.
Opaque future properties remain serializable with an unsupported-rendering
diagnostic; no dynamic property assignment is used.

## 3.3.3 Staged conflict resolution

**Save Asset** validates structural references first and examines every local
record owned by a scene instance or an assembly child occurrence. Removed
targets, incompatible property/target combinations and newly invalid values
produce a staged conflict. No library, instance, revision or history change
occurs while decisions are pending.

The conflict dialog displays the owner, target, property, retained local value,
and previous/new inherited values when available. Each record requires an
explicit choice:

- **Remap local value:** choose a compatible target. Its property and local
  value are retained.
- **Discard local value:** remove that specific record.

Nothing is selected automatically. **Publish resolved revision** remains
disabled until every conflict has a decision. Remapping cannot overwrite
another local record: destination collisions reject the entire publication.
**Cancel** closes only the resolver and keeps the draft. A stale live project
also rejects the whole transaction, retains the choices and asks the user to
cancel and retry Save against current data.

`prepareAssetPublication` preserves its conflict-free command API. When
decisions are needed it throws `AssetPublicationConflictError`, whose `stage`
contains serializable before/proposed snapshots and retained conflicts.
`resolveAssetPublication(stage, resolutions)` validates all decisions and
returns one guarded command. Stage data is transient and is not part of the
persisted ProjectDocument schema.

Other structural errors, including dependency cycles and dangling rig/clip/event
references, continue to reject Save with the draft retained. This resolver edits
property overrides only. Opaque future properties can be retained or explicitly
discarded; remapping offers only combinations supported by the current registry.

## 3.3.4 Atomic history and publication metadata

Publication commits the new primary asset revision, resolved local records and
propagation as one history entry. If resolving a child-owned record modifies
another asset definition, that asset's revision also increments once.
`publication.reconciledAssetIds` lists those additional revisions; the existing
dependent-asset and instance lists include their transitive impact.

One Undo restores all definitions, placements, revisions and local records.
Redo reapplies the same resolved snapshot. Runtime objects and source bytes are
not stored in history; the renderer reconstructs effective appearances from the
restored authored document.

## Verification

- **158 tests pass across 19 files**, including 11 new phase 3.3 tests.
- Core/adapter tests cover repeated nested assets, two scene instances, two
  successive revisions, equal-default intent, rename/reorder, precedence,
  reset, material isolation, shared geometry/textures, actual GLB restoration,
  rig scale constraints, validation, retained conflicts, remap/discard,
  collisions, stale stages and atomic undo/redo.
- Component tests cover inherited/local indicators, applying and resetting
  values, pending field controls, conflict cancellation, remapping, explicit
  discard, stale publication and preserved choices.
- Typecheck (including the DOM/Node-free core), lint, module boundaries,
  production build, formatting and Git whitespace checks pass. The existing
  bundle-size warning remains.
- A fresh localhost browser session used the sample towers. Tower A received
  a base-position override [1.2, 0.1, 0]. Removing base from the draft opened
  a retained conflict. Cancel preserved the draft. Remapping to cap published
  revision 2 for both instances, preserved Tower A's scene placement, and
  affected only its local cap. Undo restored base and its local value; Redo
  reapplied the publication. Reset restored cap's inherited [0, 2, 0].
- Browser inspection also verified the corrected narrow inspector layout and
  English/Spanish controls. GLB checks used the real loader in automated tests.
  No browser upload was needed.

Evidence: [retained conflict](evidence/phase-3.3/conflict.png) and
[resolved local value beside the other linked instance](evidence/phase-3.3/linked-overrides.png).

Subphase **3.3** is complete. **3.4** remains the consolidated phase 3 acceptance
checkpoint. Rigging, IK, scene clips, events and database persistence remain in
later phases. No upstream TMOG or Timeline411 source was changed.
