import { AnchorProps as MantineAnchorProps } from '@mantine/core';
import { default as React, AnchorHTMLAttributes } from 'react';
export type LinkVariant = "default" | "primary" | "secondary" | "danger" | "positive" | "accent";
export type LinkSize = "sm" | "md" | "lg";
export type LinkWeight = "normal" | "medium" | "semibold" | "bold" | "extrabold";
export type LinkProps = Omit<MantineAnchorProps, "variant" | "color" | "fw" | "size"> & Omit<AnchorHTMLAttributes<HTMLAnchorElement>, keyof MantineAnchorProps | "color" | "size"> & {
    as?: React.ElementType;
    variant?: LinkVariant;
    size?: LinkSize;
    weight?: LinkWeight;
    icon?: string;
};
export declare function Link({ as, variant, size, weight, icon, className, children, ...props }: LinkProps): import("react/jsx-runtime").JSX.Element;
//# sourceMappingURL=Link.d.ts.map