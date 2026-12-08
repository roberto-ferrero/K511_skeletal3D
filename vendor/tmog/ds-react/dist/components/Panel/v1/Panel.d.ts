import { ElementType, HTMLAttributes, ReactNode } from 'react';
export type PanelVariant = "default" | "primary" | "secondary" | "danger" | "positive" | "accent" | "third";
export type PanelProps = HTMLAttributes<HTMLElement> & {
    as?: ElementType;
    variant?: PanelVariant;
    /** Apply the dotted canvas background pattern. @default false */
    dotted?: boolean;
    children?: ReactNode;
};
export declare function Panel({ as: Comp, variant, dotted, className, children, ...props }: PanelProps): import("react/jsx-runtime").JSX.Element;
//# sourceMappingURL=Panel.d.ts.map