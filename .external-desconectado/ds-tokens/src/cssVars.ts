import { lightColors, darkColors } from "./colors";
import {
  fontFamily,
  fontSize,
  fontWeight,
  lineHeight,
  letterSpacing,
} from "./typography";
import { spacing } from "./spacing";
import { radii } from "./radii";

function prefixKeys<T extends Record<string, string>>(
  prefix: string,
  obj: T,
): Record<string, string> {
  return Object.fromEntries(
    Object.entries(obj).map(([key, value]) => [`--${prefix}-${key}`, value]),
  );
}

const nonColorVars = {
  ...prefixKeys("tmog-tokens-fontFamily", fontFamily),
  ...prefixKeys("tmog-tokens-fontSize", fontSize),
  ...prefixKeys("tmog-tokens-fontWeight", fontWeight),
  ...prefixKeys("tmog-tokens-lineHeight", lineHeight),
  ...prefixKeys("tmog-tokens-letterSpacing", letterSpacing),
  ...prefixKeys("tmog-tokens-spacing", spacing),
  ...prefixKeys("tmog-tokens-radii", radii),
};

export const lightCssVars: Record<string, string> = {
  ...prefixKeys("tmog-tokens-light-color", lightColors),
  ...nonColorVars,
};

export const darkCssVars: Record<string, string> = {
  ...prefixKeys("tmog-tokens-dark-color", darkColors),
  ...nonColorVars,
};

export const allCssVars: Record<string, string> = {
  ...prefixKeys("tmog-tokens-light-color", lightColors),
  ...prefixKeys("tmog-tokens-dark-color", darkColors),
  ...nonColorVars,
};

export const cssVars = { light: lightCssVars, dark: darkCssVars } as const;
