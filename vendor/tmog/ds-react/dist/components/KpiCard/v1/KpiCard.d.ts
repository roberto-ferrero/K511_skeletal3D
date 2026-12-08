import { HTMLAttributes, ReactNode } from 'react';
import { CardVariant } from '../../Card';
export type KpiCardVariant = CardVariant;
export type KpiCardProps = Omit<HTMLAttributes<HTMLDivElement>, "title"> & {
    variant?: KpiCardVariant;
    label: ReactNode;
    value: ReactNode;
    hint?: ReactNode;
    icon?: string;
};
export declare function KpiCard({ variant, label, value, hint, icon, className, ...props }: KpiCardProps): import("react/jsx-runtime").JSX.Element;
//# sourceMappingURL=KpiCard.d.ts.map