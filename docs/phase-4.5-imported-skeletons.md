# Phase 4.5 — imported GLB skeletons

> Updated contract: [phase 5.1.5](phase-5.1.5-asset-scopes.md) supersedes the historical MeshObject clip ownership and selection-driven timeline described below. Timelines belong to Scene/open assemblies; skeletal GLBs are RiggedAssembly assets.

- [ ] **4.5 Complete imported skeleton support and its visual acceptance check.**
  - [x] **4.5.1** Accept valid GLB skins and retain embedded animation clips and serializable import metadata.
  - [x] **4.5.2** Clone skeletons per occurrence, preserve shared geometry/textures, and dispose private skeleton state correctly.
  - [x] **4.5.3** Add an inspector clip preview with selection, play/pause, time and rest reset. Preview must not change authored data.
  - [ ] **4.5.4** Complete verification.
    - [x] **4.5.4.1** Verify malformed input, independent instances, undo/resource lifetime, static import regression, the import dialog and the supplied files with automated checks.
    - [ ] **4.5.4.2** Finish visual placement and independent-copy acceptance. Character/fox texture rendering and playback are verified in phase 5.1.4.

## Workflow

1. Choose **Import GLB** and select the model. A successful import creates a library
   asset and its first instance in one undoable operation.
2. Select that instance, or double-click its library entry to edit the asset.
   The inspector identifies an imported skeleton and shows its bone count.
3. In **Timeline411 below the viewport**, select an **Imported clip**. Use the
   play/pause button and playhead to inspect poses; **Rest pose** restores the
   original transform state. Playback itself never writes authored data.
   Editing and saving keys is now available in [phase 5.1.4](phase-5.1.4-imported-timeline.md).
4. Use **Frame selection** after loading if necessary. Camera framing does not
   alter the asset scale. Place additional copies through the existing library
   workflow; their skeletons and poses remain independent.
5. To include the complete model in an Assembly3D, use **Group selection**.
   **Convert GLB parts** is unavailable for skinned or animated models because
   splitting static meshes would break their skeleton or clip targets.

## Original phase 4.5 UI and contract

The inspector playback UI below was superseded by the central Timeline411
workbench in phase 5.1.4. The skeleton and resource ownership contract remains.

Keep the existing library, Instances and viewport panels. The inspector adds a
standard blue PanelHeader and DS Select/Button/NumberInput controls:

```text
[Imported model]
Skeleton: N bones
[Imported clip]
[Play / Pause] [Rest pose]
[Time (seconds)]   duration
Preview only; source clips remain inside the GLB.
```

A skinned import remains a MeshObject with an imported skeleton; it is not
silently converted into an authored rigid Assembly3D rig. Mesh source metadata
summarizes bone and clip counts, names and durations; original GLB bytes remain
authoritative. Geometry and textures are shared, but skeletons, materials and
animation evaluation are occurrence-local. Clips targeting unnamed nodes are
retargeted to the cloned node UUIDs. Preview supports deterministic seeking,
updates deformed bounds, and does not write authored data or history.

The importer validates skin references, inverse-bind accessor shape, skin
attribute counts, joint indices and weights. The current profile supports up
to four influences per vertex; additional influence sets, morph targets,
external resources and unsupported compression extensions remain rejected.
Skeleton bones must be contained in the imported default scene.

Imported bone/weight editing, retargeting, conversion into an authored rigid rig,
are separate follow-up work. Phase 5.1.4 adds editable imported tracks and shared
Timeline411 evaluation; this does not complete the rest of phase 5.

## Verification — 2026-10-29

- Core and application TypeScript, ESLint, domain dependency boundaries, and the
  production Vite build pass. Formatting and Git whitespace checks pass. The
  existing bundle-size warning remains. No shared TMOG or Timeline411 source changed.

- The full regression run passed **205 tests in 29 files** before the final two
  additional regressions. The subsequent focused run passed **12 tests in 3
  files**, including malformed joint data and the complete import-dialog flow.
- Generated two-bone fixtures verify weighted deformation, deterministic seek,
  clip switching/reset, named and unnamed node targets, repeated nested
  occurrences, independent copies, deformed bounds, private skeleton texture
  disposal, shared geometry lifetime, serialization and undo/redo.
- The dialog regression imports a skinned GLB, opens its asset draft, checks
  type/clip controls, returns without dirtying the asset, and undoes publication.
- Original supplied files were read without modification and decoded with the
  application's updated importer. Sampling every clip produced finite skinned
  vertex positions. No supplied binary was added to this repository.

| Supplied file                                          | Bones | Embedded clips                       | File verification                                                                                       |
| ------------------------------------------------------ | ----: | ------------------------------------ | ------------------------------------------------------------------------------------------------------- |
| Tarea511_skeletal3D/character.glb                      |    11 | attack (1 s), idle (2 s), walk (1 s) | Actual loader and CPU skinning; no textures.                                                            |
| Tarea511_skeletal3D/low_poly_fox_running_animation.glb |    32 | Take 001 (approximately 0.917 s)     | Actual loader and CPU skinning; image decoding replaced by a texture placeholder in the headless check. |
| 26_200_Kaizen/low_poly_fox_running_animation.glb       |    32 | Same clip                            | Byte-identical to the other fox file; both paths were checked.                                          |

The two fox files share SHA-256
`8a1d6aab56422d154e17a00bbc2d6d12e1fe659f748866077276dc52543353ac`.
The character file has SHA-256
`78e93db9a4977ebd27da4d1f1412e1789e27a791a94edad9cdcfbe7cc2e259c8`.

The original browser attempt stopped at URL verification. The later
[phase 5.1.4 workbench](phase-5.1.4-imported-timeline.md) verifies both models with
real texture decoding and animated rendering. The remaining unchecked visual
acceptance item is the two-copy placement/isolation scenario; automated clone
isolation coverage already passes.
