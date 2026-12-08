import { default as React } from 'react';
import { ResponsiveGap, ResponsiveNumber } from '../../shared/breakpoints';
export type SimpleGridType = "breakpoint" | "container";
export type SimpleGridProps = {
    cols?: ResponsiveNumber;
    spacing?: ResponsiveGap;
    verticalSpacing?: ResponsiveGap;
    type?: SimpleGridType;
    autoFill?: string;
    autoFit?: string;
    children?: React.ReactNode;
    className?: string;
};
export declare function SimpleGrid({ cols, spacing, verticalSpacing, type, autoFill, autoFit, children, className, }: SimpleGridProps): import("react/jsx-runtime").JSX.Element;
//# sourceMappingURL=SimpleGrid.d.ts.map