import { ActionIconProps as MantineActionIconProps } from '@mantine/core';
import { ButtonHTMLAttributes } from 'react';
export type ActionIconVariant = "default" | "primary" | "danger" | "positive";
export type ActionIconSize = "xs" | "sm" | "md" | "lg";
export type ActionIconButtonType = "default" | "button";
export type ActionIconAppearance = "default" | "module";
export type ActionIconRotate = 0 | 90 | 180 | 270;
export type ActionIconProps = Omit<MantineActionIconProps, "variant" | "color" | "gradient"> & Omit<ButtonHTMLAttributes<HTMLButtonElement>, keyof MantineActionIconProps | "color" | "size"> & {
    variant?: ActionIconVariant;
    size?: ActionIconSize;
    buttonType?: ActionIconButtonType;
    appearance?: ActionIconAppearance;
    icon?: string;
    rotate?: ActionIconRotate;
};
export declare function ActionIcon({ variant, size, buttonType, appearance, disabled, icon, rotate, ...props }: ActionIconProps): import("react/jsx-runtime").JSX.Element;
//# sourceMappingURL=ActionIcon.d.ts.map