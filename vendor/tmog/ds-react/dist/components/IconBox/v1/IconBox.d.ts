import { ThemeIconProps as MantineThemeIconProps } from '@mantine/core';
import { HTMLAttributes } from 'react';
export type IconBoxType = "default" | "round";
export type IconBoxVariant = "default" | "primary" | "secondary" | "danger" | "positive" | "accent" | "third";
export type IconBoxSize = "sm" | "md" | "lg";
export type IconBoxProps = Omit<MantineThemeIconProps, "variant" | "color" | "size" | "radius" | "gradient" | "children"> & Omit<HTMLAttributes<HTMLDivElement>, keyof MantineThemeIconProps | "color"> & {
    icon: string;
    type?: IconBoxType;
    variant?: IconBoxVariant;
    size?: IconBoxSize;
};
export declare function IconBox({ icon, type, variant, size, className, "aria-label": ariaLabel, ...props }: IconBoxProps): import("react/jsx-runtime").JSX.Element;
//# sourceMappingURL=IconBox.d.ts.map