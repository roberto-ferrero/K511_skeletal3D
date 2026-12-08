import { default as React } from 'react';
import { ResponsiveGap, ResponsiveNumber, ResponsiveBreakpoint } from '../../shared/breakpoints';
export type GridJustify = "start" | "end" | "center" | "stretch" | "between" | "around" | "evenly";
export type GridAlign = "start" | "end" | "center" | "stretch";
export type GridColAlign = "start" | "end" | "center" | "stretch";
export type GridProps = {
    cols?: ResponsiveNumber;
    gap?: ResponsiveGap;
    rowGap?: ResponsiveGap;
    colGap?: ResponsiveGap;
    justify?: GridJustify;
    align?: GridAlign;
    grow?: boolean;
    containerQuery?: boolean;
    children?: React.ReactNode;
    className?: string;
};
export type GridColSpan = number | "auto" | "full";
export type GridColProps = {
    span?: GridColSpan | Partial<Record<"base" | ResponsiveBreakpoint, GridColSpan>>;
    offset?: number | Partial<Record<"base" | ResponsiveBreakpoint, number>>;
    order?: number | Partial<Record<"base" | ResponsiveBreakpoint, number>>;
    align?: GridColAlign;
    children?: React.ReactNode;
    className?: string;
};
export declare function Grid({ cols, gap, rowGap, colGap, justify, align, grow, containerQuery, children, className, }: GridProps): import("react/jsx-runtime").JSX.Element;
export declare function GridCol({ span, offset, order, align, children, className, }: GridColProps): import("react/jsx-runtime").JSX.Element;
//# sourceMappingURL=Grid.d.ts.map