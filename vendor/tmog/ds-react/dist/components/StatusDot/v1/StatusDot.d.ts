import { HTMLAttributes } from 'react';
export type StatusDotVariant = "default" | "primary" | "secondary" | "danger" | "positive" | "accent" | "third";
export type StatusDotProps = Omit<HTMLAttributes<HTMLSpanElement>, "color"> & {
    variant?: StatusDotVariant;
};
export declare function StatusDot({ variant, className, ...props }: StatusDotProps): import("react/jsx-runtime").JSX.Element;
//# sourceMappingURL=StatusDot.d.ts.map