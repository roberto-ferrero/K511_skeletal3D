import { ColorInputProps as MantineColorInputProps } from '@mantine/core';
import { InputHTMLAttributes } from 'react';
export type ColorInputVariant = "default" | "danger" | "positive";
export type ColorInputSize = "xs" | "sm" | "md" | "lg";
export type ColorInputType = "default" | "transparent";
export type ColorInputProps = Omit<MantineColorInputProps, "size" | "variant" | "color" | "leftSection" | "eyeDropperIcon"> & Omit<InputHTMLAttributes<HTMLInputElement>, keyof MantineColorInputProps | "color" | "size"> & {
    variant?: ColorInputVariant;
    size?: ColorInputSize;
    colorInputType?: ColorInputType;
};
export declare function ColorInput({ size, variant, colorInputType, format, error, placeholder, readOnly, disabled, withEyeDropper, closeOnColorSwatchClick, rightSection, eyeDropperButtonProps, onKeyDown, ...props }: ColorInputProps): import("react/jsx-runtime").JSX.Element;
//# sourceMappingURL=ColorInput.d.ts.map