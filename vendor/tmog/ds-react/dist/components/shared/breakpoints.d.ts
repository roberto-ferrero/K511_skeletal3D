export type SpacingToken = "xxs" | "xs" | "sm" | "md" | "lg" | "xl" | "2xl";
export type ResponsiveBreakpoint = "sm" | "md" | "lg" | "xl" | "2xl";
/** Gap-only token — adds "none" on top of SpacingToken for zero-gap layouts (e.g. flush nav panels). Not valid for padding, which has no "none" case. */
export type GapToken = SpacingToken | "none";
export type ResponsiveGap = GapToken | Partial<Record<"base" | ResponsiveBreakpoint, GapToken>>;
export type ResponsiveNumber = number | Partial<Record<"base" | ResponsiveBreakpoint, number>>;
export declare function buildGapClasses(gap: ResponsiveGap): string;
export declare function buildColsClasses(cols: ResponsiveNumber): string;
export declare function buildRowGapClasses(gap: ResponsiveGap): string;
export declare function buildColGapClasses(gap: ResponsiveGap): string;
export declare function buildContainerColsClasses(cols: ResponsiveNumber): string;
export declare function buildOffsetClasses(offset: number | Partial<Record<"base" | ResponsiveBreakpoint, number>>): string;
export declare function buildOrderClasses(order: number | Partial<Record<"base" | ResponsiveBreakpoint, number>>): string;
//# sourceMappingURL=breakpoints.d.ts.map