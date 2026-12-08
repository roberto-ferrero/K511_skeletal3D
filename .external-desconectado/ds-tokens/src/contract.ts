import type { TokenContract } from "@tmog/token-contract";
import { colors } from "./colors";
import {
  fontFamily,
  fontSize,
  fontWeight,
  lineHeight,
  letterSpacing,
} from "./typography";
import { spacing } from "./spacing";
import { radii } from "./radii";

export const tokens = {
  colors,
  typography: { fontFamily, fontSize, fontWeight, lineHeight, letterSpacing },
  spacing,
  radii,
} satisfies TokenContract;
