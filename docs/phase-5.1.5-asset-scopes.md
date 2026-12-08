# 5.1.5 Asset content editing and timeline scopes

Approved behavior: MeshObject contains private static elements and has no internal
timeline. Scene and Assembly3D own animation collections. Selecting an instance
never changes the timeline owner. Entering an asset changes the editing scope.
Imported skeletons are RiggedAssembly; animated models without skeletons are
Assembly3D. Preserve original GLB bytes and edited clips.

## Steps

- [x] 5.1.5.1 Define serializable content, imported assemblies, Scene clips and legacy migration.
- [x] 5.1.5.2 Edit MeshObject elements with existing transform/material tools and asset publication/history.
- [x] 5.1.5.3 Import and render animated/skeletal GLBs as assemblies without detaching skins or bones.
- [x] 5.1.5.4 Bind the timeline to the open scope, with Scene collections and explicit scope labels.
- [x] 5.1.5.5 Verify regression, real-browser character/static editing, builds and documentation.

## UI/UX

```text
Library            Viewport / editing breadcrumb             Inspector
                   Select instance: remain in current scope   Asset type
Instances          Enter MeshObject: private element editing  Transform/material
                   Timeline: Scene | current assembly
                   MeshObject: no internal timeline
```

Private mesh elements are selected in the viewport or an inspector selector;
they are not public instances. Reuse the current editor layout, context veil,
origin grid, Save Asset/Discard, undo/redo and pending-edit guards.
Loading or invalid static content prevents entering its editor and reports an
error; no partial asset publication. Empty Scene/assembly collections offer New
animation. Mesh scope explicitly explains that animation belongs to its parent.
Permissions/auth do not apply to this local session editor.

## Design System inventory

Existing @tmog/react Button, Select, Input, ColorInput, NumberInput and Modal;
@k511/ds PanelHeader; existing TransformInspector, ViewportTools and Timeline411.
No new external design-system component is required.

## Validation

Run targeted domain/render/UI regressions, full K511 tests, typecheck, lint,
format check, production and compatibility builds. Exercise real character.glb
scope navigation and a static multi-mesh asset in Chromium. Record limitations:
adding arbitrary Scene/assembly tracks remains 5.1.2; imported tracks remain
editable with the existing Timeline411 adapter.

## Implementation and evidence — 2026-10-30

- 237 tests in 36 files pass. Core/app TypeScript, lint/boundaries, production
  and TMOG compatibility builds pass.
- Browser: actual character.glb → RiggedAssembly, duplicate/edit/save/play its
  clip, return to Scene and recover the Scene collection, re-enter and recover
  the edited imported clip.
- Browser: textured static GLB → select each private submesh directly in the
  viewport, drag its gizmo, undo, edit Position/Rotation/Scale numerically,
  publish and reopen with the same geometry transforms. No instance-name
  controls or animation actions appear inside MeshObject.
- Regression includes continuing to edit after Save Asset replaces the private
  draft store. The inspector gesture follows the replacement store.
- Static GLB extraction keeps geometry/textures and original materials until a
  material edit. Unrepresentable shear is rejected instead of approximated.
- Imported graphs stay intact as an importedModel component; their bone/node
  tracks are editable, while weight/topology editing remains out of scope.
- The existing bundle-size warning is unchanged.

![Imported RiggedAssembly and its internal timeline](evidence/phase-5.1.5/scope-rig.png)
![Private MeshObject elements and transform gizmo](evidence/phase-5.1.5/scope-mesh.png)
![Scene retains its own animation collection](evidence/phase-5.1.5/scope-scene.png)
