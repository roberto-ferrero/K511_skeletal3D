export const fontFamily = {
  sans: "'Sora', ui-sans-serif, system-ui, sans-serif",
  body: "'Inter', ui-sans-serif, system-ui, sans-serif",
  mono: "'JetBrains Mono', ui-monospace, monospace",
} as const;

// Assume HTML font-size is 16px
// Figma CMS typography (node 2923:24934): 10 / 12 / 14 / 20 / 30 / 48.
// md, lg, and xxl are interpolated steps not shown on that frame.

export const fontSize = {
  "2xs": "0.625rem", // 10px — overline
  xs: "0.75rem", // 12px — caption
  sm: "0.875rem", // 14px — body / code
  md: "1rem", // 16px — interpolated
  lg: "1.125rem", // 18px — interpolated
  xl: "1.25rem", // 20px — section label
  xxl: "1.5rem", // 24px — interpolated
  "2xl": "1.875rem", // 30px — heading
  "3xl": "3rem", // 48px — display title
} as const;

export const lineHeight = {
  md: "1", // display titles (48/48)
  lg: "1.2", // headings (36/30)
  xl: "1.5", // labels / mono
  "2xl": "1.625", // Inter body / caption
} as const;

export const fontWeight = {
  light: "300",
  normal: "400",
  medium: "500",
  semibold: "600",
  bold: "700",
  extrabold: "800",
  black: "900",
} as const;

export const letterSpacing = {
  normal: "0",
  wide: "0.025em", // heading 0.75px @ 30px
  wider: "0.05em", // display title 2.4px @ 48px
  widest: "0.1em", // uppercase label 2px @ 20px
  ultra: "0.18em", // overline 1.8px @ 10px
} as const;
