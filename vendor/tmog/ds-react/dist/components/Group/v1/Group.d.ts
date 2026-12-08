import { default as React } from 'react';
import { ResponsiveGap } from '../../shared/breakpoints';
export type GroupAlign = "start" | "center" | "end" | "stretch";
export type GroupJustify = "start" | "center" | "end" | "between";
export type GroupProps<T extends React.ElementType = "div"> = {
    as?: T;
    gap?: ResponsiveGap;
    align?: GroupAlign;
    justify?: GroupJustify;
    wrap?: boolean;
    children?: React.ReactNode;
    className?: string;
} & Omit<React.ComponentPropsWithoutRef<T>, "children" | "className">;
export declare function Group<T extends React.ElementType = "div">({ as, gap, align, justify, wrap, children, className, ...props }: GroupProps<T>): import("react/jsx-runtime").JSX.Element;
//# sourceMappingURL=Group.d.ts.map