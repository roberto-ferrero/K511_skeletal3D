import type { TFunction } from "i18next";
import { tutorialTargets } from "./targets";
import type { TutorialTarget, TutorialText } from "./types";

/** The tutorial was left (Exit, Previous) while it was still working. */
export class TutorialCancelled extends Error {}

/** A target could not be found: the interface changed or did not respond. */
export class TutorialTargetMissing extends Error {
  constructor(
    readonly target: TutorialTarget,
    readonly description: string,
  ) {
    super("Tutorial target not found: " + description);
  }
}

export const text = (value: TutorialText, t: TFunction) =>
  typeof value === "function" ? value(t) : value;

export function describeTarget(target: TutorialTarget, t: TFunction) {
  return target.item
    ? target.id + " › " + text(target.item, t)
    : (target.id as string);
}

function visible(element: Element) {
  return (
    element.getClientRects().length > 0 &&
    getComputedStyle(element).visibility !== "hidden"
  );
}

const accessibleName = (element: Element) =>
  element.getAttribute("aria-label") ?? element.textContent?.trim() ?? "";

/** Finds a target in the page, or null while it is not there (yet). */
export function findTarget(
  target: TutorialTarget,
  t: TFunction,
  root: ParentNode = document,
): HTMLElement | null {
  const containers = [
    ...root.querySelectorAll<HTMLElement>(tutorialTargets[target.id]),
  ].filter(visible);
  if (!target.item) return containers[0] ?? null;
  const wanted = text(target.item, t);
  for (const container of containers) {
    // Rows of trees and lists first, then any labelled element.
    const candidates = [
      ...container.querySelectorAll<HTMLElement>(
        '[role="treeitem"], [role="option"], [aria-label], button',
      ),
    ];
    const match = candidates.find(
      (element) => visible(element) && accessibleName(element) === wanted,
    );
    if (match) return match;
  }
  return null;
}

const usable = (element: HTMLElement) =>
  !element.matches(":disabled") &&
  element.getAttribute("aria-disabled") !== "true";

export function sleep(ms: number, signal: AbortSignal) {
  return new Promise<void>((resolve, reject) => {
    if (signal.aborted) return reject(new TutorialCancelled());
    const timer = window.setTimeout(resolve, ms);
    signal.addEventListener(
      "abort",
      () => {
        window.clearTimeout(timer);
        reject(new TutorialCancelled());
      },
      { once: true },
    );
  });
}

/** Waits until a target is in the page and, when asked, can be used. */
export async function waitForTarget(
  target: TutorialTarget,
  t: TFunction,
  signal: AbortSignal,
  { timeout = 15000, enabled = false } = {},
): Promise<HTMLElement> {
  const end = performance.now() + timeout;
  for (;;) {
    const element = findTarget(target, t);
    if (element && (!enabled || usable(element))) return element;
    if (performance.now() > end)
      throw new TutorialTargetMissing(target, describeTarget(target, t));
    await sleep(60, signal);
  }
}

/** Brings a target into view inside its scrolling panels. */
export function reveal(element: HTMLElement) {
  element.scrollIntoView({ block: "nearest", inline: "nearest" });
}

export function center(element: Element) {
  const rect = element.getBoundingClientRect();
  return { x: rect.left + rect.width / 2, y: rect.top + rect.height / 2 };
}

function mouse(element: HTMLElement, type: string, init: MouseEventInit = {}) {
  const { x, y } = center(element);
  element.dispatchEvent(
    new MouseEvent(type, {
      bubbles: true,
      cancelable: true,
      view: window,
      clientX: x,
      clientY: y,
      button: 0,
      ...init,
    }),
  );
}

/** A real click, as the browser sends it, with optional Ctrl. */
export function click(element: HTMLElement, ctrlKey = false) {
  for (const type of ["pointerdown", "mousedown", "pointerup", "mouseup"])
    mouse(element, type, { ctrlKey });
  if (!ctrlKey && element.matches("input, textarea, button")) element.focus();
  mouse(element, "click", { ctrlKey, detail: 1 });
}

export function doubleClick(element: HTMLElement) {
  click(element);
  mouse(element, "click", { detail: 2 });
  mouse(element, "dblclick", { detail: 2 });
}

/** Sets a field's value the way typing does, so React and others see it. */
export function setFieldValue(field: HTMLInputElement, value: string) {
  const setter = Object.getOwnPropertyDescriptor(
    HTMLInputElement.prototype,
    "value",
  )!.set!;
  setter.call(field, value);
  field.dispatchEvent(new Event("input", { bubbles: true }));
}

/** Commits a typed field: the change event, as leaving the field does. */
export function commitField(field: HTMLInputElement) {
  field.dispatchEvent(new Event("change", { bubbles: true }));
}

/** Hands a file to a file input, as choosing it in the system picker does. */
export function chooseFile(input: HTMLInputElement, file: File) {
  const transfer = new DataTransfer();
  transfer.items.add(file);
  input.files = transfer.files;
  input.dispatchEvent(new Event("input", { bubbles: true }));
  input.dispatchEvent(new Event("change", { bubbles: true }));
}

export interface ObjectLibrary {
  folder: string | null;
  files: string[];
}

export async function objectLibrary(): Promise<ObjectLibrary> {
  try {
    // Relative, so a build served from a subfolder finds its copy.
    const response = await fetch("object-library/index.json");
    if (!response.ok) return { folder: null, files: [] };
    return (await response.json()) as ObjectLibrary;
  } catch {
    return { folder: null, files: [] };
  }
}

export async function objectLibraryFile(name: string): Promise<File> {
  const response = await fetch("object-library/" + encodeURIComponent(name));
  if (!response.ok) throw new Error(name);
  return new File([await response.blob()], name, {
    type: "model/gltf-binary",
  });
}
