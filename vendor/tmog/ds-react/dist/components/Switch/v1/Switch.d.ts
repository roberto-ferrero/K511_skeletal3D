import { SwitchProps as MantineSwitchProps } from '@mantine/core';
import { InputHTMLAttributes } from 'react';
export type SwitchVariant = "default" | "danger" | "positive";
export type SwitchSize = "sm" | "md";
export type SwitchType = "default" | "transparent";
export type SwitchProps = Omit<MantineSwitchProps, "size" | "variant" | "color" | "withThumbIndicator"> & Omit<InputHTMLAttributes<HTMLInputElement>, keyof MantineSwitchProps | "color" | "size"> & {
    variant?: SwitchVariant;
    size?: SwitchSize;
    switchType?: SwitchType;
    inputPosition?: "left" | "right";
    icon?: string;
};
export declare function Switch({ size, variant, switchType, inputPosition, icon, error, ...props }: SwitchProps): import("react/jsx-runtime").JSX.Element;
//# sourceMappingURL=Switch.d.ts.map