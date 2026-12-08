export type CustomIconDefinition = {
  viewBox: string;
  /** Inner SVG markup (paths, etc.) rendered as-is inside the icon's <svg>. */
  body: string;
};

/**
 * Custom (non-Lucide) icons, normalized to a 24x24 viewBox per
 * docs/notes/frontend/ds-icons.md's custom-icon normalization rule.
 * Keyed by name, resolved by `Icon` before falling back to Lucide.
 */
export const customIcons: Record<string, CustomIconDefinition> = {
  "w-icon": {
    viewBox: "0 0 24 24",
    body: '<g transform="translate(2,2.77) scale(1.538)"><path fill="currentColor" d="M0,0 L2.4,0 L4.8,12 L2.4,12 Z M2.4,12 L4.8,12 L7.7,0 L5.3,0 Z M5.3,0 L7.7,0 L10.6,12 L8.2,12 Z M8.2,12 L10.6,12 L13,0 L10.6,0 Z"/></g>',
  },
  "h-icon": {
    viewBox: "0 0 24 24",
    body: '<g transform="translate(2.83,2) scale(1.667)"><path fill="currentColor" d="M0,0 L2.2,0 L2.2,4.8 L8.8,4.8 L8.8,0 L11,0 L11,12 L8.8,12 L8.8,7.2 L2.2,7.2 L2.2,12 L0,12 Z"/></g>',
  },
};
