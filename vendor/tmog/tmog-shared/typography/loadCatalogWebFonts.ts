import { catalogGoogleCssHrefs } from "./fontCatalog";
import { parseGoogleFontFaceCss } from "./parseGoogleFontFaceCss";

const loadedHrefs = new Set<string>();
const inFlight = new Map<string, Promise<void>>();
/** Bumped on test reset so orphaned in-flight loads cannot repollute caches. */
let loadGeneration = 0;

export function resetCatalogWebFontLoaderForTests(): void {
  loadGeneration += 1;
  loadedHrefs.clear();
  inFlight.clear();
  document
    .querySelectorAll("link[data-catalog-webfont]")
    .forEach((node) => node.remove());
}

export async function loadCatalogWebFonts(): Promise<void> {
  await Promise.all(catalogGoogleCssHrefs().map(loadGoogleCssHref));
}

async function loadGoogleCssHref(href: string): Promise<void> {
  if (loadedHrefs.has(href)) return;
  const pending = inFlight.get(href);
  if (pending) return pending;

  const work = loadGoogleCssHrefOnce(href).finally(() => {
    // Only clear our own entry — a reset() + new load may have replaced it.
    if (inFlight.get(href) === work) inFlight.delete(href);
  });
  inFlight.set(href, work);
  return work;
}

async function withTimeout<T>(promise: Promise<T>, ms: number): Promise<T> {
  let timer: ReturnType<typeof setTimeout> | undefined;
  try {
    return await Promise.race([
      promise,
      new Promise<never>((_, reject) => {
        timer = window.setTimeout(
          () => reject(new Error("catalog webfont timeout")),
          ms,
        );
      }),
    ]);
  } finally {
    if (timer !== undefined) window.clearTimeout(timer);
  }
}

async function loadGoogleCssHrefOnce(href: string): Promise<void> {
  const generation = loadGeneration;
  try {
    const init: RequestInit = {};
    if (typeof AbortSignal.timeout === "function") {
      init.signal = AbortSignal.timeout(8_000);
    }
    const response = await fetch(href, init);
    if (!response.ok) {
      throw new Error(`catalog webfont css ${response.status}`);
    }
    const css = await response.text();
    await withTimeout(addFacesFromCss(css), 8_000);
    if (generation !== loadGeneration) return;
    loadedHrefs.add(href);
  } catch {
    // Stale loads (bumped by test reset) must not touch the document — they
    // race with the active generation's inject/assert under singleFork.
    if (generation !== loadGeneration) return;
    await injectStylesheetLink(href);
    if (generation !== loadGeneration) return;
    loadedHrefs.add(href);
  }
}

async function addFacesFromCss(css: string): Promise<void> {
  const FontFaceCtor = globalThis.FontFace;
  if (typeof FontFaceCtor !== "function" || !document.fonts) {
    throw new Error("FontFace unavailable");
  }

  const faces = parseGoogleFontFaceCss(css);
  if (faces.length === 0) {
    throw new Error("no @font-face rules");
  }

  await Promise.all(
    faces.map(async (face) => {
      const descriptors: FontFaceDescriptors = {
        weight: face.weight,
        style: face.style,
        display: "swap",
      };
      if (face.unicodeRange) {
        descriptors.unicodeRange = face.unicodeRange;
      }
      const loaded = await new FontFaceCtor(
        face.family,
        `url("${face.srcUrl}")`,
        descriptors,
      ).load();
      document.fonts.add(loaded);
    }),
  );
}

async function injectStylesheetLink(href: string): Promise<void> {
  const already = Array.from(
    document.querySelectorAll<HTMLLinkElement>("link[data-catalog-webfont]"),
  ).some((link) => link.href === href || link.getAttribute("href") === href);
  if (already) return;

  const link = document.createElement("link");
  link.rel = "stylesheet";
  link.setAttribute("href", href);
  link.setAttribute("data-catalog-webfont", "true");

  const loaded = new Promise<void>((resolve) => {
    link.addEventListener("load", () => resolve(), { once: true });
    link.addEventListener("error", () => resolve(), { once: true });
  });
  document.head.appendChild(link);
  if (/jsdom/i.test(window.navigator.userAgent)) return;
  try {
    await withTimeout(loaded, 8_000);
  } catch {
    // Link stays in the document; the browser can still finish loading.
  }
}
