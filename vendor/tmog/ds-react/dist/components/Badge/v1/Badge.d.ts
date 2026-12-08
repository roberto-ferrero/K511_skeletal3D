import { HTMLAttributes, ReactNode } from 'react';
export type BadgeVariant = "default" | "primary" | "secondary" | "danger" | "positive" | "accent" | "third";
export type BadgeSize = "sm" | "md" | "lg";
export type BadgeAppearance = "filled" | "outline" | "pill";
export type BadgeProps = Omit<HTMLAttributes<HTMLSpanElement>, "color"> & {
    variant?: BadgeVariant;
    size?: BadgeSize;
    appearance?: BadgeAppearance;
    icon?: string;
    leading?: ReactNode;
    className?: string;
};
export declare function Badge({ variant, size, appearance, icon, leading, className, children, ...props }: BadgeProps): import("react/jsx-runtime").JSX.Element;
//# sourceMappingURL=Badge.d.ts.map