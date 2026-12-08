import { TitleProps as MantineTitleProps } from '@mantine/core';
import { HTMLAttributes } from 'react';
export type HeadingOrder = 1 | 2 | 3 | 4 | 5 | 6;
export type HeadingSize = "sm" | "md" | "lg" | "xl" | "xxl" | "2xl" | "3xl";
export type HeadingVariant = "default" | "primary" | "secondary" | "danger" | "positive" | "accent";
export type HeadingProps = Omit<MantineTitleProps, "order" | "size" | "color"> & Omit<HTMLAttributes<HTMLHeadingElement>, keyof MantineTitleProps | "color"> & {
    order?: HeadingOrder;
    size?: HeadingSize;
    variant?: HeadingVariant;
    icon?: string;
    glow?: boolean;
};
export declare function Heading({ order, size, variant, glow, className, children, icon, ...props }: HeadingProps): import("react/jsx-runtime").JSX.Element;
//# sourceMappingURL=Heading.d.ts.map