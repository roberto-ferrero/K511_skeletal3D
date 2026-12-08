import { TextInputProps as MantineTextInputProps } from '@mantine/core';
import { InputHTMLAttributes } from 'react';
export type InputVariant = "default" | "danger" | "positive";
export type InputSize = "xs" | "sm" | "md" | "lg";
export type InputType = "default" | "transparent";
export type InputProps = Omit<MantineTextInputProps, "size" | "variant" | "color" | "leftSection"> & Omit<InputHTMLAttributes<HTMLInputElement>, keyof MantineTextInputProps | "color" | "size"> & {
    variant?: InputVariant;
    size?: InputSize;
    inputType?: InputType;
    icon?: string;
    /** Visually hide the label while keeping it in the accessibility tree. */
    hideLabel?: boolean;
};
export declare function Input({ size, variant, inputType, error, placeholder, icon, readOnly, disabled, hideLabel, ...props }: InputProps): import("react/jsx-runtime").JSX.Element;
//# sourceMappingURL=Input.d.ts.map