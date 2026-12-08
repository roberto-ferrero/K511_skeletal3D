import { HTMLAttributes, ReactNode } from 'react';
export type ActivityItemVariant = "default" | "primary" | "secondary" | "danger" | "positive" | "accent" | "third";
export type ActivityItemProps = HTMLAttributes<HTMLDivElement> & {
    action: ReactNode;
    subject: ReactNode;
    time: ReactNode;
    variant?: ActivityItemVariant;
    /** Omit bottom border on the last row. */
    last?: boolean;
};
export declare function ActivityItem({ action, subject, time, variant, last, className, ...props }: ActivityItemProps): import("react/jsx-runtime").JSX.Element;
//# sourceMappingURL=ActivityItem.d.ts.map