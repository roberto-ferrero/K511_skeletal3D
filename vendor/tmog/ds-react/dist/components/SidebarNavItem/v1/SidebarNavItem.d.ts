import { ButtonHTMLAttributes, ReactNode } from 'react';
export type SidebarNavItemSize = "sm" | "md";
export type SidebarNavItemProps = Omit<ButtonHTMLAttributes<HTMLButtonElement>, "children"> & {
    children: ReactNode;
    icon?: string;
    count?: ReactNode;
    active?: boolean;
    size?: SidebarNavItemSize;
};
export declare function SidebarNavItem({ children, icon, count, active, size, className, type, ...props }: SidebarNavItemProps): import("react/jsx-runtime").JSX.Element;
//# sourceMappingURL=SidebarNavItem.d.ts.map