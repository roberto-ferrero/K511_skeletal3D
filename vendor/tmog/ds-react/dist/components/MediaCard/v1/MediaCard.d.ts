import { HTMLAttributes, ReactNode } from 'react';
import { BadgeVariant } from '../../Badge';
export type MediaCardVariant = "default" | "primary" | "secondary" | "danger" | "positive" | "accent" | "third";
export type MediaCardProps = Omit<HTMLAttributes<HTMLElement>, "title"> & {
    variant?: MediaCardVariant;
    selected?: boolean;
    moduleLabel?: ReactNode;
    moduleVariant?: BadgeVariant;
    title: ReactNode;
    description?: ReactNode;
    meta?: ReactNode;
    statusLabel?: ReactNode;
    statusVariant?: BadgeVariant;
    progressLabel?: ReactNode;
    overlay?: ReactNode;
    children?: ReactNode;
};
export declare function MediaCard({ variant, selected, moduleLabel, moduleVariant, title, description, meta, statusLabel, statusVariant, progressLabel, overlay, children, className, ...props }: MediaCardProps): import("react/jsx-runtime").JSX.Element;
//# sourceMappingURL=MediaCard.d.ts.map