# Guided tutorials

The **Tutorials** button in the header lists the tutorials shipped with the
editor, each with its title, a short description and its size (steps and
chapters). Titles are numbered by their place in the menu (“2 · De piezas a
personaje animado”), here and in the playing banner. Choosing one asks for confirmation (it starts from an empty project)
and enters **Playing tutorial** mode:

- A transparent shield covers the editor: mouse and keyboard do nothing except
  **Exit tutorial** (also Escape).
- A simulated cursor moves over the interface and performs each click, double
  click, Ctrl + click and typing on the real controls.
- Every step stops with a bubble next to the control it explains, with
  **Previous step**, **Next step** and **Exit tutorial**. Previous rebuilds the
  earlier steps from an empty project, so the scene always matches the step.
- Choosing a file shows a simulated system picker; the file comes from the
  Object library folder (below).

## 1 · “Get to know the editor” / «Conoce el editor»

20 bubbles in 5 chapters, no files needed: the header (Tutorials, Save and
Open project, Undo), the library and instances (it adds a box primitive so
there is something to show), the viewport and its gizmo tools (Rotate, Move,
Frame selection), the inspector (it scales the box to 0.5 so it stays in view
while animated) and the Animations panel, and the timeline: Add selection to
timeline, add the position and rotation properties with the row's +, expand
the tracks, add keyframes at 1 s (x = 1, rotation 90° around Y) and play the
animation from 0 s.

The timeline controls are found by Timeline411's own labels (“Añadir
propiedad a Caja”, “Añadir keyframe a x”, “Editar valor de x”…), Spanish in
every language; the box's name follows the language (`shapes.box`). The
`select` action chooses an option of a select (the property picker).

## 2 · “From pieces to animated character” / «De piezas a personaje animado»

28 bubbles in 5 chapters: import `character-piezas.glb`, select its 11 pieces,
create an Assembly3D from them, build an 11-bone rig (with Mirror) and bind the
pieces, then record a three-keyframe arm wave in Pose with Auto-key, play it and
save the asset. After the first keyframe the tutorial expands the arm's track
in the timeline, so the next keyframes can be seen as they are recorded.

Timeline411 is vendored and has no `data-tour` markers: its targets use its
class names, and the arm's track is found by the label Timeline411 gives the
row's disclosure button (“Desplegar objeto upper_arm.L”, Spanish in every
language). `tests/tutorials.test.ts` checks that both still exist in
`vendor/tmog/timeline/view/htmlView.ts`.

## 3 · “Polish the animation” / «Pulir la animación»

Continues the previous one: its `setup` replays every action of «De piezas a
personaje animado» at once, without bubbles (`piezasResult`), and pauses the
wave, so it starts from the rigged character with the Saludo animation open.
Then 20 bubbles in 4 chapters: turn Auto-key off, tilt the head at 0.5 s and
record all bones with **Insert pose** (head's track expanded to show the new
keyframe); expand the arm's track and give both of its segments the
**CUBICSPLINE** curve, setting the first key's outgoing tangent to 0 so the arm
starts from rest, then save and play; finally create the event family Gestos in
the timeline, add the cue «pico» at 0.5 s, save, add an event rule (click → play
Saludo), show that the rule's event list now includes «"Saludo" pasa por
«pico»», and save the asset. See [CUBICSPLINE curves and timeline
events](phase-5.2.3-cubicspline-and-timeline-events.md).

Keyframes are found by Timeline411's labels (“rotation: 0.500s”, the first one
ends in “· Inicial (tiempo fijo)”), the curve by its preset menu
(`k411-timeline-preset`, `k411-timeline-preset-menu`) and the tangent, event
family and cue fields by their labels. The timeline tree only renders the rows
in view, so the `scrollTo` action scrolls it from the top until a row or key is
there; `type` with `submit` presses Enter for fields that only commit on it
(the family name). The tutorial's own simulated keys go through the keyboard
shield; the person's keys stay blocked.

## 4 · “A tree that sways (skinning)” / «Un árbol que se mece (skinning)»

22 bubbles in 5 chapters: import `tree.glb` (one continuous mesh, no
skeleton), create an Assembly3D from its single mesh element (the importer
names it `Tree_1`, and so is the new asset), build a three-bone trunk
(`trunk` → `middle` → `top`), select the mesh and press **Bind as skin**
(automatic weights), then record a three-keyframe sway of `middle` (Z 20°,
−20°, 20°) in Pose with Auto-key, play it and save the asset. The viewport
is framed after opening the asset and after binding so the bend is visible.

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

The same script also writes `fish-mesh.glb` (the fish with no skeleton, to rig from scratch). `tree.glb` comes from `node scripts/generate-tree.mjs`: one mesh whose trunk and top are a single tube, with two branches and three tufts of leaves.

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
