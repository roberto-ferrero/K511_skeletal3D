import { default as React } from 'react';
export type NavigationVariant = "default" | "primary" | "secondary" | "danger" | "positive" | "accent";
export type NavigationSize = "md" | "sm";
export type NavigationAlign = "center" | "start";
export type NavigationProps = {
    variant?: NavigationVariant;
    size?: NavigationSize;
    align?: NavigationAlign;
    title?: string;
    titleIcon?: string;
    children?: React.ReactNode;
    className?: string;
};
export declare function Navigation({ variant, size, align, title, titleIcon, children, className, }: NavigationProps): import("react/jsx-runtime").JSX.Element;
//# sourceMappingURL=Navigation.d.ts.map