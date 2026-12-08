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
export declare const customIcons: Record<string, CustomIconDefinition>;
//# sourceMappingURL=index.d.ts.map