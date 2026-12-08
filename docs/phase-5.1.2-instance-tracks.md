# 5.1.2 Instance tracks and inspector animation list

The requested increment moves collection management above Rig in the Inspector
and adds the selected Scene/assembly instance to the active clip. Selecting an
existing target highlights/reveals its object row; no duplicate target is added.
Scope remains fixed until entering/leaving an asset. MeshObject has no internal timeline.

## Steps

- [x] 5.1.2.1 Inspector animation list using the existing library/instance row control; New/Duplicate/Rename/Delete and guarded selection.
- [x] 5.1.2.2 Stable instance bindings, a reference-only Add selection action and on-demand properties, with save/discard.
- [x] 5.1.2.3 Live viewport evaluation, external-selection row reveal/highlight and restoration of authored transforms.
- [x] 5.1.2.4 Automated/browser verification, builds and documentation.

## UI / Design System

```text
Inspector                            Center bottom
Asset definition                     Timeline411 · scope · clip
Animations                           [play/time] [Add selection] [save/discard]
[+][duplicate][rename][delete]        object / position / rotation / scale rows
animation rows (scroll)
Rig
Selected element properties
```

Reuse @tmog/react Button/Input/Modal, @k511/ds PanelHeader and HierarchyTree.
Collection actions use icon buttons with accessible labels/titles. A single
shared clip controller renders the list into the inspector and the timeline
into the center. Empty collections direct creation to the inspector; loading
and unsupported clips retain explicit feedback. No authentication applies.

As refined in [5.1.6](phase-5.1.6-component-editing.md), adding creates only the
reference. The native property catalog activates position, scale or atomic
quaternion rotation independently, with an initial key at frame zero. Bindings use IDs,
never names. One Add action is undoable in timeline history. Further keys use
the existing Timeline411 editor. Save animation updates Scene history or the
current assembly draft; Save Asset publishes the draft. Editing keys does not
write authored placements. Preview locks transforms of controlled instances;
Rest pose restores authored data. Selection remains possible while keys are dirty.

This increment covers Scene and assembly child instances. Rig-bound pieces,
bone/IK target authoring and imported skeleton topology editing retain their
separate pending work; no competing rig/animation writer is introduced.

## Verification

Domain/runtime tests: duplicate prevention, initial values, seek/key editing,
undo/redo, snapshots, missing targets, independent copies and preview cleanup.
UI tests: inspector placement/list actions, dirty switching guard, add/show
selection, selection changes while dirty, Save/Discard and scope isolation.
Browser: sample tower body addition, edit/play/reopen, selecting cap/body,
Scene targeting, compact layout and real imported animation regression.
Run K511 tests, upstream Timeline411 tests, TypeScript, lint, builds and format.

## Usage

1. Select or create an animation in Inspector → Animations, above Rig.
2. Select an instance in Instances or the viewport. Use Add selection to timeline.
3. Use the object row's + menu to activate position, scale or rotation.
   Expand the object and property group. Seek to another time, click the
   channel's diamond to insert a key, then edit
   its value. Interpolated values between keys are read-only in Timeline411.
4. Selecting an existing target reveals/highlights its row and enables Show
   selection in timeline. This does not replace the keyframe selection.
5. Save animation commits the clip to its scope; Save Asset publishes an assembly
   draft. Discard animation restores the saved clip. Rest pose restores authored
   transforms; save/discard pending keys before editing authored properties.
6. Collection rows select independent clips. New/Duplicate/Rename/Delete use the
   icon buttons. Dirty clips guard switching; same-scope instance selection remains
   available so additional targets can be added.

## Verified outcome — 2026-10-30

- 244 K511 tests in 38 files pass; 19 targeted runtime tests were rerun after
  tightening preview restoration to avoid touching unrelated runtime poses.
- 135 upstream Timeline411/game-editor tests in 25 files pass.
- TypeScript, lint, dependency boundaries, formatting, production build and
  TMOG compatibility build pass. Vite retains the existing large-bundle warning.
- Chromium verifies context editing of the sample tower, body/cap addition,
  selection reveal, key insertion/editing/interpolation, save/reopen, collection
  duplication/rename, Scene timeline isolation, and real character.glb clip
  duplication/editing/playback. No browser errors.
- The shared Timeline411 view adds setActiveObject with optional row reveal,
  independent of keyframe selection and compatible with virtualized rows.

![Inspector collection and instance tracks](evidence/phase-5.1.2/instance-timeline.png)
![Imported RiggedAssembly collection](evidence/phase-5.1.2/instance-imported.png)

Bone/IK authoring and nested playback remain unchecked in the main plan. Preview
here evaluates the current scope; it does not start child internal clips or event
rules automatically.
