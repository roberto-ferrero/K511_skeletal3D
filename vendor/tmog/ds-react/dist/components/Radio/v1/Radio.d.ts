import { RadioProps as MantineRadioProps } from '@mantine/core';
import { InputHTMLAttributes } from 'react';
export type RadioVariant = "default" | "danger" | "positive";
export type RadioSize = "sm" | "md";
export type RadioProps = Omit<MantineRadioProps, "size" | "variant" | "color" | "icon"> & Omit<InputHTMLAttributes<HTMLInputElement>, keyof MantineRadioProps | "color" | "size"> & {
    variant?: RadioVariant;
    size?: RadioSize;
    inputPosition?: "left" | "right";
    icon?: string;
};
export declare function Radio({ size: sizeProp, variant, inputPosition, error, required, label, icon, style, ...props }: RadioProps): import("react/jsx-runtime").JSX.Element;
export declare const RadioGroup: import('@mantine/core').MantineComponent<{
    props: import('@mantine/core').RadioGroupProps;
    ref: HTMLDivElement;
    stylesNames: import('@mantine/core').RadioGroupStylesNames;
}>;
//# sourceMappingURL=Radio.d.ts.map