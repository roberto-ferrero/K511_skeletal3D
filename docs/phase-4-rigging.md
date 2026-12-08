# Phase 4 — rigid rig authoring

## Implementation sequence

- [x] 1. Validate skeleton and constraint contracts; implement reversible rest edits, structural reference guards and world-preserving bone reparenting.
- [x] 2. Evaluate rest/FK poses and rigid bindings, preserving offsets and applying nested placement exactly once.
- [x] 3. Add deterministic analytic two-bone IK, target/pole controls, reach feedback and independent transient poses.
- [x] 4. Expose the workflow in the existing inspector and viewport using selectable skeleton helpers, numeric forms and pose gizmos.
- [x] 5. Verify domain, solver, rendering and editing behavior; run the arm acceptance flow and record phase evidence.

## Authoring workflow

1. Create or open an Assembly3D. Double-click its library entry for isolated editing, or its scene instance for contextual editing.
2. In **Inspector → Rig**, choose **Create rig**. The asset type becomes **RiggedAssembly3D**.
3. In **Structure**, add a root bone and child bones. Select a bone to edit its name, parent, local rest origin, rotation in degrees and length. **Apply rest edit** commits one draft operation; **Cancel rest edit** restores the field values. Changing the parent preserves the bone's world rest transform.
4. Select a piece in **Instances**, choose **Binding bone**, then **Bind / rebind**. Several pieces may share one bone. **Unbind** keeps the piece at its rest placement.
5. Choose a root and its connected middle bone, then **Create IK chain**. This creates an end target and a pole. Target and pole positions can be authored numerically in Structure.
6. Enter **Pose**. Select a target/pole in **IK control** or the viewport and translate its gizmo or edit its numeric position. Reach feedback reports clamping without stretching. Switch the chain to **FK**, select a bone and rotate its gizmo or enter a rotation in degrees.
7. **Save Asset** publishes the skeleton, bindings and chain configuration to linked instances. Pose overrides are never published. **Structure** returns to rest; **Reset pose** clears preview overrides and reevaluates the authored controls, which can differ from rest. Leaving the asset clears the preview.

FK/IK is an authored chain configuration and therefore changes the draft. Numeric pose values and pose gizmos are transient and create no authored history entries. Undo/Redo of structural changes returns to Structure. Escape, loss of focus or context loss cancels an active pose gizmo and restores its baseline; a late pointer-up cannot recommit it.

The existing library, Instances panel, viewport and inspector remain in place:

```text
[Inspector]
[publication actions / asset definition]
[Rig] [Structure] [Pose] [Reset pose]
  bone hierarchy / Add root or child / Remove
  bone: name, parent, origin, rotation degrees, length
  piece: binding / unbind
  chain: root, middle, target and pole / IK or FK
  pose: bone rotation or target/pole position / reach status
```

Design System: Button, Input, NumberInput and Select from @tmog/react; HierarchyTree and PanelHeader from @k511/ds; @tmog/icons. The header follows the existing blue panel style. Numeric authoring remains usable without WebGL. No shared TMOG sources were modified.

## Contracts and limits

- The domain stays JSON serializable and Three.js-free. Skeleton and reference validation live in the core; matrix evaluation and viewport helpers live in the Three.js adapter.
- Bones point along local +Y, have length at least 0.000001 units and local rest scale one. The containing assembly and semantic ancestors of a bound piece require positive uniform scale. Unsupported shear is rejected instead of approximated.
- A chain consists of two directly connected bones; the middle origin must be at the root endpoint. Length edits move children previously connected to that endpoint. Disconnected chains, missing references, parent cycles and competing IK writers reject the entire operation.
- Controls are independent rig-local positions, not bone descendants. Chains evaluate in ancestor order with stable IDs as a tie-breaker. This topology prevents target/parent feedback cycles.
- Each piece binds to one bone using `inverse(boneRest) * pieceRest`. Binding addresses a node in the owning definition, including an entire nested assembly. References into another asset's internal definition are rejected; open that asset to rig its pieces. Semantic parenting stays unchanged.
- Rest edits rebase offsets to preserve authored piece placement. Binding, rebinding and unbinding are Structure operations. Piece/ancestor transform editing is disabled while it is driven by the rig; unbind before changing placement.
- IK owns its two bone rotations. FK input for those bones is ignored and animation bindings to them are rejected; future clips should animate controls. Chains in FK mode accept bone rotations. Seamless IK/FK matching, blending, arbitrary-length IK and skin deformation are outside this phase.
- Preview starts from rest on every evaluation. Reach is clamped to the difference/sum of segment lengths. Fully folded, straight and collinear cases use a rest-derived fallback, without frame history.
- SceneGraph exposes occurrence-scoped `setRigPose(instanceId, occurrenceIds, pose)`; each occurrence has its own evaluated objects. `null` restores rest. The workspace previews only the currently edited rig. Clip playback remains phase 5.

## Verification — 2026-10-29

- Full local suite: **199 tests pass in 27 files**. This includes phase 3 propagation, contextual editing, imports, resource lifetime, undo/redo and existing viewport behavior.
- Core and application TypeScript checks pass; ESLint and module-boundary checks pass; production Vite build passes. The existing large-bundle warning remains.
- `tests/rigging.test.ts`: 14 tests cover atomic rejection, rest reparenting, binding/rebinding/unbinding, rest edits and undo/redo, FK/IK ownership, scale override guards, reach and singularity cases, pole direction, nested translated/rotated/scaled placement and occurrence isolation. Vector tolerances are below 0.0000001 units; segment lengths are checked to eight decimal places.
- `tests/rigFixture.ts` supplies an articulated arm with two rectangular pieces and segment lengths 2 and 1.5. Tests evaluate reachable/unreachable goals and compare the unchanged authored document.
- `tests/rig-inspector.test.tsx`: four tests cover creation and publication, names/lengths/degrees, binding undo, unreachable transient poses and protected structural references. Numeric authoring is exercised without WebGL.
- `tests/viewport-runtime.test.ts`: the rig regression drives actual Three.js TransformControls pointer methods. Cancel restores the transient target, prevents late commit and leaves rest data and DocumentStore history unchanged.
- Browser acceptance used normal controls on localhost: created a two-bone skeleton in Sample tower, bound its body and cap, created a target/pole chain, posed IK at [1.2, 1, 0] and published revision 2. Entered Tower A in context, switched to FK, rotated Bone 2 by 65 degrees and verified Tower B remained veiled and at rest. Undid chain mode, binding removal and a length change from 1 to 1.5; the saved length returned to 1 and the draft became clean. Returning to Scene restored both instances to rest. No browser warning/error logs were recorded.

Browser evidence:

- [Isolated IK pose](evidence/phase-4/ik-pose.png)
- [FK pose in context](evidence/phase-4/context-fk.png)
- [Scene restored to rest](evidence/phase-4/scene-rest.png)

The screenshots were captured during the live editing session; the final help text clarifies the difference between Reset pose and Structure.

Phase 4 is complete. The next phase connects multiple asset-local animation clips to Timeline411; the current calibration players still do not animate the authored scene.
