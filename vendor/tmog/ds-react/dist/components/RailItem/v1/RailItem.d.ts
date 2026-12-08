import { ButtonHTMLAttributes, ReactNode } from 'react';
export type RailItemVariant = "default" | "primary" | "secondary" | "danger" | "positive" | "accent" | "third";
export type RailItemProps = Omit<ButtonHTMLAttributes<HTMLButtonElement>, "color" | "children"> & {
    variant?: RailItemVariant;
    icon?: string;
    iconContent?: ReactNode;
    label: ReactNode;
    description?: ReactNode;
    active?: boolean;
};
export declare function RailItem({ variant, icon, iconContent, label, description, active, className, type, ...props }: RailItemProps): import("react/jsx-runtime").JSX.Element;
//# sourceMappingURL=RailItem.d.ts.map