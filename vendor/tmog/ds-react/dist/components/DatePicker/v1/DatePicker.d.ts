import { ReactNode } from 'react';
export type DatePickerVariant = "default" | "danger" | "positive";
export type DatePickerSize = "xs" | "sm" | "md" | "lg";
export type DatePickerProps = {
    value?: string | null;
    onChange?: (value: string | null) => void;
    label?: ReactNode;
    placeholder?: string;
    variant?: DatePickerVariant;
    size?: DatePickerSize;
    error?: ReactNode;
    disabled?: boolean;
    hideLabel?: boolean;
    locale?: string;
    todayLabel?: string;
    clearLabel?: string;
    className?: string;
};
export declare function parseIsoDate(value: string | null | undefined): Date | null;
export declare function toIsoDate(date: Date): string;
export declare function utcToday(): Date;
export declare function calendarDays(year: number, month: number): {
    iso: string;
    day: number;
    inMonth: boolean;
}[];
export declare function DatePicker({ value, onChange, label, placeholder, variant, size, error, disabled, hideLabel, locale, todayLabel, clearLabel, className, }: DatePickerProps): import("react/jsx-runtime").JSX.Element;
//# sourceMappingURL=DatePicker.d.ts.map