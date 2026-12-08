# Phase 2.2: primitive authoring and GLB import

## Scope

The library can create box, sphere, cylinder and plane assets, or import a
self-contained GLB. Each operation adds an asset and its first named scene
instance in one undoable command. Select a library row or a hierarchy row to
edit the instance using the existing numeric inspector and local gizmos.

Repeated placement, resource sharing and per-instance color editing are now
implemented in [phase 2.3](phase-2.3-instances.md). The complete phase 2 acceptance
scenario is now verified in [phase 2.4](phase-2.4-acceptance.md).
Publishing edited asset drafts belongs to phase 3.

## Authoring workflow

1. Choose **Add primitive**, choose a shape, and optionally enter an asset name.
2. Set a hexadecimal base color, roughness and metalness. Both numeric material
   settings range from zero to one. Older documents without these fields keep
   the previous renderer defaults (0.65 and 0.05).
3. Choose **Create asset**. The first instance starts with an identity transform
   and is selected. Duplicate display names receive unique scene sibling names.
4. Edit position, rotation and scale in the inspector or viewport. Escape,
   commit, undo and redo retain phase 2.1 behavior. Primitive dimensions are
   controlled through instance scale; geometry editing is not included.

For a model, choose **Import GLB** and select a `.glb` file up to 64 MiB.
The file is read and validated before publication. The library announces
loading, success, failure or cancellation. Cancel ignores pending results and
releases decoded models. Retry reads the same selected file again; choose
**Import GLB** to select a different export. A failed import leaves the document
and its history intact. If a transform gesture is active when import finishes,
finish or cancel that gesture and retry.

Use **Frame selection** or **Frame all** after an imported resource finishes
loading. Framing changes the editor camera, never the model's geometry,
authored scale, local offsets or pivot. A multi-mesh GLB remains one MeshObject;
static parts can be exposed through the phase 3 conversion. Skinned or animated
models retain their complete hierarchy and cannot use that static conversion.

## Supported GLB profile

The adapter uses the installed Three.js r175 GLTFLoader. It retains internal
hierarchy and local matrices/transforms, triangle geometry, UVs, PBR material
settings, material assignments, transparency, sidedness and embedded PNG/JPEG
textures. Images may use embedded buffer views or PNG/JPEG data URIs.
All source bytes are retained, including content not displayed by the editor.

Preflight checks reject malformed GLB headers/chunks, missing buffer ranges,
invalid/cyclic hierarchies, missing image buffer views, and external buffers or
image sidecars. No sidecar URL is fetched. Texture decode failures are checked
explicitly because GLTFLoader can otherwise return a model with a missing map.
A missing texture fails the import instead of silently publishing that model.

The current extension allowlist covers `KHR_texture_transform`,
`KHR_mesh_quantization`, and the r175 material extensions for unlit, clearcoat,
IOR, transmission, volume, specular, sheen, iridescence, anisotropy, emissive
strength and dispersion. The archived `KHR_materials_pbrSpecularGlossiness`
workflow is handled by a dedicated compatibility adapter; see the
[legacy material guide](phase-4.6-legacy-materials.md). Unsupported extensions are reported by name,
including Draco, Meshopt and Basis/KTX2, which require additional decoders.
Valid skins with up to four influences per vertex are supported by the
[phase 4.5 importer](phase-4.5-imported-skeletons.md). Morph targets, additional
skin influence sets and point/line primitives are explicitly rejected.

Embedded skeletal and node-animation clips are available for transient inspector
preview; they are not imported as editable Timeline411 tracks. Imported cameras
do not replace the editor camera. Only the default GLB scene is displayed; a
notice identifies files with additional scenes. This is a bounded import
profile, not a general-purpose glTF conformance validator.

## Data and ownership boundaries

- `@k511/core` validates primitive material settings and provides `addAsset`.
  Asset definition, resource metadata and first placement enter history together.
  The core still has no DOM, React or Three.js dependency.
- `AssetImport` orchestrates file reads, preflight/decode, repository writes and
  document publication. A generation token invalidates cancelled/superseded
  work. Staged bytes are removed if publication fails or cancellation wins.
- `ResourceRepository` stores copied original bytes under a stable resource ID.
  It now includes `remove(id)` for rollback. Metadata, IDs and asset references
  are serializable; File objects, render objects and object URLs are not stored
  in the document. Three.js may use temporary blob URLs while decoding embedded
  images; the loader/adapter revoke them after completion or failure.
- `EditorLab` accepts an optional `resourceRepository` next to `documentStore`.
  Hosts restoring a document with GLB references must supply its bytes through
  that port. Without the bytes, the viewport reports the missing resource and
  offers retry while preserving the document and numeric editing.
- `ResourceModels` owns decoded source models. Phase 2.3 replaces the initial
  independent geometry/texture wrappers with immutable shared geometry/textures
  and private material clones. Source resources and image pixels are released
  after the final scene lease; late asynchronous results are disposed.
  See [the current ownership policy](phase-2.3-instances.md#ownership-and-disposal).

Successful imports keep their source bytes through undo/redo. Unreferenced
bytes remain until their session ends, even if a later command prunes the redo
branch. Decoded sources are now released after their final scene reference;
undo can decode the retained bytes again. The original phase 2.2 implementation
kept decoded entries until viewport teardown; phase 2.3 supersedes that policy.

No database, automatic persistence, remote upload or portable project export
is introduced. Reloading the standalone lab starts an empty session. A JSON
document alone cannot reconstruct imported binary resources.

## Verification

Focused tests cover primitive commands/material validation, atomic import and
undo/redo, exact byte retention, invalid GLBs, external dependencies, unsupported
features, texture-loader failure, cancellation at read/decode/persistence,
retry, active-gesture protection, actual GLTFLoader hierarchy/PBR output,
resource-backed picking/bounds, missing-resource recovery and late disposal.
Component tests cover empty/populated/loading/error/retry/cancel states,
creation, selection, transform history and ES/EN controls.

The browser check uses an original generated GLB fixture with two quads under a
translated parent and a four-color PNG. The [browser fixture](../tests/fixtures/textured-parts.glb)
is included in the repository. The check verifies rendered textures and
separate mesh offsets with identity instance placement. The primitive dialog,
shape selection and numeric transforms are also checked in the browser.
JSDOM does not calculate dropdown geometry, so its component test follows the
Design System's text-selection pattern; visible dropdown behavior is checked
in the browser.

Final commands and counts are recorded in the [implementation plan](plans/2026-10-28-3d-editor-lab/plan.md).

References: [Three.js GLTFLoader](https://threejs.org/docs/pages/GLTFLoader.html)
and [glTF 2.0 specification](https://registry.khronos.org/glTF/specs/2.0/glTF-2.0.html).
Behavior is checked against the locally installed r175 implementation.
