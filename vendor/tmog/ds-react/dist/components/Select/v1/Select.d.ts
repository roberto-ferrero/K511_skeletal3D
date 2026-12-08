import { SelectProps as MantineSelectProps } from '@mantine/core';
import { HTMLAttributes } from 'react';
export type SelectVariant = "default" | "danger" | "positive";
export type SelectSize = "xs" | "sm" | "md" | "lg";
export type SelectType = "default" | "transparent";
export type SelectProps = Omit<MantineSelectProps, "size" | "variant" | "color" | "leftSection"> & Omit<HTMLAttributes<HTMLInputElement>, keyof MantineSelectProps | "color" | "size"> & {
    variant?: SelectVariant;
    size?: SelectSize;
    selectType?: SelectType;
    icon?: string;
    /** Visually hide the label while keeping it in the accessibility tree. */
    hideLabel?: boolean;
};
export declare function Select({ size, variant, selectType, error, icon, rightSection, hideLabel, readOnly, disabled, comboboxProps, wrapperProps, ...props }: SelectProps): import("react/jsx-runtime").JSX.Element;
//# sourceMappingURL=Select.d.ts.map