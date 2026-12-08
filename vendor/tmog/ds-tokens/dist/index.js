function F(o) {
  const t = o.replace("#", "");
  return [
    parseInt(t.slice(0, 2), 16),
    parseInt(t.slice(2, 4), 16),
    parseInt(t.slice(4, 6), 16)
  ];
}
function H(o, t, n) {
  const r = (i) => Math.round(Math.min(255, Math.max(0, i))).toString(16).padStart(2, "0").toUpperCase();
  return `#${r(o)}${r(t)}${r(n)}`;
}
function I(o, t, n) {
  const r = F(o), i = F(t);
  return H(
    r[0] + (i[0] - r[0]) * n,
    r[1] + (i[1] - r[1]) * n,
    r[2] + (i[2] - r[2]) * n
  );
}
function w(o) {
  const t = (V) => {
    const h = V / 255;
    return h <= 0.03928 ? h / 12.92 : ((h + 0.055) / 1.055) ** 2.4;
  }, [n, r, i] = F(o);
  return 0.2126 * t(n) + 0.7152 * t(r) + 0.0722 * t(i);
}
function y(o, t) {
  const [n, r, i] = F(o);
  return `rgba(${n}, ${r}, ${i}, ${t})`;
}
function k(o) {
  return w(o) > 0.45 ? "#000000" : "#FFFFFF";
}
function c(o) {
  return {
    color: o,
    light: I(o, "#FFFFFF", 0.4),
    muted: y(o, 0.5),
    foreground: k(o)
  };
}
const s = {
  primary: "#4DA6FF",
  secondary: "#E8883A",
  positive: "#00FF88",
  accent: "#B060FF",
  third: "#FFB830",
  danger: "#FF1E4A",
  ground: "#040810"
}, g = c(s.primary), a = c(s.secondary), d = c(s.positive), m = c(s.accent), u = c(s.third), l = c(s.danger), A = k(s.ground), b = {
  primary: g.color,
  primaryLight: g.light,
  primaryMuted: g.muted,
  primaryForeground: g.foreground,
  secondary: a.color,
  secondaryLight: a.light,
  secondaryMuted: a.muted,
  secondaryForeground: a.foreground,
  danger: l.color,
  dangerLight: l.light,
  dangerMuted: l.muted,
  dangerForeground: l.foreground,
  positive: d.color,
  positiveLight: d.light,
  positiveMuted: d.muted,
  positiveForeground: d.foreground,
  accent: m.color,
  accentLight: m.light,
  accentMuted: m.muted,
  accentForeground: m.foreground,
  third: u.color,
  thirdLight: u.light,
  thirdMuted: u.muted,
  thirdForeground: u.foreground,
  ground: s.ground,
  groundForeground: A
}, p = {
  background: "#FFFFFF",
  foreground: "#000000",
  ghost: "rgba(255,255,255,0)",
  ...b,
  input: "#ffffff",
  inputMuted: "rgba(255,255,255,0.7)",
  inputForeground: "#000000"
}, f = {
  background: s.ground,
  foreground: "#E8F6FF",
  ghost: "rgba(255,255,255,0)",
  ...b,
  input: y(s.ground, 0),
  inputMuted: "rgba(232,246,255,0.7)",
  inputForeground: "#E8F6FF"
}, B = { light: p, dark: f }, M = {
  sans: "'Sora', ui-sans-serif, system-ui, sans-serif",
  body: "'Inter', ui-sans-serif, system-ui, sans-serif",
  mono: "'JetBrains Mono', ui-monospace, monospace"
}, $ = {
  "2xs": "0.625rem",
  // 10px — overline
  xs: "0.75rem",
  // 12px — caption
  sm: "0.875rem",
  // 14px — body / code
  md: "1rem",
  // 16px — interpolated
  lg: "1.125rem",
  // 18px — interpolated
  xl: "1.25rem",
  // 20px — section label
  xxl: "1.5rem",
  // 24px — interpolated
  "2xl": "1.875rem",
  // 30px — heading
  "3xl": "3rem"
  // 48px — display title
}, v = {
  md: "1",
  // display titles (48/48)
  lg: "1.2",
  // headings (36/30)
  xl: "1.5",
  // labels / mono
  "2xl": "1.625"
  // Inter body / caption
}, L = {
  light: "300",
  normal: "400",
  medium: "500",
  semibold: "600",
  bold: "700",
  extrabold: "800",
  black: "900"
}, S = {
  normal: "0",
  wide: "0.025em",
  // heading 0.75px @ 30px
  wider: "0.05em",
  // display title 2.4px @ 48px
  widest: "0.1em",
  // uppercase label 2px @ 20px
  ultra: "0.18em"
  // overline 1.8px @ 10px
}, C = {
  xxs: "0.25rem",
  // 2px
  xs: "0.5rem",
  // 4px
  sm: "0.75rem",
  // 8px
  md: "1rem",
  // 16px
  lg: "1.5rem",
  // 24px
  xl: "2rem",
  // 32px
  "2xl": "4rem",
  // 64px
  "3xl": "5rem"
  // 96px
}, E = {
  none: "0",
  md: "0.25rem",
  lg: "0.5rem",
  xl: "1rem"
}, O = {
  colors: B,
  typography: { fontFamily: M, fontSize: $, fontWeight: L, lineHeight: v, letterSpacing: S },
  spacing: C,
  radii: E
};
function e(o, t) {
  return Object.fromEntries(
    Object.entries(t).map(([n, r]) => [`--${o}-${n}`, r])
  );
}
const x = {
  ...e("tmog-tokens-fontFamily", M),
  ...e("tmog-tokens-fontSize", $),
  ...e("tmog-tokens-fontWeight", L),
  ...e("tmog-tokens-lineHeight", v),
  ...e("tmog-tokens-letterSpacing", S),
  ...e("tmog-tokens-spacing", C),
  ...e("tmog-tokens-radii", E)
}, j = {
  ...e("tmog-tokens-light-color", p),
  ...x
}, z = {
  ...e("tmog-tokens-dark-color", f),
  ...x
}, T = {
  ...e("tmog-tokens-light-color", p),
  ...e("tmog-tokens-dark-color", f),
  ...x
}, W = { light: j, dark: z };
export {
  T as allCssVars,
  B as colors,
  W as cssVars,
  f as darkColors,
  z as darkCssVars,
  M as fontFamily,
  $ as fontSize,
  L as fontWeight,
  S as letterSpacing,
  p as lightColors,
  j as lightCssVars,
  v as lineHeight,
  E as radii,
  C as spacing,
  O as tokens
};
