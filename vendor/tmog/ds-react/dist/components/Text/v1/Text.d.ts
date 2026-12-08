import { TextProps as MantineTextProps } from '@mantine/core';
import { HTMLAttributes } from 'react';
export type TextSize = "sm" | "md" | "lg";
export type TextWeight = "normal" | "medium" | "bold" | "extrabold";
export type TextProps = Omit<MantineTextProps, "size" | "fw" | "c" | "color" | "variant" | "gradient"> & Omit<HTMLAttributes<HTMLParagraphElement>, keyof MantineTextProps | "color"> & {
    size?: TextSize;
    weight?: TextWeight;
};
export declare function Text({ size, weight, className, children, ...props }: TextProps): import("react/jsx-runtime").JSX.Element;
//# sourceMappingURL=Text.d.ts.map