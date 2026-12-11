# Guided tutorials

The **Tutorials** button in the header lists the tutorials shipped with the
editor, each with its title, a short description and its size (steps and
chapters). Titles are numbered by their place in the menu (“2 · Rig rígido: un flexo”), here and in the playing banner. Choosing one asks for confirmation (it starts from an empty project)
and enters **Playing tutorial** mode:

- A transparent shield covers the editor: mouse and keyboard do nothing except
  **Exit tutorial** (also Escape).
- A simulated cursor moves over the interface and performs each click, double
  click, Ctrl + click and typing on the real controls.
- Every step stops with a bubble next to the control it explains, with
  **Previous step**, **Next step** and **Exit tutorial**. Previous rebuilds the
  earlier steps from an empty project, so the scene always matches the step.
- **Autorun** (a checkbox in the bubble and in the start dialog, remembered
  between sessions) presses Next by itself after a short reading time: 1.5 s
  plus 45 ms per character of the step's text, between 2.5 and 8 s. A bar in
  the bubble fills while it waits; unticking it stops at the current step.
- Choosing a file shows a simulated system picker; the file comes from the
  Object library folder (below).

## 1 · “The interface and asset types” / «La interfaz y los tipos de asset»

20 bubbles in 5 chapters with `lamp.glb` and `fish.glb`: the header (Save and
Open project, Undo); the library (a box primitive and both imports) and the
three asset types: **MeshObject** (one mesh), **Assembly3D** (pieces, like the
lamp) and **RiggedAssembly** (with a skeleton, rigid or skinning, like the
fish); the instances list, the inspector (the lamp and the box are moved apart
on X), the viewport (Frame all) and its tools; then it opens the fish to show
its type, its animations and the timeline (plays Nadar), and goes back to the
scene timeline.

## 2 · “Rigid rig: a desk lamp” / «Rig rígido: un flexo»

26 bubbles in 4 chapters with `lamp.glb`, a desk lamp made of four separate
pieces (base, lower_arm, upper_arm, head), the ideal case for a rigid rig:
each piece follows one bone without deforming. It extracts the three moving
pieces into a new asset, renames it (Flexo / Desk lamp), builds a four-bone
chain (`base` → `lower_arm` → `upper_arm` → `head`, origins local to the
parent, bones along +Y), binds with **Bind pieces**, tries poses (lower_arm
25°, upper_arm −30°) and resets them, then records a nod of the head (X 0°,
40°, 0° at 0, 0.5 and 1 s) with Auto-key, saves the animation, plays it and
saves the asset.

## 3 · “Skinning rig: the fish” / «Rig con skinning: el pez»

19 bubbles in 4 chapters with `fish-mesh.glb` (the fish with no skeleton):
extract its single mesh element `Fish_1`, rename the asset (Pez / Fish), build
a four-bone spine (`head` → `body` → `tail` → `fin`; the root turns −90° on X
so the chain runs along the fish), select the mesh and press **Bind as skin**
(automatic weights). It looks from above (Y of the orientation gizmo), bends
tail and fin on Z to show the smooth curve, resets the pose and saves.

## 4 · “The fish swims and jumps” / «El pez nada y salta»

25 bubbles in 4 chapters. Its `setup` replays tutorial 3 without bubbles
(`pielResult`). It records two clips in the fish asset: **Nadar / Swim**
(tail and fin Z ±20°/±25°) and **Saltar / Jump** (body and tail bend on X),
saves the asset, goes back to the scene, deletes the imported model and places
the Pez asset (Place selected, then the instance dialog's button). In the
scene timeline: duration 4 s, Add selection to timeline, the `animation` and
`position` properties, and keys: swim from z −2, jump at 1.5 s up to y 1.2 at
2 s, back in the water swimming at 2.5 s, z 3 at 4 s. The view is set from the
side (X) and zoomed out with the `wheel` action, and the scene plays.

The `animation` channel's select lists the asset's clips by name; the `select`
action takes a translated text and matches an option's value or its label.
Timeline411's row labels are Spanish in every language (“Desplegar objeto
tail”, “Añadir propiedad a Pez”…). Choosing another bone is allowed while the
open animation has unsaved keys (`selectionLocked` in RigInspector).

## 5 · “The fox chases the butterfly” / «El zorro persigue a la mariposa»

31 bubbles in 5 chapters with the two Sketchfab models
`low_poly_fox_running_animation.glb` and
`animated_flying_fluttering_butterfly_loop.glb`. Both are imported and renamed
(Zorro/Fox, Mariposa/Butterfly). The fox gets a looping **Saltar / Jump** clip
(1 s) keyed with Auto-key on six bones (Z rotations: Body_01, Tail1_03, both
front and hind legs) and on the root's height (`_rootJoint` Position Y):
crouch at 0 s, take-off at 0.25 s, top at 0.5 s, landing at 0.75 s and the
crouch again at 1 s. A closed path, Recorrido/Route, gets four points
(6,0,0 · 0,0,−4 · −6,0,0 · 0,0,4) and Smooth curve. In the scene the fox is
scaled 0.05 and the butterfly 5 (its GLB is scaled 0.01 inside). The scene
timeline lasts 10 s: the fox follows the route (forward −X, progress 0 → 0.94)
running Take 001 and switching to Jump at 3 s and 6.5 s for one second; the
butterfly follows it 0.06 ahead (forward +Z) with a position offset of 0.9 to
1.5 m. The last step points at Save project. The same scene, built by hand,
is in `Proyectos/zorro-mariposa.k511.json` next to the Object library.

Pose values in the fox's Jump are absolute angles chosen to differ from the
current value, because Apply is disabled while a field is unchanged.
`npm run check:tutorials` checks every tutorial; `K511_TUTORIALS=zorro`
limits it to some.

## Object library (sample files outside git)

GLB files are not in the repository. The dev server serves them at
`/object-library/` from the first folder found:

1. `K511_OBJECT_LIBRARY` (environment variable with the folder path),
2. `Object library` two levels above the repository (next to `_Repos`),
3. `packages/editor3d-lab/public/samples`.

```powershell
$env:K511_OBJECT_LIBRARY = "C:\ruta\a\Object library"; npm run dev
```

`fish.glb` is generated by a script, so it can be rebuilt at any time: a fish
made of one mesh on a spine of six bones with smooth weights, so the body
bends when the bones turn (skinning), with three clips: Nadar, Nadar rápido
and Girar. Without an argument it writes into the Object library folder.

```powershell
node scripts/generate-fish.mjs
```

The same script also writes `fish-mesh.glb` (the fish with no skeleton, to rig from scratch). `tree.glb` comes from `node scripts/generate-tree.mjs`: one mesh whose trunk and top are a single tube, with two branches and three tufts of leaves. `lamp.glb` comes from `node scripts/generate-lamp.mjs`: a desk lamp in four mesh nodes (base, lower_arm, upper_arm, head), each with its origin at its pivot, for the rigid rig tutorial. The tutorials need `lamp.glb`, `fish.glb`, `fish-mesh.glb` and the two Sketchfab models above in the Object library.

## Keeping tutorials up to date

Tutorials never find controls by label or position. Each step names a target
of `packages/editor3d-lab/src/tutorial/targets.ts`, and most targets are
`data-tour="…"` markers placed in the components. When the interface changes:

1. Keep or move the `data-tour` marker with the control it belongs to.
2. If a flow changes, edit the steps in `tutorial/tutorials/<name>.ts` and the
   texts in `tutorial/tutorialMessages.ts` (both languages). Texts quote live
   labels with `$t(key)`, so renamed buttons update by themselves.
3. Run the checks:
   - `npm test` includes `tests/tutorials.test.ts`: every marker used exists in
     the code, every step has its texts in English and Spanish.
   - `npm run check:tutorials` plays every tutorial in Edge (or
     `K511_BROWSER=chrome`) in both languages and reports the first step that
     fails. It uses the running dev server or starts one.

A step that cannot find its control stops the tutorial with a message naming
the missing target, instead of clicking somewhere else.

## Adding a tutorial

Create `tutorial/tutorials/<name>.ts` (steps: `chapter`, `target`, `actions`),
add it to `tutorial/tutorials/index.ts`, add its texts under
`tutorial.tutorials.<id>` and list the files it needs in `files`. A tutorial
that continues another one lists that one's actions in `setup`.
