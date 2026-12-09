import { describe, expect, it } from "vitest";
import { readdirSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { createLabI18n } from "../packages/editor3d-lab/src/i18n";
import { tutorialTargets } from "../packages/editor3d-lab/src/tutorial/targets";
import { tutorials } from "../packages/editor3d-lab/src/tutorial/tutorials";
import type { TutorialTarget } from "../packages/editor3d-lab/src/tutorial/types";

// Guards the guided tutorials against changes of the app. If one of these
// fails, a marker was renamed or removed, or a text is missing: update the
// component, tutorial/targets.ts or the tutorial so they agree again.
// `npm run check:tutorials` then plays every tutorial in a real browser.

const source = (dir: string): string[] =>
  readdirSync(dir, { withFileTypes: true }).flatMap((entry) =>
    entry.isDirectory()
      ? source(join(dir, entry.name))
      : /\.tsx?$/.test(entry.name)
        ? [readFileSync(join(dir, entry.name), "utf8")]
        : [],
  );
const code = source(join(__dirname, "../packages/editor3d-lab/src")).join("\n");

/** Marker names a component can produce: literal ones and generated ones. */
function markerExists(name: string) {
  if (code.includes(`data-tour="${name}"`)) return true;
  // data-tour={"extract-" + kind}, data-tour={"animation-" + action}…
  const prefix = name.slice(0, name.lastIndexOf("-") + 1);
  if (prefix && code.includes(`data-tour={"${prefix}" +`)) return true;
  // VectorInputs / VectorForm: tour="bone-origin" gives bone-origin-x|y|z|apply.
  const base = name.replace(/-(x|y|z|apply)$/, "");
  return base !== name && code.includes(`tour="${base}"`);
}

const targetsOf = (tutorial: (typeof tutorials)[number]): TutorialTarget[] =>
  [
    ...(tutorial.setup ?? []).map((action) => action.target),
    ...tutorial.steps.flatMap((step) => [
      step.target,
      ...step.actions.map((action) => action.target),
    ]),
  ];

describe("guided tutorials", () => {
  it("point only at markers that exist in the app", () => {
    for (const [id, selector] of Object.entries(tutorialTargets)) {
      for (const [, name] of selector.matchAll(/data-tour="([^"]+)"/g))
        expect(markerExists(name), `${id} → data-tour="${name}"`).toBe(true);
    }
  });

  it("point at Timeline411 classes and labels that exist in its view", () => {
    // Timeline411 is vendored and has no data-tour markers: its class names
    // and the label of a collapsed row's disclosure are checked instead.
    const view = [
      "../vendor/tmog/timeline/view/htmlView.ts",
      "../vendor/tmog/timeline/core/easingVisuals.ts",
    ]
      .map((path) => readFileSync(join(__dirname, path), "utf8"))
      .join(" ");
    for (const [id, selector] of Object.entries(tutorialTargets)) {
      for (const [, name] of selector.matchAll(/\.(k411-[\w-]+)/g))
        expect(view.includes(name), `${id} → .${name}`).toBe(true);
    }
    expect(view).toContain(
      "`${collapsed ? 'Desplegar' : 'Colapsar'} ${rowType} ${label}`",
    );
    expect(view).toContain("row.kind === 'object' ? 'objeto' : 'grupo'");
    // Labels of the controls "Conoce el editor" uses to animate the box.
    for (const label of [
      "`Añadir propiedad a ${this.getRowDisplayLabel(row)}`",
      "`Seleccionar propiedad para ${this.getRowDisplayLabel(row)}`",
      "`Añadir keyframe a ${row.label}`",
      "`Editar valor de ${row.label}`",
      // Keyframes "Pulir la animación" selects to give them a curve.
      "`${this.getRowDisplayLabel(row)}: ${keyframe.position.toFixed(3)}s`",
      "' · Inicial (tiempo fijo)'",
      // Its CUBICSPLINE tangent and timeline events.
      "'Tangente de salida del keyframe seleccionado'",
      "'Añadir familia de eventos'",
      "'Nombre de la nueva familia de eventos'",
      "'Etiqueta del evento seleccionado'",
      "label: 'CUBICSPLINE'",
    ])
      expect(view).toContain(label);
  });

  it("use registered targets and valid chapters", () => {
    for (const tutorial of tutorials) {
      expect(new Set(tutorial.steps.map((s) => s.id)).size).toBe(
        tutorial.steps.length,
      );
      for (const target of targetsOf(tutorial))
        expect(tutorialTargets, `${tutorial.id}: ${target.id}`).toHaveProperty(
          target.id,
        );
      for (const step of tutorial.steps)
        expect(step.chapter).toBeLessThan(tutorial.chapters);
    }
  });

  it.each(["en", "es"] as const)("have every text in %s", (language) => {
    const i18n = createLabI18n(language);
    for (const tutorial of tutorials) {
      const base = `tutorial.tutorials.${tutorial.id}`;
      for (const key of ["title", "description"])
        expect(i18n.exists(`${base}.${key}`), `${base}.${key}`).toBe(true);
      const chapters = i18n.t(`${base}.chapters`, {
        returnObjects: true,
      }) as string[];
      expect(chapters).toHaveLength(tutorial.chapters);
      for (const step of tutorial.steps) {
        const key = `${base}.steps.${step.id}`;
        expect(i18n.exists(key), key).toBe(true);
        // Texts quote live interface labels with $t(…); all must resolve.
        const text = i18n.t(key);
        expect(text, key).not.toMatch(
          /\$t\(|\b(?:tutorial|rig|animation|extract)\.[A-Za-z]/,
        );
      }
    }
  });
});
