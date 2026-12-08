export type SpacingToken = "xxs" | "xs" | "sm" | "md" | "lg" | "xl" | "2xl";

export type ResponsiveBreakpoint = "sm" | "md" | "lg" | "xl" | "2xl";

/** Gap-only token — adds "none" on top of SpacingToken for zero-gap layouts (e.g. flush nav panels). Not valid for padding, which has no "none" case. */
export type GapToken = SpacingToken | "none";

export type ResponsiveGap =
  | GapToken
  | Partial<Record<"base" | ResponsiveBreakpoint, GapToken>>;

export type ResponsiveNumber =
  | number
  | Partial<Record<"base" | ResponsiveBreakpoint, number>>;

const gapSize = (size: GapToken) => (size === "none" ? "0" : size);

export function buildGapClasses(gap: ResponsiveGap): string {
  if (typeof gap === "string") return `gap-${gapSize(gap)}`;
  return Object.entries(gap)
    .map(([bp, size]) =>
      bp === "base" ? `gap-${gapSize(size)}` : `${bp}:gap-${gapSize(size)}`,
    )
    .join(" ");
}

export function buildColsClasses(cols: ResponsiveNumber): string {
  if (typeof cols === "number") return `grid-cols-${cols}`;
  return Object.entries(cols)
    .map(([bp, n]) =>
      bp === "base" ? `grid-cols-${n}` : `${bp}:grid-cols-${n}`,
    )
    .join(" ");
}

export function buildRowGapClasses(gap: ResponsiveGap): string {
  if (typeof gap === "string") return `gap-y-${gapSize(gap)}`;
  return Object.entries(gap)
    .map(([bp, size]) =>
      bp === "base" ? `gap-y-${gapSize(size)}` : `${bp}:gap-y-${gapSize(size)}`,
    )
    .join(" ");
}

export function buildColGapClasses(gap: ResponsiveGap): string {
  if (typeof gap === "string") return `gap-x-${gapSize(gap)}`;
  return Object.entries(gap)
    .map(([bp, size]) =>
      bp === "base" ? `gap-x-${gapSize(size)}` : `${bp}:gap-x-${gapSize(size)}`,
    )
    .join(" ");
}

export function buildContainerColsClasses(cols: ResponsiveNumber): string {
  if (typeof cols === "number") return `grid-cols-${cols}`;
  return Object.entries(cols)
    .map(([bp, n]) =>
      bp === "base" ? `grid-cols-${n}` : `@${bp}:grid-cols-${n}`,
    )
    .join(" ");
}

export function buildOffsetClasses(
  offset: number | Partial<Record<"base" | ResponsiveBreakpoint, number>>,
): string {
  if (typeof offset === "number") return `col-start-${offset + 1}`;
  return Object.entries(offset)
    .map(([bp, n]) => {
      const cls = `col-start-${n + 1}`;
      return bp === "base" ? cls : `${bp}:${cls}`;
    })
    .join(" ");
}

export function buildOrderClasses(
  order: number | Partial<Record<"base" | ResponsiveBreakpoint, number>>,
): string {
  const toClass = (n: number) =>
    n >= 1 && n <= 12 ? `order-${n}` : `[order:${n}]`;
  if (typeof order === "number") return toClass(order);
  return Object.entries(order)
    .map(([bp, n]) => {
      const cls = toClass(n);
      return bp === "base" ? cls : `${bp}:${cls}`;
    })
    .join(" ");
}
