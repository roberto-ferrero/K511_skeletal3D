import { ButtonHTMLAttributes, ReactNode } from 'react';
import { StatusDotVariant } from '../../StatusDot';
export type ListRowVariant = StatusDotVariant;
export type ListRowProps = Omit<ButtonHTMLAttributes<HTMLButtonElement>, "color" | "children"> & {
    variant?: ListRowVariant;
    label: ReactNode;
    trailing?: ReactNode;
    bordered?: boolean;
};
export declare function ListRow({ variant, label, trailing, bordered, className, type, ...props }: ListRowProps): import("react/jsx-runtime").JSX.Element;
//# sourceMappingURL=ListRow.d.ts.map