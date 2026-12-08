export const TITILLIUM_WEB_STACK = '"Titillium Web", sans-serif';
export const ORBITRON_STACK = '"Orbitron", sans-serif';
export const RAJDHANI_STACK = '"Rajdhani", sans-serif';
export const INTER_STACK = '"Inter", ui-sans-serif, system-ui, sans-serif';

/** Keep in sync with TMOGWeb.Composer.Public.CompositionsController @google_font_stylesheets. */
export const TITILLIUM_GOOGLE_FONTS_HREF =
  "https://fonts.googleapis.com/css2?family=Titillium+Web:wght@300;400;600;700&display=swap";

export const ORBITRON_GOOGLE_FONTS_HREF =
  "https://fonts.googleapis.com/css2?family=Orbitron:wght@400;500;600;700&display=swap";

export const RAJDHANI_GOOGLE_FONTS_HREF =
  "https://fonts.googleapis.com/css2?family=Rajdhani:wght@300;400;500;600;700&display=swap";

export const INTER_GOOGLE_FONTS_HREF =
  "https://fonts.googleapis.com/css2?family=Inter:wght@300;400;500;600;700&display=swap";

export type FontCatalogEntry = {
  label: string;
  stack: string;
  googleCssHref?: string;
};

export const FONT_CATALOG: FontCatalogEntry[] = [
  {
    label: "Roboto (default)",
    stack: "'Roboto', ui-sans-serif, system-ui, sans-serif",
  },
  { label: "Monospace (default)", stack: "ui-monospace, monospace" },
  {
    label: "Titillium Web",
    stack: TITILLIUM_WEB_STACK,
    googleCssHref: TITILLIUM_GOOGLE_FONTS_HREF,
  },
  {
    label: "Orbitron",
    stack: ORBITRON_STACK,
    googleCssHref: ORBITRON_GOOGLE_FONTS_HREF,
  },
  {
    label: "Rajdhani",
    stack: RAJDHANI_STACK,
    googleCssHref: RAJDHANI_GOOGLE_FONTS_HREF,
  },
  {
    label: "Inter",
    stack: INTER_STACK,
    googleCssHref: INTER_GOOGLE_FONTS_HREF,
  },
  { label: "Arial", stack: "Arial, sans-serif" },
  { label: "Helvetica", stack: "Helvetica, Arial, sans-serif" },
  { label: "Georgia", stack: "Georgia, serif" },
  { label: "Times New Roman", stack: '"Times New Roman", Times, serif' },
  { label: "Courier New", stack: '"Courier New", Courier, monospace' },
  { label: "System UI", stack: "system-ui, sans-serif" },
];

export const FONT_FAMILY_OPTIONS = FONT_CATALOG.map((entry) => ({
  value: entry.stack,
  label: entry.label,
}));

export function catalogGoogleCssHrefs(): string[] {
  return FONT_CATALOG.flatMap((entry) =>
    entry.googleCssHref ? [entry.googleCssHref] : [],
  );
}
