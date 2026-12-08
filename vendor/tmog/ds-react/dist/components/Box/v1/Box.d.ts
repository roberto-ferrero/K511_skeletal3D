import { default as React } from 'react';
import { SpacingToken } from '../../shared/breakpoints';
export type BoxVariant = "default" | "primary" | "secondary" | "danger" | "positive" | "accent";
export type BoxProps<T extends React.ElementType = "div"> = {
    as?: T;
    variant?: BoxVariant;
    padding?: SpacingToken;
    children?: React.ReactNode;
    className?: string;
    innerClassName?: string;
} & Omit<React.ComponentPropsWithoutRef<T>, "children" | "className">;
export declare function Box<T extends React.ElementType = "div">({ as, variant, padding, children, className, innerClassName, ...props }: BoxProps<T>): import("react/jsx-runtime").JSX.Element;
//# sourceMappingURL=Box.d.ts.map