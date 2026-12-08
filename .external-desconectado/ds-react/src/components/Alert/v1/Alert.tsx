import {
  Alert as MantineAlert,
  type AlertProps as MantineAlertProps,
} from "@mantine/core";
import type { HTMLAttributes, ReactNode } from "react";
import { Icon } from "@tmog/icons";

export type AlertSeverity = "info" | "success" | "warning" | "error";

export type AlertProps = Omit<MantineAlertProps, "variant" | "color"> &
  Omit<HTMLAttributes<HTMLDivElement>, keyof MantineAlertProps | "color"> & {
    severity?: AlertSeverity;
  };

const AlertStyles = {
  root: "rounded-lg border",
  title: "font-sans font-bold text-md text-foreground font-extrabold",
  closeButton: "text-foreground",
  message: "font-sans text-sm",
  icon: "w-5 h-5 text-input-fg",
  severity: {
    info: "bg-primary text-primary-foreground",
    success: "bg-positive text-success-foreground",
    warning: "bg-secondary text-secondary-foreground",
    error: "bg-danger text-danger-foreground",
  },
};

const AlertIcons: Record<AlertSeverity, ReactNode> = {
  info: <Icon name="info" className={AlertStyles.icon} />,
  success: <Icon name="check-circle" className={AlertStyles.icon} />,
  warning: <Icon name="alert-triangle" className={AlertStyles.icon} />,
  error: <Icon name="alert-circle" className={AlertStyles.icon} />,
};

export function Alert({
  severity = "info",
  icon,
  className,
  ...props
}: AlertProps) {
  const resolvedIcon = icon !== undefined ? icon : AlertIcons[severity];
  return (
    <MantineAlert
      variant="light"
      icon={resolvedIcon}
      classNames={{
        root: `${AlertStyles.root} ${AlertStyles.severity[severity]} ${className ?? ""}`,
        icon: "text-input-fg",
        closeButton: AlertStyles.closeButton,
        title: AlertStyles.title,
        message: AlertStyles.message,
      }}
      {...props}
    />
  );
}
