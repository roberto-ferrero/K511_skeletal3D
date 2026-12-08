# 5.1.6 Component editing and on-demand timeline rows

Approved decisions: adding a timeline target creates a reference only; properties
are activated individually. MeshObject accepts copies of other MeshObjects as
private static content, with no asset link. Imported groups, meshes and bones stay
inside the original rig. Double-click isolates a mesh/group. Base edits permanent
properties; Animation creates/updates keys at the playhead. No topology extraction.

## Steps

- [x] 5.1.6.1 Reuse the Timeline411 property catalog and initially collapsed, lazily mounted property rows.
- [x] 5.1.6.2 Add independent MeshObject content from the library in either editing context, with undo/publication.
- [x] 5.1.6.3 Expose imported topology, serializable base overrides and selection/isolation while preserving skins.
- [x] 5.1.6.4 Add explicit Base/Animation component editing, property keys and selection synchronization.
- [x] 5.1.6.5 Verify domain/runtime/UI tests, actual GLBs in Chromium, builds and documentation.

## UI / Design System

```text
Instances in: current scope       Viewport                    Inspector
Imported groups/meshes/bones      Selected component          Animations
  click: select                  double-click: isolate       Imported component
  double-click: isolate          breadcrumb: parent          [Base] [Animation]
                                                             Position / Rotation / Scale
Timeline: > component [+ property]                            Visibility / material (Base)
          > position (after explicit activation)
```

Reuse HierarchyTree/PanelHeader, @tmog/react Button, NumberInput, Input/Select.
Base and Animation are explicit buttons; no permission/authentication changes.
Loading/error states cover missing model bytes or incompatible selected content.
Empty clips allow adding a selected node without activating channels.
Hidden/collapsed rows are removed from DOM, not the serialized animation.
The existing row virtualization remains active; collapsed rows skip keyframe DOM.
References use immutable GLB child-index paths and stable instance IDs, never names.
Base transform overrides replace rest values without rewriting inverse bind matrices;
animated channels override their base values while the clip is active. Material and
visibility are static properties in this increment, consistent with existing tracks.
Save animation updates the draft; Save Asset publishes; undo/discard remain available.
Original GLB bytes and source assets copied into a MeshObject remain unchanged.

## Usage

1. In a Scene or assembly animation, select an instance and use **Add selection to
   timeline**. The new row is only a reference. Its **+** menu activates position,
   rotation or scale individually. Expand the object, then the property group.
2. In MeshObject editing, drag a MeshObject from the Library into the viewport,
   or select it and use **Place selected**. Select its private elements, position
   them relative to the fixed origin, then **Save Asset**. Assemblies are rejected.
   Repeated additions get unique internal names. Changing the source asset later
   does not change these copies.
3. In an imported RiggedAssembly, select original groups/meshes/bones in Instances
   or pick a visible mesh in the viewport. **Base** edits permanent local values.
   **Animation** edits transform keys at the current playhead; select/create a clip
   first. Visibility and materials are edited in Base only.
4. Double-click an imported mesh/group to isolate it. Its siblings are dimmed and
   cannot be picked. Double-click empty viewport space or use the breadcrumb to
   return one level. The timeline remains owned by the same imported assembly.
5. **Save animation** writes the current clip into the draft. **Save Asset** publishes
   it together with Base changes. Timeline undo/discard and asset draft undo/discard
   remain separate. Existing source animations keep their data; folding only removes
   rendered rows and keyframes.

## Verified outcome — 2026-10-30

- 253 K511 tests pass in 42 files. Nineteen focused copy/viewport tests pass again
  after tightening parent-transform guards and animated selection outlines.
- 136 shared Timeline411/game-editor tests pass in 25 files. The folding regression
  checks 80 objects, lazy property groups, removed keyframe DOM and unchanged data.
- TypeScript, lint, dependency boundaries, formatting, production and TMOG
  compatibility builds pass. The existing large-bundle warning remains.
- Chromium/WebGL with actual character.glb verifies reference-only insertion,
  property activation, key editing and folding; MeshObject copies in isolation
  and context (including repeated drag/drop); Base transforms, Animation keys,
  playback, viewport picking/isolation/parent exit and save/reopen. No browser errors.
- Runtime tests exercise actual TransformControls on an imported bone, commit,
  cancellation and late pointer-up. Source geometry/textures remain shared;
  mutable materials are private per mesh so one edit/focus cannot alter a sibling.
  The skeleton overlay stays aligned in transformed editing contexts.

Gizmos require uniform positive parent transforms, as in the existing scene editor;
numeric local editing remains available. This work edits existing imported topology
without extracting Library assets or changing weights/inverse binds. Authored rigid-rig
FK/IK timeline integration, Insert Pose, nested playback and events remain pending.

![Imported components and collapsed timeline](evidence/phase-5.1.6/components-rig.png)
![Isolated mesh with dimmed siblings](evidence/phase-5.1.6/components-isolated.png)
![Independent mesh content](evidence/phase-5.1.6/components-mesh.png)
