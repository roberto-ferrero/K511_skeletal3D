import { default as React } from 'react';
export type NavLinkVariant = "default" | "primary" | "secondary" | "danger" | "positive" | "accent";
export type NavLinkDisplayType = "default" | "inline";
export type NavLinkProps<T extends React.ElementType = "a"> = {
    as?: T;
    variant?: NavLinkVariant;
    displayType?: NavLinkDisplayType;
    active?: boolean;
    disabled?: boolean;
    icon?: string;
    children: React.ReactNode;
    className?: string;
} & Omit<React.ComponentPropsWithoutRef<T>, "as" | "children" | "className">;
export declare function NavLink<T extends React.ElementType = "a">({ as, variant, displayType, active, disabled, icon, children, className, ...rest }: NavLinkProps<T>): import("react/jsx-runtime").JSX.Element;
//# sourceMappingURL=NavLink.d.ts.map