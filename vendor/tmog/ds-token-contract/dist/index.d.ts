export interface TokenColors {
    background: string;
    foreground: string;
    ghost: string;
    primary: string;
    primaryLight: string;
    primaryMuted: string;
    primaryForeground: string;
    secondary: string;
    secondaryLight: string;
    secondaryMuted: string;
    secondaryForeground: string;
    danger: string;
    dangerLight: string;
    dangerMuted: string;
    dangerForeground: string;
    positive: string;
    positiveLight: string;
    positiveMuted: string;
    positiveForeground: string;
    accent: string;
    accentLight: string;
    accentMuted: string;
    accentForeground: string;
    third: string;
    thirdLight: string;
    thirdMuted: string;
    thirdForeground: string;
    ground: string;
    groundForeground: string;
    input: string;
    inputMuted: string;
    inputForeground: string;
}
export interface TokenTypography {
    fontFamily: {
        sans: string;
        body?: string;
        mono?: string;
    };
    fontSize: {
        "2xs"?: string;
        xs: string;
        sm: string;
        md: string;
        lg: string;
        xl: string;
        xxl?: string;
        "2xl"?: string;
        "3xl"?: string;
    };
    fontWeight: {
        light: string;
        normal: string;
        medium: string;
        semibold?: string;
        bold: string;
        extrabold: string;
        black?: string;
    };
    lineHeight: {
        md: string;
        lg: string;
        xl: string;
        "2xl"?: string;
    };
    letterSpacing?: {
        normal: string;
        wide: string;
        wider: string;
        widest: string;
        ultra?: string;
    };
}
export interface TokenSpacing {
    xs: string;
    sm: string;
    md: string;
    lg: string;
    xl: string;
    "2xl": string;
    "3xl": string;
}
export interface TokenRadii {
    none: string;
    md: string;
    lg: string;
    xl: string;
}
export interface TokenContract {
    colors: {
        light: TokenColors;
        dark: TokenColors;
    };
    typography: TokenTypography;
    spacing: TokenSpacing;
    radii: TokenRadii;
}
//# sourceMappingURL=index.d.ts.map