import { default as React } from 'react';
import { ResponsiveGap } from '../../shared/breakpoints';
export type StackAlign = "start" | "center" | "end" | "stretch";
export type StackJustify = "start" | "center" | "end" | "between";
export type StackProps<T extends React.ElementType = "div"> = {
    as?: T;
    gap?: ResponsiveGap;
    align?: StackAlign;
    justify?: StackJustify;
    children?: React.ReactNode;
    className?: string;
} & Omit<React.ComponentPropsWithoutRef<T>, "children" | "className">;
export declare function Stack<T extends React.ElementType = "div">({ as, gap, align, justify, children, className, ...props }: StackProps<T>): import("react/jsx-runtime").JSX.Element;
//# sourceMappingURL=Stack.d.ts.map