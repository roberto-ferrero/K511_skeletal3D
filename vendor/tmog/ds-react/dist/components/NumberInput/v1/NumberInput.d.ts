import { NumberInputProps as MantineNumberInputProps } from '@mantine/core';
import { InputHTMLAttributes } from 'react';
export type NumberInputVariant = "default" | "danger" | "positive";
export type NumberInputSize = "xs" | "sm" | "md" | "lg";
export type NumberInputType = "default" | "transparent";
export type NumberInputProps = Omit<MantineNumberInputProps, "size" | "variant" | "color" | "leftSection"> & Omit<InputHTMLAttributes<HTMLInputElement>, keyof MantineNumberInputProps | "color" | "size"> & {
    variant?: NumberInputVariant;
    size?: NumberInputSize;
    numberInputType?: NumberInputType;
    icon?: string;
    /** Visually hide the label while keeping it in the accessibility tree. */
    hideLabel?: boolean;
    /**
     * Whether this field currently holds a value the consumer considers a
     * departure from its "clean" one (a page default, a seed value, an
     * untouched state — this component has no opinion on which). When true
     * and `onReset` is given, a clear button is rendered in the field's
     * `rightSection`, ahead of any `rightSection` the consumer passed.
     */
    isTouched?: boolean;
    /** Invoked by the clear button — see `isTouched`. */
    onReset?: () => void;
    /** Accessible name/tooltip for the clear button. @default "Clear" */
    clearLabel?: string;
};
export declare function NumberInput({ size, variant, numberInputType, hideControls, error, icon, hideLabel, isTouched, onReset, clearLabel, rightSection, readOnly, disabled, placeholder, ...props }: NumberInputProps): import("react/jsx-runtime").JSX.Element;
//# sourceMappingURL=NumberInput.d.ts.map