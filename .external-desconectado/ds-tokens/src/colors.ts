import { alpha, chromaticScale, contrastForeground } from "./colorScale";

const palette = {
  primary: "#4DA6FF",
  secondary: "#E8883A",
  positive: "#00FF88",
  accent: "#B060FF",
  third: "#FFB830",
  danger: "#FF1E4A",
  ground: "#040810",
} as const;

const primary = chromaticScale(palette.primary);
const secondary = chromaticScale(palette.secondary);
const positive = chromaticScale(palette.positive);
const accent = chromaticScale(palette.accent);
const third = chromaticScale(palette.third);
const danger = chromaticScale(palette.danger);
const groundForeground = contrastForeground(palette.ground);

const chromatic = {
  primary: primary.color,
  primaryLight: primary.light,
  primaryMuted: primary.muted,
  primaryForeground: primary.foreground,
  secondary: secondary.color,
  secondaryLight: secondary.light,
  secondaryMuted: secondary.muted,
  secondaryForeground: secondary.foreground,
  danger: danger.color,
  dangerLight: danger.light,
  dangerMuted: danger.muted,
  dangerForeground: danger.foreground,
  positive: positive.color,
  positiveLight: positive.light,
  positiveMuted: positive.muted,
  positiveForeground: positive.foreground,
  accent: accent.color,
  accentLight: accent.light,
  accentMuted: accent.muted,
  accentForeground: accent.foreground,
  third: third.color,
  thirdLight: third.light,
  thirdMuted: third.muted,
  thirdForeground: third.foreground,
  ground: palette.ground,
  groundForeground,
} as const;

export const lightColors = {
  background: "#FFFFFF",
  foreground: "#000000",
  ghost: "rgba(255,255,255,0)",
  ...chromatic,
  input: "#ffffff",
  inputMuted: "rgba(255,255,255,0.7)",
  inputForeground: "#000000",
} as const;

export const darkColors = {
  background: palette.ground,
  foreground: "#E8F6FF",
  ghost: "rgba(255,255,255,0)",
  ...chromatic,
  input: alpha(palette.ground, 0),
  inputMuted: "rgba(232,246,255,0.7)",
  inputForeground: "#E8F6FF",
} as const;

export const colors = { light: lightColors, dark: darkColors } as const;
