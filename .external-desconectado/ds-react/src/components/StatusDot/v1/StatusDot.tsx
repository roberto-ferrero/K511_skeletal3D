import type { HTMLAttributes } from "react";
import styles from "./StatusDot.module.css";

export type StatusDotVariant =
  | "default"
  | "primary"
  | "secondary"
  | "danger"
  | "positive"
  | "accent"
  | "third";

export type StatusDotProps = Omit<HTMLAttributes<HTMLSpanElement>, "color"> & {
  variant?: StatusDotVariant;
};

const StatusDotStyles = {
  root: "inline-block size-1.5 shrink-0 rounded-full",
  colors: {
    default: "bg-foreground/50",
    primary: "bg-primary",
    secondary: "bg-secondary",
    danger: "bg-danger",
    positive: "bg-positive",
    accent: "bg-accent",
    third: "bg-third",
  },
};

export function StatusDot({
  variant = "default",
  className,
  ...props
}: StatusDotProps) {
  return (
    <span
      {...props}
      aria-hidden={props["aria-label"] ? undefined : true}
      data-tmog-variant={variant}
      className={`${styles.root} ${styles[variant]} ${StatusDotStyles.root} ${StatusDotStyles.colors[variant]} ${className ?? ""}`}
    />
  );
}
