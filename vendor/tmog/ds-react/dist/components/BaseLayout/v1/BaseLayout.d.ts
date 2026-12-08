import { default as React } from 'react';
export type BaseLayoutHeaderProps = {
    children: React.ReactNode;
};
export declare function BaseLayoutHeader({ children }: BaseLayoutHeaderProps): import("react/jsx-runtime").JSX.Element;
export type BaseLayoutToolbarProps = {
    children: React.ReactNode;
};
export declare function BaseLayoutToolbar({ children }: BaseLayoutToolbarProps): import("react/jsx-runtime").JSX.Element;
export type BaseLayoutLeftBarProps = {
    children: React.ReactNode;
};
export declare function BaseLayoutLeftBar({ children }: BaseLayoutLeftBarProps): import("react/jsx-runtime").JSX.Element;
export type BaseLayoutRightBarProps = {
    children: React.ReactNode;
};
export declare function BaseLayoutRightBar({ children }: BaseLayoutRightBarProps): import("react/jsx-runtime").JSX.Element;
export type BaseLayoutProps = {
    children: React.ReactNode;
    leftBarWidth?: string;
    rightBarWidth?: string;
    className?: string;
};
export declare function BaseLayout({ children, leftBarWidth, rightBarWidth, className, }: BaseLayoutProps): import("react/jsx-runtime").JSX.Element;
//# sourceMappingURL=BaseLayout.d.ts.map