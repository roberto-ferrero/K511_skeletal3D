import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import {
  TITILLIUM_GOOGLE_FONTS_HREF,
  catalogGoogleCssHrefs,
} from "./fontCatalog";

const MOCK_GOOGLE_CSS = `@font-face {
  font-family: 'Catalog Mock';
  font-style: normal;
  font-weight: 400;
  src: url(https://fonts.gstatic.com/mock.woff2) format('woff2');
}`;

function mockGoogleCssFetch() {
  return vi.fn().mockResolvedValue({
    ok: true,
    text: async () => MOCK_GOOGLE_CSS,
  });
}
import {
  loadCatalogWebFonts,
  resetCatalogWebFontLoaderForTests,
} from "./loadCatalogWebFonts";

class MockFontFace {
  family: string;
  source: string;
  descriptors: FontFaceDescriptors | undefined;
  loaded = false;

  constructor(
    family: string,
    source: string,
    descriptors?: FontFaceDescriptors,
  ) {
    this.family = family;
    this.source = source;
    this.descriptors = descriptors;
  }

  async load(): Promise<this> {
    this.loaded = true;
    return this;
  }
}

const addedFaces: MockFontFace[] = [];

describe("loadCatalogWebFonts", () => {
  beforeEach(() => {
    addedFaces.length = 0;
    resetCatalogWebFontLoaderForTests();
    vi.stubGlobal("FontFace", MockFontFace);
    Object.defineProperty(document, "fonts", {
      configurable: true,
      value: {
        add: (face: MockFontFace) => {
          addedFaces.push(face);
        },
        ready: Promise.resolve(),
      },
    });
  });

  afterEach(() => {
    vi.unstubAllGlobals();
    vi.restoreAllMocks();
    resetCatalogWebFontLoaderForTests();
  });

  it("parses Google CSS and registers FontFace entries", async () => {
    const hrefs = catalogGoogleCssHrefs();
    vi.stubGlobal("fetch", mockGoogleCssFetch());

    await loadCatalogWebFonts();

    expect(fetch).toHaveBeenCalledTimes(hrefs.length);
    expect(fetch).toHaveBeenCalledWith(
      TITILLIUM_GOOGLE_FONTS_HREF,
      expect.objectContaining({ signal: expect.any(AbortSignal) }),
    );
    expect(addedFaces).toHaveLength(hrefs.length);
    expect(addedFaces[0]?.family).toBe("Catalog Mock");
    expect(addedFaces[0]?.source).toContain("mock.woff2");
    expect(addedFaces[0]?.loaded).toBe(true);
    expect(document.querySelector("link[data-catalog-webfont]")).toBeNull();
  });

  it("does not refetch a href that already loaded", async () => {
    const hrefCount = catalogGoogleCssHrefs().length;
    const fetchMock = mockGoogleCssFetch();
    vi.stubGlobal("fetch", fetchMock);

    await loadCatalogWebFonts();
    await loadCatalogWebFonts();

    expect(fetchMock).toHaveBeenCalledTimes(hrefCount);
  });

  it("injects a stylesheet link when fetch fails", async () => {
    // Isolate from orphaned singleFork loads: bump generation, then only our
    // fetch mock should run for this generation.
    resetCatalogWebFontLoaderForTests();
    const fetchMock = vi.fn().mockRejectedValue(new Error("network"));
    vi.stubGlobal("fetch", fetchMock);

    await loadCatalogWebFonts();

    expect(fetchMock).toHaveBeenCalledWith(
      TITILLIUM_GOOGLE_FONTS_HREF,
      expect.objectContaining({ signal: expect.any(AbortSignal) }),
    );
    const hrefCount = catalogGoogleCssHrefs().length;
    const links = document.querySelectorAll<HTMLLinkElement>(
      "link[data-catalog-webfont]",
    );
    expect(links).toHaveLength(hrefCount);
    expect(links[0]?.rel).toBe("stylesheet");
    expect(links[0]?.getAttribute("href")).toBe(TITILLIUM_GOOGLE_FONTS_HREF);
    expect(addedFaces).toHaveLength(0);

    // Second call must reuse the cache, not inject another link.
    await loadCatalogWebFonts();
    expect(fetchMock).toHaveBeenCalledTimes(hrefCount);
    expect(
      document.querySelectorAll("link[data-catalog-webfont]"),
    ).toHaveLength(hrefCount);
  });

  it("ignores orphaned loads after reset so the active generation can inject", async () => {
    let releaseOrphan!: (error: Error) => void;
    const orphanFetch = new Promise<never>((_, reject) => {
      releaseOrphan = reject;
    });
    vi.stubGlobal(
      "fetch",
      vi.fn().mockImplementation(() => orphanFetch),
    );

    const orphaned = loadCatalogWebFonts();
    resetCatalogWebFontLoaderForTests();

    const fetchMock = vi.fn().mockRejectedValue(new Error("network"));
    vi.stubGlobal("fetch", fetchMock);

    await loadCatalogWebFonts();
    releaseOrphan(new Error("stale network"));
    await orphaned;

    expect(fetchMock).toHaveBeenCalled();
    expect(
      document.querySelectorAll("link[data-catalog-webfont]"),
    ).toHaveLength(catalogGoogleCssHrefs().length);
  });
});
