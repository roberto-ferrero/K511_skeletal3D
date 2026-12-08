import { Progress as MantineProgress } from '@mantine/core';
import { ComponentProps } from 'react';
export type ProgressVariant = "default" | "primary" | "secondary" | "danger" | "positive" | "accent";
export type ProgressSize = "sm" | "md" | "lg";
type MantineProgressRootProps = ComponentProps<typeof MantineProgress.Root>;
export declare const ProgressStyles: {
    root: string;
    header: string;
    label: string;
    value: string;
    track: string;
    section: string;
    sizes: {
        sm: {
            track: string;
        };
        md: {
            track: string;
        };
        lg: {
            track: string;
        };
    };
    colors: {
        default: {
            root: string;
            label: string;
            value: string;
            track: string;
        };
        primary: {
            root: string;
            label: string;
            value: string;
            track: string;
        };
        secondary: {
            root: string;
            label: string;
            value: string;
            track: string;
        };
        danger: {
            root: string;
            label: string;
            value: string;
            track: string;
        };
        positive: {
            root: string;
            label: string;
            value: string;
            track: string;
        };
        accent: {
            root: string;
            label: string;
            value: string;
            track: string;
        };
    };
};
export declare function clampPercent(value: number): number;
export type ProgressTrackProps = Omit<MantineProgressRootProps, "variant" | "color" | "size" | "unstyled" | "classNames" | "className"> & {
    variant?: ProgressVariant;
    size?: ProgressSize;
    fillValue: number;
    indeterminate?: boolean;
    className?: string;
};
export declare function ProgressTrack({ variant, size, fillValue, indeterminate, className, role, ...props }: ProgressTrackProps): import("react/jsx-runtime").JSX.Element;
export {};
//# sourceMappingURL=ProgressTrack.d.ts.map