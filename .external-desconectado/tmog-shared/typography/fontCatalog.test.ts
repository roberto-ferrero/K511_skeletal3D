import {
  FONT_CATALOG,
  FONT_FAMILY_OPTIONS,
  INTER_GOOGLE_FONTS_HREF,
  ORBITRON_GOOGLE_FONTS_HREF,
  RAJDHANI_GOOGLE_FONTS_HREF,
  TITILLIUM_GOOGLE_FONTS_HREF,
  TITILLIUM_WEB_STACK,
  catalogGoogleCssHrefs,
} from "./fontCatalog";

describe("fontCatalog", () => {
  it("keeps the existing Roboto and Georgia stacks", () => {
    expect(FONT_FAMILY_OPTIONS).toEqual(
      expect.arrayContaining([
        {
          value: "'Roboto', ui-sans-serif, system-ui, sans-serif",
          label: "Roboto (default)",
        },
        { value: "Georgia, serif", label: "Georgia" },
      ]),
    );
  });

  it("lists Titillium Web with the catalog CSS stack and Google Fonts href", () => {
    expect(FONT_FAMILY_OPTIONS).toContainEqual({
      value: TITILLIUM_WEB_STACK,
      label: "Titillium Web",
    });
    expect(TITILLIUM_WEB_STACK).toBe('"Titillium Web", sans-serif');
    expect(TITILLIUM_GOOGLE_FONTS_HREF).toBe(
      "https://fonts.googleapis.com/css2?family=Titillium+Web:wght@300;400;600;700&display=swap",
    );
    expect(catalogGoogleCssHrefs()).toEqual([
      TITILLIUM_GOOGLE_FONTS_HREF,
      ORBITRON_GOOGLE_FONTS_HREF,
      RAJDHANI_GOOGLE_FONTS_HREF,
      INTER_GOOGLE_FONTS_HREF,
    ]);
    expect(
      FONT_CATALOG.find((entry) => entry.label === "Titillium Web")
        ?.googleCssHref,
    ).toBe(TITILLIUM_GOOGLE_FONTS_HREF);
  });
});
