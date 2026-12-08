import { ComponentProps, ReactNode } from 'react';
import { Progress as MantineProgress } from '@mantine/core';
import { ProgressSize, ProgressVariant } from './ProgressTrack';
export type { ProgressSize, ProgressVariant };
type MantineProgressRootProps = ComponentProps<typeof MantineProgress.Root>;
export type ProgressProps = Omit<MantineProgressRootProps, "variant" | "color" | "size" | "unstyled" | "classNames" | "className"> & {
    variant?: ProgressVariant;
    size?: ProgressSize;
    value?: number;
    defaultValue?: number;
    min?: number;
    max?: number;
    step?: number;
    /** Drag the track. The percent caption stays hidden unless `showValue` is set. */
    interactive?: boolean;
    /** Show the percent (or `valueLabel`). Defaults to on for a static bar and off when interactive. */
    showValue?: boolean;
    disabled?: boolean;
    indeterminate?: boolean;
    label?: ReactNode;
    valueLabel?: ReactNode;
    onChange?: (value: number) => void;
    onChangeEnd?: (value: number) => void;
    className?: string;
};
export declare function Progress({ variant, size, value: valueProp, defaultValue, min, max, step, interactive, showValue: showValueProp, disabled, indeterminate, label, valueLabel, onChange, onChangeEnd, className, ...props }: ProgressProps): import("react/jsx-runtime").JSX.Element;
//# sourceMappingURL=Progress.d.ts.map