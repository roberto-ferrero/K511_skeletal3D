# Phase 2.3: named instances and resource lifetime

## Workflow

Select a library asset and choose **Place selected**, or drag its row into the
viewport to place it on the editing plane. With **Place selected**, accept its suggested unique name or
enter another sibling-unique name (1–160 characters). The new instance starts
at the scene origin with identity scale/rotation and is selected immediately.
Primitives, imported GLBs and existing assemblies use the same placement
command. The library definition is reused; it is not duplicated. Library rows preview the definition independently; the hierarchy and viewport
select each copy. The [GUI refinement](gui-refinement.md) adds folders and drag placement.

Use the transform inspector or gizmo to move a copy. **Instance properties**
provides rename, local color and removal. Removing a scene parent also removes
its scene descendants. One undo restores the whole subtree, IDs and overrides.
Assets and original resource bytes remain in the library for later placement.
Placement, rename, color, removal and transforms all use document history.
The desktop inspector scrolls independently, keeping the viewport usable while
editing the additional fields. EN/ES labels use the shared Design System.

For mesh instances, **Apply color** writes an explicit root override at
`material.color`; **Reset color** removes that override. A primitive inherits
its definition color. A GLB initially retains all imported material colors;
its input defaults to white until a uniform override is applied. Applying a
color changes every imported part's base color while retaining its textures
and other material properties. Reset restores each material's original color.
This is a narrow override contract, not the full nested reconciliation system.

## Ownership and disposal

| Resource                  | Owner and sharing                                                                                        | Release point                                                                                             |
| ------------------------- | -------------------------------------------------------------------------------------------------------- | --------------------------------------------------------------------------------------------------------- |
| Original GLB bytes        | Session `ResourceRepository`; copied bytes keyed by stable resource ID.                                  | Session disposal, or explicit import rollback before publication. Instance removal does not delete bytes. |
| Decoded GLB source        | `ResourceModels`; borrowed by scene graphs through resource leases.                                      | Final graph lease release or final owner teardown after graphs stop.                                      |
| GLB geometry and textures | Source-owned; shared unchanged by all occurrences of that resource. Image pixels belong to the source.   | Source disposal, including closing owned image bitmaps.                                                   |
| Primitive geometry        | One immutable geometry per shape in each `SceneGraph` pool.                                              | Reconciliation sweep when no mesh uses that shape, or graph teardown.                                     |
| Pose nodes and materials  | Private per occurrence; materials shared inside a source occurrence are cloned once for that occurrence. | Occurrence removal/replacement or graph teardown.                                                         |

Each scene graph acquires one lease per referenced GLB resource, including
resources reached through nested assembly definitions. Multiple occurrences
within that graph share the lease. Two graphs sharing a `ResourceModels`
owner hold independent leases, so closing a preview cannot release the main
scene's resources. `get()` returns a borrowed source; callers retaining it
must acquire a lease. The viewport disposes its graph before its model owner.

Reconciliation rebuilds only occurrences whose reachable definitions or
resource revision changed. Transform, name and color changes update existing
objects. Removing another instance keeps the survivor's object and material
identity. Scene child placements are detached before a parent's old content
is disposed, so updating that parent cannot dispose its child instances.

`disposeInstanceModel()` releases private materials only. It must never release
shared geometry, textures or images. Shared resources are immutable: future
geometry or texture editing must introduce a separate owned copy or resource
ID. Updating a texture's offset, repeat or pixels in place would affect all
copies and is outside this contract.

Removing the final occurrence releases its decoded source immediately after
private render content is removed. If a decode is still running, its result
is disposed when it arrives. Placing that resource again starts a new entry;
the stale request cannot replace the new model. Undo may show a loading
placeholder while retained bytes are decoded again. Unreferenced original
bytes remain session-owned, including when the redo branch is later pruned.

## Camera and model space

**Frame selection** and **Frame all** move the editor camera and orbit target
using world-space bounds. They never normalize geometry, recenter imported
offsets, alter authored scale, change pivots or add history entries. The same
resource can therefore be placed with different transforms without changing
its shared source. Existing restrictions on gizmos beneath non-uniform or
reflected parent scale remain; numeric local transform editing is available.

## Verification and scope

Fourteen new tests cover placement/name validation, subtree undo, serializable
colors, component workflows, primitive sharing, GLTFLoader-backed copies,
private material/pose state, survivor picking, last-owner disposal, two-graph
leases, reload from source bytes, stale asynchronous results, and camera
framing at two aspect ratios. The texture-lifetime test attaches a controlled
texture and image-close spy to a real decoded GLB; embedded-texture browser
rendering is recorded in the earlier phase 2.2 evidence.

The browser scenario creates two copies of one primitive, changes only one
copy's color and scale, selects through tree and viewport, removes the other,
undoes removal, renames and frames the copies. Its console reports no warnings
or errors. See [the screenshot](evidence/phase-2.3/instances.png) and
[the plan's verification record](plans/2026-10-28-3d-editor-lab/plan.md).

The full textured-GLB acceptance and phase closure are now verified in
[phase 2.4](phase-2.4-acceptance.md).
Assembly composition, asset drafts, property-level conflict handling and
override-preserving publication remain in phase 3. This phase adds no rigging,
clip authoring, database, persistence or TMOG service dependency.
