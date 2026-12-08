import { ElementType, ReactNode } from 'react';
export type SublayoutItem = {
    key: string;
    label: string;
    icon?: string;
    href?: string;
    active?: boolean;
};
export type SublayoutProps = {
    title: string;
    items: SublayoutItem[];
    children?: ReactNode;
    /** Icon-only column. Omit to follow the viewport: icons below 768px. */
    expanded?: boolean;
    /** Show the burger that expands the icon column. */
    collapsible?: boolean;
    onExpandedChange?: (expanded: boolean) => void;
    expandLabel?: string;
    collapseLabel?: string;
    /** Element used for each row. Receives `to` set to the item href. */
    linkAs?: ElementType;
    menuTestId?: string;
    className?: string;
};
export declare function Sublayout({ title, items, children, expanded, collapsible, onExpandedChange, expandLabel, collapseLabel, linkAs, menuTestId, className, }: SublayoutProps): import("react/jsx-runtime").JSX.Element;
//# sourceMappingURL=Sublayout.d.ts.map