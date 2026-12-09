# Using Timeline411 for K511 clips

## 1. Locate the running engine

The historical K411_theatrejs repository demonstrates both Theatre.js Studio and the standalone Timeline411 HTML/SVG editor. K511 uses the **TMOG-integrated Timeline411** at `tmog-frontend-react/src/features/timeline`. Its README records the original K411 source commit `13f1b7fb4bf8db1caffb1893c804fd480df2c7d1` and the source manifest. The bridge resolves exactly one copy through K511 setup. Use `@tmog/timeline411/core` for engine operations and `@tmog/timeline411/view` for the DOM editor. The generic core is independent of Three.js, React and either host's storage. [Bridge exports](../../packages/timeline411/src/core.ts) · [Alias resolution](../../scripts/aliases.mjs) · [Dependency setup](README.md)

A K511 **clip** carries a stable clip ID, a display name, a sheet ID, a Timeline411 document and host bindings. Authored instance clips use `targets`; imported clips use `bindings` with source node paths, labels and rest transforms. K511 creates a separate editable document for each clip. The default sheet ID `clip` can recur in different documents. Use owner and clip ID to select the document. JSON exported by the generic view describes the timeline; the K511 snapshot also carries the target mapping required to pose the model. [Clip schemas](../../packages/editor3d-core/src/model.ts) · [Clip collections](../../packages/editor3d-core/src/animationCollections.ts)

## 2. Establish the owner before binding a target

| Author action                                      | Active timeline                                          | Possible target                                                                                                    |
| -------------------------------------------------- | -------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------ |
| Select Tower A in Scene                            | Selected animation of Scene, stored on `project.clips`   | Tower A's placement in Scene                                                                                       |
| Enter Tower A and select its body child            | Selected internal animation of the shared tower assembly | Body's local placement in the tower                                                                                |
| Enter an imported character nested under the tower | Selected internal animation of that character definition | GLB node identified by source child-index path                                                                     |
| Isolate a mesh within that imported character      | Same character clip                                      | The isolated source mesh and its exposed local transforms                                                          |
| Enter an authored MeshObject                       | Static content editor with no internal timeline          | Private elements can be repositioned relative to the asset origin. Return to the parent to animate the occurrence. |

For example, create a Scene clip named **Arrival**, a tower clip named **Raise body** and a character clip named **Wave**. Editing Arrival may move Tower A across the stage. Editing Raise body may move a named child inside the tower. Editing Wave may rotate a hand. Only entering/leaving an asset changes the collection. Selecting a sibling, picking a bone or highlighting an existing track keeps the current clip. All linked instances share a saved change to the asset definition. The current release edits these clips separately. The parent clip does not yet schedule Raise body or Wave for playback. [Scope normalization](../../packages/editor3d-core/src/assetScopes.ts) · [Scope UI tests](../../tests/asset-scopes-ui.test.tsx)

## 3. Add, evaluate and save one target

The following TypeScript function works inside the configured K511 workspace. Pass an existing authored clip and a direct placement in its owner. The result is a serializable candidate clip which the caller can commit to Scene or an assembly draft.

```ts
import type { AnimationClip, AssetInstance } from "@k511/core";
import {
  addInstanceToTimeline,
  createInstanceTimeline,
  instanceClipSnapshot,
  instanceObjectKey,
  sampleInstanceTimeline,
} from "@k511/three";
import { getTimelineObjectPropertyCatalog } from "@tmog/timeline411/core";

export function addPosition(clip: AnimationClip, child: AssetInstance) {
  const timeline = createInstanceTimeline(clip);
  try {
    const bound = addInstanceToTimeline(timeline, clip, child);
    const key = instanceObjectKey(bound, child.id)!;
    const object = timeline.composition(bound.sheetId).getObject(key)!;
    const catalog = getTimelineObjectPropertyCatalog(object)!;
    if (
      catalog.getAvailableEntries().some((entry) => entry.label === "position")
    ) {
      catalog.activate('["position"]');
    }
    timeline.getPlayer(bound.sheetId).seek(0.5);
    const poses = sampleInstanceTimeline(timeline, bound);
    return { poses, clip: instanceClipSnapshot(bound, timeline) };
  } finally {
    timeline.dispose();
  }
}
```

1. **Bind a reference.** `addInstanceToTimeline` ensures an object in one undoable transaction. Keep its returned clip metadata. A reference with zero active channels produces no instance pose. Selecting an existing reference highlights/reveals the row.
2. **Activate a property.** The native property catalog reads the current authored value. Position, rotation and scale are one track each: position and scale are `vector3` values (`{x, y, z}`, keyed together, each component interpolated on its own), and rotation is one atomic, normalized quaternion with shortest-path interpolation. The timeline row shows and takes rotation as XYZ Euler degrees ("0, 90, 0"; four numbers are still read as a quaternion). Timelines saved with one track per axis (`["position","x"]`…) are merged into one track when opened (`mergeAxisTracks`): a key wherever any axis had one. Independent scalar quaternion keys would change the motion. Channels without animation fall back to the current authored/base value. Activate a channel, expand it, seek and use its diamond to add keys.
3. **Evaluate without writing back.** `sampleInstanceTimeline` returns instance-local transforms for the current time. Apply them transiently through the viewport. `instanceClipSnapshot` serializes validated timeline state and retained bindings. Save animation in Scene enters document history. In an asset it changes the draft; Save Asset publishes the revision. Timeline undo/redo operates inside the working clip. Dirty clips guard switching or leaving until resolved. Rest pose/disposal clears the preview.
4. **Mount the shared view.** Use `new Timeline411HtmlView(timeline, sheetId, options)` and `view.mount(element)`. K511 sets `showEvents: true` (imported clips keep their events with the clip's edits; the GLB is not changed), `virtualizeRows: true`, `initiallyCollapsed: true` and `deferCollapsedContent: true`. Expanding mounts property groups, then channels/keyframes. Collapsing removes their DOM while retaining all tracks. `setActiveObject` synchronizes selection independently of keyframe selection. Subscribe to document changes and evaluation; unsubscribe, restore the scene and dispose the view and engine on scope change or unmount.

On a frame where a timeline-driven instance has a keyframe, the viewport keeps its gizmo: `SceneViewport.setInstanceKeying({ editable, commit })` lets the drag key that frame (`keyInstanceTransform`) instead of changing the instance's rest; between keyframes the gizmo is hidden.

[Transform property catalog](../../packages/editor3d-three/src/transformChannels.ts) · [Axis track migration](../../packages/editor3d-three/src/vectorTracks.ts) · [Instance clip adapter](../../packages/editor3d-three/src/instanceClip.ts) · [Reference-only example and assertions](../../tests/component-authoring.test.ts) · [Complete React lifecycle](../../packages/editor3d-lab/src/ImportedTimeline.tsx)

## 4. Convert and edit GLB clips

For an imported assembly, decode the retained source resource. `importClip(root, index, resourceId)` converts supported position, rotation and scale tracks into a Timeline411 document while retaining original key times and LINEAR/STEP semantics. It binds each object to a stable child-index path within the decoded source. Unsupported tracks report their limitation. A model may import successfully even when a particular clip cannot be edited, for example because it uses CUBICSPLINE tangents.

Use `createClipTimeline` with the latest Base transform resolver, `addImportedComponent` for a reference and `keyImportedComponent` to create/update the edited channel at the playhead. `sampleClip` returns node poses. Apply them only to the occurrence being previewed. `clipSnapshot` serializes the working document and the surviving source bindings. Imported source clips have IDs such as `glb-clip-0`. Edited clips overlay source entries by ID. Deleting a source clip records its index in `hiddenImportedClips`. Duplicate gets a fresh ID, retains provenance and edits independently. New imported clips have `sourceIndex: null`. Original GLB bytes remain immutable. [Imported clip adapter](../../packages/editor3d-three/src/importedClip.ts) · [Source overlays](../../packages/editor3d-core/src/animationCollections.ts) · [Keying and undo tests](../../tests/imported-components.test.ts)

## 5. Implement nested playback in the next phase

The agreed design for **playing** a clip inside a clip has these acceptance conditions. They are open work, distinct from the delivered scope navigation and clip editor above.

- [ ] **5.1.2.5 / 5.1.3** Bind authored FK bones and IK controls. Add Insert Pose as one undoable multichannel edit. Preserve a single writer for each transform.
- [ ] **5.3** Give each occurrence its own player time and evaluated pose while reusing shared immutable clip definitions. Resolve defaults and overrides, evaluate animation, solve IK, then apply bound piece transforms. Seeking directly to a time must reproduce forward playback there.
- [ ] **5.4** Give the parent an explicit reference to a named child occurrence and stable child clip ID, with a start time and local-time mapping. For a 1× schedule starting at parent 2 s and child 0 s, seeking the parent to 2.5 s should evaluate the child at 0.5 s. A parent may animate the child's placement while the child animates its internals. Diagnose overlapping schedules, cycles and competing independent playback. Define boundaries and looping explicitly.
- [ ] **5.5 / 6** Verify two linked robots at different local times and direct seek versus incremental playback. Runtime events such as click, named event, marker and completion are planned to resolve in occurrence scope. Editing or scrubbing must produce no gameplay side effects. The event-rule schema exists; the dispatch loop, rule UI and Test Scene acceptance are pending.

[Numbered implementation plan](../plans/2026-10-28-3d-editor-lab/plan.md) · [Timing and event contracts](../plans/2026-10-28-3d-editor-lab/spec.md)
