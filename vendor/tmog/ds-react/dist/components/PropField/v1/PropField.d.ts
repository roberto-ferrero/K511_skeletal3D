import { InputHTMLAttributes, ReactNode } from 'react';
export type PropFieldVariant = "default" | "danger" | "positive";
export type PropFieldProps = Omit<InputHTMLAttributes<HTMLInputElement>, "size" | "prefix" | "color"> & {
    label?: ReactNode;
    prefix?: ReactNode;
    icon?: string;
    variant?: PropFieldVariant;
    /** Right-align the input value (W/H/X/Y style). @default false */
    align?: "start" | "end";
};
export declare function PropField({ label, prefix, icon, variant, align, disabled, className, id, ...props }: PropFieldProps): import("react/jsx-runtime").JSX.Element;
//# sourceMappingURL=PropField.d.ts.map