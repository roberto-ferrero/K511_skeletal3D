import { HTMLAttributes, ReactNode } from 'react';
export type StatStripVariant = "default" | "primary" | "secondary" | "danger" | "positive" | "accent" | "third";
export type StatStripItem = {
    value: ReactNode;
    label: ReactNode;
    variant?: StatStripVariant;
};
export type StatStripProps = Omit<HTMLAttributes<HTMLDivElement>, "children"> & {
    items: StatStripItem[];
};
export declare function StatStrip({ items, className, ...props }: StatStripProps): import("react/jsx-runtime").JSX.Element;
//# sourceMappingURL=StatStrip.d.ts.map