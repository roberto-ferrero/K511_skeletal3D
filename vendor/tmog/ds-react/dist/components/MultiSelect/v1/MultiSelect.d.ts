import { MultiSelectProps as MantineMultiSelectProps } from '@mantine/core';
import { HTMLAttributes } from 'react';
export type MultiSelectVariant = "default" | "danger" | "positive";
export type MultiSelectSize = "xs" | "sm" | "md" | "lg";
export type MultiSelectType = "default" | "transparent";
export type MultiSelectProps = Omit<MantineMultiSelectProps, "size" | "variant" | "color" | "leftSection" | "rightSection"> & Omit<HTMLAttributes<HTMLInputElement>, keyof MantineMultiSelectProps | "color" | "size"> & {
    variant?: MultiSelectVariant;
    size?: MultiSelectSize;
    multiSelectType?: MultiSelectType;
    icon?: string;
};
export declare function MultiSelect({ size, variant, multiSelectType, error, icon, readOnly, disabled, comboboxProps, wrapperProps, ...props }: MultiSelectProps): import("react/jsx-runtime").JSX.Element;
//# sourceMappingURL=MultiSelect.d.ts.map