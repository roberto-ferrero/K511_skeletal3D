import { Badge as MantineBadge } from "@mantine/core";
import type { HTMLAttributes, ReactNode } from "react";
import { Icon } from "@tmog/icons";
import styles from "./Badge.module.css";

export type BadgeVariant =
  | "default"
  | "primary"
  | "secondary"
  | "danger"
  | "positive"
  | "accent"
  | "third";
export type BadgeSize = "sm" | "md" | "lg";
export type BadgeAppearance = "filled" | "outline" | "pill";

export type BadgeProps = Omit<HTMLAttributes<HTMLSpanElement>, "color"> & {
  variant?: BadgeVariant;
  size?: BadgeSize;
  appearance?: BadgeAppearance;
  icon?: string;
  leading?: ReactNode;
  className?: string;
};

const BadgeStyles = {
  root: "rounded-full inline-flex items-center gap-xs font-mono tracking-wide w-fit",
  label: "leading-none",
  icon: "shrink-0 [&_svg]:w-3.5 [&_svg]:h-3.5",
  sizes: {
    sm: { root: "px-1.5 py-0.5", label: "text-2xs" },
    md: { root: "px-2.5 py-1.5", label: "text-xs" },
    lg: { root: "px-2.5 py-1.5", label: "text-sm" },
  },
  colors: {
    default: "bg-white text-black",
    primary: "bg-primary text-black",
    secondary: "bg-secondary text-black",
    danger: "bg-danger text-danger-fg",
    positive: "bg-positive text-black",
    accent: "bg-accent text-accent-fg",
    third: "bg-third text-third-fg",
  },
};

const outlineColors: Record<BadgeVariant, { outline: string; pill: string }> = {
  default: {
    outline: "text-foreground/70 bg-foreground/10 border-foreground/35",
    pill: "text-foreground/70 border-foreground/45",
  },
  primary: {
    outline: "text-primary bg-primary/10 border-primary/35",
    pill: "text-primary border-primary/45",
  },
  secondary: {
    outline: "text-secondary bg-secondary/10 border-secondary/35",
    pill: "text-secondary border-secondary/45",
  },
  danger: {
    outline: "text-danger bg-danger/10 border-danger/35",
    pill: "text-danger border-danger/45",
  },
  positive: {
    outline: "text-positive bg-positive/10 border-positive/35",
    pill: "text-positive border-positive/45",
  },
  accent: {
    outline: "text-accent bg-accent/10 border-accent/35",
    pill: "text-accent border-accent/45",
  },
  third: {
    outline: "text-third bg-third/10 border-third/35",
    pill: "text-third border-third/45",
  },
};

const outlineSizes: Record<BadgeSize, string> = {
  sm: "px-1.5 py-0.5 text-2xs leading-none",
  md: "px-2.5 py-1.5 text-xs leading-none",
  lg: "px-2.5 py-1.5 text-sm leading-none",
};

export function Badge({
  variant = "default",
  size = "md",
  appearance = "filled",
  icon,
  leading,
  className,
  children,
  ...props
}: BadgeProps) {
  if (appearance === "outline" || appearance === "pill") {
    return (
      <span
        data-appearance={appearance}
        data-tmog-variant={variant}
        className={[
          "inline-flex items-center gap-xs border border-solid font-mono tracking-wide shrink-0 w-fit",
          appearance === "pill" ? "rounded-full" : "rounded",
          outlineSizes[size],
          outlineColors[variant][appearance],
          className,
        ]
          .filter(Boolean)
          .join(" ")}
        {...props}
      >
        {leading}
        {icon ? <Icon name={icon} className={BadgeStyles.icon} /> : null}
        {children != null ? <span>{children}</span> : null}
      </span>
    );
  }

  return (
    <MantineBadge
      variant="unstyled"
      data-appearance="filled"
      leftSection={
        leading ??
        (icon ? <Icon name={icon} className={BadgeStyles.icon} /> : undefined)
      }
      className={className}
      classNames={{
        root: `${styles.root} ${BadgeStyles.root} ${BadgeStyles.sizes[size].root} ${BadgeStyles.colors[variant]}`,
        label: `${styles.label} ${BadgeStyles.label} ${BadgeStyles.sizes[size].label}`,
      }}
      {...props}
    >
      {children}
    </MantineBadge>
  );
}
