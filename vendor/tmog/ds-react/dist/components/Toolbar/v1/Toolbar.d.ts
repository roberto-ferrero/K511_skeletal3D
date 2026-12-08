import { ButtonHTMLAttributes, ReactNode } from 'react';
import { PanelVariant } from '../../Panel';
export type ToolbarOrientation = "horizontal" | "vertical";
export type ToolbarGap = "xxs" | "xs" | "sm" | "md" | "lg";
export type ToolbarAppearance = "default" | "floating";
export type ToolbarProps = {
    appearance?: ToolbarAppearance;
    orientation?: ToolbarOrientation;
    gap?: ToolbarGap;
    variant?: PanelVariant;
    children: ReactNode;
    className?: string;
};
export type ToolbarGroupProps = {
    children: ReactNode;
    className?: string;
};
export type ToolbarButtonProps = Omit<ButtonHTMLAttributes<HTMLButtonElement>, "children"> & {
    icon: string;
    active?: boolean;
};
export type ToolbarLabelProps = {
    children: ReactNode;
    className?: string;
};
export type ToolbarValueProps = ButtonHTMLAttributes<HTMLButtonElement>;
export declare function Toolbar({ appearance, orientation, gap, variant, children, className, }: ToolbarProps): import("react/jsx-runtime").JSX.Element;
export declare function ToolbarGroup({ children, className }: ToolbarGroupProps): import("react/jsx-runtime").JSX.Element;
export declare function ToolbarButton({ icon, active, className, type, ...props }: ToolbarButtonProps): import("react/jsx-runtime").JSX.Element;
export declare function ToolbarDivider({ className }: {
    className?: string;
}): import("react/jsx-runtime").JSX.Element;
export declare function ToolbarLabel({ children, className }: ToolbarLabelProps): import("react/jsx-runtime").JSX.Element;
export declare function ToolbarValue({ className, type, ...props }: ToolbarValueProps): import("react/jsx-runtime").JSX.Element;
//# sourceMappingURL=Toolbar.d.ts.map