import { ButtonProps as MantineButtonProps } from '@mantine/core';
import { ButtonHTMLAttributes, Ref } from 'react';
export type ButtonVariant = "default" | "primary" | "secondary" | "danger" | "positive" | "accent" | "third" | "ghost";
export type ButtonSize = "xs" | "sm" | "md" | "lg" | "xl";
export type ButtonType = "default" | "transparent";
export type ButtonAppearance = "default" | "icon" | "plain";
export type ButtonChrome = "outline" | "filled";
export type ButtonProps = Omit<MantineButtonProps, "variant" | "color" | "gradient" | "loading"> & Omit<ButtonHTMLAttributes<HTMLButtonElement>, keyof MantineButtonProps | "color" | "size"> & {
    variant?: ButtonVariant;
    size?: ButtonSize;
    buttonType?: ButtonType;
    appearance?: ButtonAppearance;
    active?: boolean;
    loading?: boolean;
    icon?: string;
    ref?: Ref<HTMLButtonElement>;
};
export declare function Button({ variant, size, buttonType, appearance, active, loading, disabled, className, children, icon, ref, ...props }: ButtonProps): import("react/jsx-runtime").JSX.Element;
//# sourceMappingURL=Button.d.ts.map