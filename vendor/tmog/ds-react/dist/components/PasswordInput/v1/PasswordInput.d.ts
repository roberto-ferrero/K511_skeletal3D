import { PasswordInputProps as MantinePasswordInputProps } from '@mantine/core';
import { InputHTMLAttributes } from 'react';
export type PasswordInputVariant = "default" | "danger" | "positive";
export type PasswordInputSize = "xs" | "sm" | "md" | "lg";
export type PasswordInputType = "default" | "transparent";
export type PasswordInputProps = Omit<MantinePasswordInputProps, "size" | "variant" | "color" | "leftSection"> & Omit<InputHTMLAttributes<HTMLInputElement>, keyof MantinePasswordInputProps | "color" | "size"> & {
    variant?: PasswordInputVariant;
    size?: PasswordInputSize;
    passwordInputType?: PasswordInputType;
    icon?: string;
};
export declare function PasswordInput({ size, variant, passwordInputType, error, placeholder, icon, readOnly, disabled, visibilityToggleIcon, ...props }: PasswordInputProps): import("react/jsx-runtime").JSX.Element;
//# sourceMappingURL=PasswordInput.d.ts.map