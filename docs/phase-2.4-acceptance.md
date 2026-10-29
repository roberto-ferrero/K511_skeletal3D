# Phase 2.4: scene editor and session library acceptance

Phase 2 is complete. This step adds acceptance coverage and evidence for the
behavior implemented in 2.1–2.3. No correction to the core or renderer was
needed. The lab's EN/ES phase indicator now identifies phase 2.4.

## 2.4.1 Two copies of one imported GLB

The browser scenario uses the repository's original
[textured-parts.glb](../tests/fixtures/textured-parts.glb), containing two quads
under an offset parent and an embedded four-color PNG.

1. Start the lab and import that GLB. Rename its first instance **Original**
   and set local Position X to `-3`.
2. Choose **Place**, name the second instance **Tinted copy**, and set its
   local Position X to `3`.
3. Set **Instance color** to `#80aaff`, leave the color field and choose
   **Apply color**. Choose **Frame all**. Both instances retain two textured
   parts; only the second instance has the blue tint.
4. Remove **Tinted copy**. Select **Original**, set Position Y to `1`, and
   choose **Frame selection**. Both original parts still render with their
   imported colors and textures. Click empty space and then either visible
   part: the original instance is selected again in the hierarchy/inspector.
5. Undo the move, then undo the removal. The second named instance returns
   with its color override. Redo can remove it again without harming the first.

Browser evidence: [two copies](evidence/phase-2.4/two-glb-instances.png) and
[the survivor after editing](evidence/phase-2.4/surviving-instance.png).
The console recorded no warnings or errors during these checks.

The automated integration scenario uses the non-textured variant of the same
fixture geometry with the real GLTFLoader. It connects `AssetImport`,
`DocumentStore`, `MemoryResourceRepository`, `ResourceModels` and `SceneGraph`.
It verifies shared geometry/private materials, removal/undo/redo, survivor
object identity, ray picking, transform history and retained source bytes.
Actual embedded-texture rendering is verified by the browser scenario above;
the exact shared-texture disposal tests remain in the phase 2.3 suite.

## 2.4.2 Failed and cancelled work preserves the current project

Each failure/cancellation test starts with an imported asset, two linked
instances, a local color override and a pending redo operation. It compares
the entire document, resource records and original bytes, then executes redo
and undo to prove the existing history remains usable.

| Scenario                                       | Expected and verified result                                                |
| ---------------------------------------------- | --------------------------------------------------------------------------- |
| File read failure or malformed GLB             | Error state; no publication or resource change.                             |
| Texture decode failure                         | Error state; existing assets and overrides remain intact.                   |
| Repository write fails after staging bytes     | New bytes are rolled back; existing bytes and redo survive.                 |
| Resource ID collision                          | Existing resource is neither overwritten nor removed.                       |
| Cancel while reading                           | Late bytes never enter decode/publication.                                  |
| Cancel while decoding                          | Late decoded model is disposed once and never published.                    |
| Cancel while persisting                        | Staged new bytes are removed before completion.                             |
| Older read fails after a newer import succeeds | The newer success state/document remain; one undo removes only that import. |

Async boundaries use explicit gates instead of timing-dependent sleeps.
Texture and persistence failures are deliberately injected through the
existing adapter/repository ports; malformed GLB validation uses real decode.
These scenarios run in automated integration tests, not by claiming reliable
manual cancellation of a tiny local file in the browser.

## 2.4.2 Transforms after parent changes

The scene contract stores local transforms. A host command that changes only
`parentId` preserves those local values and therefore changes world placement
according to the new parent. It does not promise world-preserving reparenting.

The acceptance test moves a GLB instance and its scene descendant between two
parents with known translations, quarter-turn rotations and uniform scales,
then back to the scene root. It checks independently calculated world positions
for the placement, an internal GLB mesh and the descendant. It also verifies
stable render identity, local transform preservation, undo/redo, and atomic
rejection of a cycle. Under non-uniform ancestry, numeric local editing remains
valid and gizmos are disabled until the uniform parent state is restored.

A separate viewport test exercises real Three.js TransformControls after the
selected object changes parent. A local X drag under a parent rotated 90°
around Z with scale 2 changes world Y by twice the local delta. Parent pose and
other local channels stay unchanged; one undo restores the drag and another
undo restores the parent change. Redo restores both operations.

These are host/document integration checks. Visual reparenting, creating
assemblies from selections and editing assembly children subsequently shipped in
**3.1**; see the [assembly guide](phase-3.1-assemblies.md).

## Verification

- `pnpm run test`: 114 tests across 13 files, including 12 new acceptance tests.
- `pnpm run typecheck`: workspace and core without DOM/Node globals pass.
- `pnpm run lint`: ESLint and domain import-boundary checks pass.
- `pnpm run build`: production bundle succeeds; the existing chunk-size warning remains.
- `pnpm run format:check` and Git whitespace checks pass.

The current release still keeps data in session memory. Asset drafts and
propagation, rigid rigging with IK, clip authoring and events remain in phases
3–6. Independent Timeline411 calibration players do not animate scene objects.
See the [updated implementation plan](plans/2026-10-28-3d-editor-lab/plan.md).
