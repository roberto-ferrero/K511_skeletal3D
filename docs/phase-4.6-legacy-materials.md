# Phase 4.6 — legacy specular/glossiness GLB materials

- [x] **4.6.1 Diagnose the supplied butterfly.** Its required
      `KHR_materials_pbrSpecularGlossiness` extension is rejected by preflight and
      absent from the installed Three.js r175 GLTFLoader. The file contains one
      skinned mesh with 157 bones, one clip and four embedded PNG textures.
- [x] **4.6.2 Implement a bounded loader adapter.** Retain the original binary
      and apply the specular/glossiness BRDF inputs, texture color spaces and alpha
      through the existing Three.js material/rendering pipeline. Preserve normals,
      occlusion, vertex colors, skinning, clipping, and per-instance material copies.
      Reject malformed parameters and unsupported mixed material workflows explicitly.
- [x] **4.6.3 Verify compatibility.** Add regressions for factors, textures,
      fallback precedence, cloning and disposal; run the existing importer and skin
      tests. Verify the supplied model with actual image decoding and shader compilation.
- [x] **4.6.4 Record evidence.** Run typecheck/build, lint, formatting and
      whitespace checks; update the supported import profile and main plan.

## UI and contract

The existing Import GLB dialog and Imported model inspector remain the user
workflow. No new UI control or Design System component is needed. Loading,
cancellation, error/retry, publication and undo retain their current contracts.
The source file and its skeleton/animation are not rewritten. This adds material
compatibility, not imported bone or animation-track authoring.

## References

The [Khronos extension specification](https://github.com/KhronosGroup/glTF/blob/main/extensions/2.0/Archived/KHR_materials_pbrSpecularGlossiness/README.md)
defines diffuse energy reduction, RGB specular reflectance, and roughness from
the inverse of glossiness. The extension is archived and superseded by
`KHR_materials_specular`. Implementation uses the installed r175 loader and
shader hooks; no external runtime dependency or older Three.js version is added.

## Implementation and verification

- A registered GLTFLoader plugin and a clone-safe MeshStandardMaterial subclass
  evaluate the legacy workflow using the installed r175 shader pipeline.
  Diffuse/specular texture RGB is decoded from sRGB; glossiness comes from
  linear alpha and is inverted after multiplication by its factor. The diffuse
  contribution is reduced by the largest specular component, as specified by
  Khronos. Normal, occlusion, emissive, alpha and sidedness inputs retain their
  loader behavior.
- The parser normalizes its private material definition before asynchronous
  texture assignments begin, so a metallic/roughness fallback cannot override
  the supported specular/glossiness inputs. Original source bytes remain intact.
- Eight new tests cover factors/defaults, fallback precedence, alpha modes,
  texture channels/transforms, normal/AO settings, cloned materials, texture
  lifetime, invalid inputs and conflicting workflows. The 32-test targeted
  importer/material/skeleton run passes.
- The first test run exposed an incorrect test expectation for normal-map Y.
  The installed GLTFLoader reverses it when tangents are derived. The assertion
  was corrected after checking that loader branch; production normal handling
  was preserved.
- The actual supplied file was uploaded through **Import GLB** in an isolated
  Chromium session. It displays **157 bones**, one **Animation** clip of
  **9.600 seconds**, and its colored wing textures. Play advances the clock and
  Pause stops it. Real browser PNG decoding and WebGL2/SwiftShader rendering
  produced no captured page, console or shader errors.
- Browser automation used the existing installed Chromium executable explicitly.
  No installation, external upload, user-session reset or modification of the
  supplied model was performed.

![Imported butterfly and clip preview](evidence/phase-4.6/butterfly-import.png)

Test asset: _Animated Flying Fluttering Butterfly Loop_ by
[LasquetiSpice](https://sketchfab.com/LasquetiSpice), supplied by the user;
[original model](https://sketchfab.com/3d-models/animated-flying-fluttering-butterfly-loop-80f8d9a6dadc411e89ca366cb0cfb0d9),
[CC BY 4.0](https://creativecommons.org/licenses/by/4.0/) according to its embedded
metadata. The repository includes the verification screenshot, not the GLB.

Source SHA-256:
`435d4e40c72ecb686d2e433e90d55af460a00f6f780ef5b97317db0aa1644254`.

## Limits

The compatibility shader is tied to the installed Three.js r175 chunks and must
be revalidated on renderer upgrades. Combining legacy specular/glossiness with
other material workflows on the same material is rejected, except for emissive
strength. Modern metallic/roughness materials continue through the standard
loader. Decoder-dependent compressed textures/geometry remain outside this fix.

Final checks: **215 tests in 30 files pass**. Core/app TypeScript, production
build, lint, dependency boundaries, formatting and Git whitespace checks pass.
The existing bundle-size warning remains. No shared TMOG or Timeline411 source
was changed. Phase **4.6** is complete.
