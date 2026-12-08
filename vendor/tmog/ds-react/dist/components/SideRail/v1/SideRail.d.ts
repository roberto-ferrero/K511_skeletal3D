import { HTMLAttributes, ReactNode } from 'react';
export type SideRailProps = Omit<HTMLAttributes<HTMLElement>, "children"> & {
    brand?: ReactNode;
    user?: ReactNode;
    modules?: ReactNode;
    modulesLabel?: ReactNode;
    secondary?: ReactNode;
    footer?: ReactNode;
    children?: ReactNode;
};
export declare function SideRail({ brand, user, modules, modulesLabel, secondary, footer, children, className, ...props }: SideRailProps): import("react/jsx-runtime").JSX.Element;
//# sourceMappingURL=SideRail.d.ts.map