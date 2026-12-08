import { CheckboxProps as MantineCheckboxProps } from '@mantine/core';
import { InputHTMLAttributes } from 'react';
export type CheckboxSize = "sm" | "md";
export type CheckboxVariant = "default" | "danger" | "positive";
export type CheckboxType = "default" | "transparent";
export type CheckboxProps = Omit<MantineCheckboxProps, "size" | "variant" | "color" | "icon"> & Omit<InputHTMLAttributes<HTMLInputElement>, keyof MantineCheckboxProps | "color" | "size"> & {
    size?: CheckboxSize;
    variant?: CheckboxVariant;
    checkboxType?: CheckboxType;
    inputPosition?: "left" | "right";
    icon?: string;
};
export declare function Checkbox({ size: sizeProp, variant, checkboxType, inputPosition, error, required, label, icon, style, ...props }: CheckboxProps): import("react/jsx-runtime").JSX.Element;
//# sourceMappingURL=Checkbox.d.ts.map