# Phase 3.1: assembly composition

Phase 3.1 creates reusable Assembly3D definitions from scene selections, blank
compositions, copies of existing definitions, or the existing mesh parts of a
static GLB. The composer uses an isolated document and its own Three.js viewport.
Only **Create assembly asset** changes the live project.

## Authoring workflow

1. Ctrl/Cmd-click scene rows, or use Ctrl/Cmd-Space on a focused row, to select
   several objects. The last selected object remains the active inspector and
   viewport selection. Ordinary clicks replace the selection.
2. Choose **Group selection**. The composer includes selected instances and their
   scene descendants exactly once, retaining their references to library assets.
3. Give the assembly a name. Choose a **Child asset** and **Add child** to include
   a mesh or another assembly reference. Use the child tree to select an occurrence.
4. Edit its local transform, visibility, name or mesh-root color. Choose a
   **Child parent** to nest it, or use **Move child up/down** to reorder siblings.
   Removal includes scene descendants. Child undo/redo stays within the composer.
5. Choose **Create assembly asset** to add a new definition and replace the original
   selection with one instance. This is one live-project history entry. Undo
   restores the original instances and removes the newly created definition;
   redo restores the composition. **Cancel** discards the composition.

**New assembly** starts empty. **Compose a copy** starts from the selected
assembly definition and creates a separate library asset; the original definition
and its existing instances remain unchanged. These two actions place the newly
created instance at the scene origin. Copying a definition does not copy the
selected instance's placement or local overrides.

The full-screen composer uses the shared Design System Modal, Input, Select and
Button controls, the generic HierarchyTree, and the existing transform/instance
inspectors. The body scrolls independently from its action footer. English and
Spanish labels are available. The preview remains numerically editable without
WebGL, with the existing explicit viewport fallback.

## Placement, identity and validation

The grouping anchor is the scene origin with identity transform. A selected
subtree root receives its previous world transform as its assembly-local
transform; descendants keep their local parent relationships. External ancestor
visibility is captured on the new root, and root-name collisions receive a
numeric suffix. Existing local color overrides are carried into the definition.

Reparenting computes inverse(new parent world) × old child world. It preserves
world pose when the result can be represented by the domain's position,
normalized quaternion and scale. Singular or sheared results are rejected without
changing the document. Parenting to self or a descendant is also rejected.
Reparenting otherwise follows normal inherited visibility; moving a visible child
under a hidden parent hides it.

Each authored child has its own stable ID. Rename, sibling reorder and reparent
do not replace that ID. Repeated references to the same asset are distinct
occurrences. Render target addresses continue to use instance ID and occurrence
IDs, rather than labels or array order. Grouping changes the containing instance
context, while retaining the selected objects' IDs as definition child IDs.

The core validates the whole candidate project before publication: missing
references, duplicate IDs/names, invalid overrides and direct/indirect asset
dependency cycles reject the operation atomically. The new-asset composer cannot
reference its own unpublished asset. The reusable definition validator also
checks replacement candidates against the complete dependency graph.

The composer records the committed host document at opening. If the host changes
it before Create, publication fails with an explicit reopen message; it never
overwrites those host edits. Command inputs are copied when constructing the
command. Preview gestures cannot publish until they finish.

## Explicit GLB part conversion

Select a whole imported GLB instance and choose **Convert GLB parts**. Conversion
reads the retained resource bytes, decodes the original default scene and creates
a child for each existing Mesh. It does not segment a fused mesh.

Each part receives a new mesh asset ID and a new authored child ID. A mesh resource
source can now contain an optional `part: number[]`: a child-index path through
the immutable decoded GLB hierarchy. This path selects source geometry only.
Authored identity and animation target addressing remain ID-based, independent
of names and editable child order.

Conversion flattens the source mesh hierarchy into assembly roots, baking each
mesh's source world transform into its authored local TRS and preserving effective
visibility. A part clone excludes source descendants and resets the selected
mesh's source transform, preventing duplicated children or double transforms.
Unsupported shear is rejected rather than approximated. Missing/invalid part
paths produce an explicit viewport diagnostic and placeholder.

Each part retains the source geometry, material and texture mappings. The existing
resource pool shares immutable geometry/textures within a viewport, while each
occurrence owns mutable materials and pose. The isolated preview has its own
decoded-resource owner; closing it cannot dispose the live viewport's resources.
The temporary conversion decode is always disposed. Original GLB bytes remain in
the session resource repository and no temporary URL enters the document.

Create adds the assembly and its part assets atomically, and replaces the selected
instance's asset reference while keeping its ID, name, parent, placement and
visibility. Its scene descendants remain attached to that same instance ID.
Other instances of the source asset are unchanged. An existing mesh-root color
override is distributed to the converted children. Unsupported instance overrides
reject conversion explicitly.

Cancel during asynchronous conversion ignores any late result. Closing an open
composition publishes neither part assets nor a new assembly. The original
whole-model asset remains in the library after successful conversion.

## Serializable contract additions

- Assembly nodes accept optional `overrides`, using the existing validated
  target/property/value contract. Older definitions without this field still
  parse. The adapter currently applies mesh-root color overrides; other override
  records remain unsupported and are reported by the lab.
- Resource mesh sources accept optional `part` paths. Whole-resource sources
  retain their previous behavior. Part selectors are validated nonnegative integer
  paths, bounded to 64 levels, referring to retained source topology.
- Core assembly commands contain no React, DOM or Three.js dependency. World
  matrix calculations and GLB topology selection live in `@k511/three`.

## Verification — 2026-10-29

The local suite passes **130 tests across 15 files**. The 16 added tests cover
atomic grouping and undo/redo, appearance and color preservation, descendants,
invisible external parents, stable repeated references, cycles, stale composition
rejection, reparenting, singular/sheared matrices, and malformed part paths.

The GLB tests use the actual loader and compare original/converted geometry,
world matrices, colors, texture references, independent materials, retained
resources and undo. Component tests exercise real GLB conversion into editable
children, cancellation of a pending load, multi-selection, add/remove/reorder,
copying a nested definition, isolated edits and host-change protection.

Browser verification at localhost:5110 covers grouping two sample towers,
reparenting Tower B under Tower A (local X changes from 1.6 to 3.2 without a
visual jump), adding/reordering an orange sphere at Y=3, child removal/undo,
creation, atomic undo/redo, copy cancellation, and Spanish labels. The console
has no warnings or errors. See [the composer](evidence/phase-3.1/composer.png) and
[the published scene](evidence/phase-3.1/scene.png).

GLB conversion itself is verified by automated loader/adapter and component
tests; this subphase does not claim a new browser GLB-upload run. The earlier
[textured GLB browser evidence](phase-2.4-acceptance.md) remains applicable.

TypeScript checks (including the core without DOM/Node), ESLint, domain-boundary
checks, production build, formatting and Git whitespace checks pass. The existing
production chunk-size warning remains. No shared TMOG or Timeline411 source changed.

## Remaining scope

This checkpoint covers initial asset creation and composition. Saving revisions,
dirty navigation protection and Save/Discard/Cancel subsequently shipped in
**3.2**; see the [asset-draft guide](phase-3.2-asset-drafts.md).
Linked-instance override reconciliation and conflict handling belong to **3.3**.
Selection has no drag/drop or Shift-range behavior. The scene inspector does not
yet edit nested asset occurrences in place. Rigging, IK and scene animation are
unchanged and remain in their planned phases. Everything is session-only.
