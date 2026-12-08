import { AlertProps as MantineAlertProps } from '@mantine/core';
import { HTMLAttributes } from 'react';
export type AlertSeverity = "info" | "success" | "warning" | "error";
export type AlertProps = Omit<MantineAlertProps, "variant" | "color"> & Omit<HTMLAttributes<HTMLDivElement>, keyof MantineAlertProps | "color"> & {
    severity?: AlertSeverity;
};
export declare function Alert({ severity, icon, className, ...props }: AlertProps): import("react/jsx-runtime").JSX.Element;
//# sourceMappingURL=Alert.d.ts.map