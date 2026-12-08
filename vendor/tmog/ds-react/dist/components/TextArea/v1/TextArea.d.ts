import { ChangeEventHandler, FocusEventHandler, ReactNode } from 'react';
export type TextAreaVariant = "default" | "danger" | "positive";
export type TextAreaSize = "xs" | "sm" | "md" | "lg";
export type TextAreaType = "default" | "transparent";
export type TextAreaProps = {
    variant?: TextAreaVariant;
    size?: TextAreaSize;
    inputType?: TextAreaType;
    hideLabel?: boolean;
    className?: string;
    label?: ReactNode;
    description?: ReactNode;
    error?: ReactNode;
    autosize?: boolean;
    minRows?: number;
    maxRows?: number;
    maxLength?: number;
    required?: boolean;
    disabled?: boolean;
    placeholder?: string;
    value?: string;
    defaultValue?: string;
    onChange?: ChangeEventHandler<HTMLTextAreaElement>;
    onBlur?: FocusEventHandler<HTMLTextAreaElement>;
    name?: string;
    id?: string;
};
export declare const TextArea: import('react').ForwardRefExoticComponent<TextAreaProps & import('react').RefAttributes<HTMLTextAreaElement>>;
//# sourceMappingURL=TextArea.d.ts.map