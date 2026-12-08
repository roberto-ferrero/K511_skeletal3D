import { ReactNode } from 'react';
import { SegmentedControlProps as MantineSegmentedControlProps } from '@mantine/core';
export type SegmentedControlVariant = "default" | "primary" | "secondary" | "danger" | "positive" | "accent";
export type SegmentedControlSize = "xs" | "sm" | "md";
export type SegmentedControlGap = "none" | "xxs" | "xs" | "sm" | "md" | "lg";
export type SegmentedControlAppearance = "default" | "icons";
export type SegmentedControlItem = {
    value: string;
    label?: ReactNode;
    icon?: string;
    disabled?: boolean;
};
export type SegmentedControlProps = Omit<MantineSegmentedControlProps, "data" | "variant" | "color" | "size" | "radius" | "unstyled"> & {
    data: SegmentedControlItem[];
    variant?: SegmentedControlVariant;
    size?: SegmentedControlSize;
    gap?: SegmentedControlGap;
    appearance?: SegmentedControlAppearance;
    label?: ReactNode;
};
export declare function SegmentedControl({ data, variant, size, gap, appearance, label, value, defaultValue, onChange, ...props }: SegmentedControlProps): import("react/jsx-runtime").JSX.Element;
//# sourceMappingURL=SegmentedControl.d.ts.map