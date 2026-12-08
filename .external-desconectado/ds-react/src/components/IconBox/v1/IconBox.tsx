import {
  ThemeIcon as MantineThemeIcon,
  type ThemeIconProps as MantineThemeIconProps,
} from "@mantine/core";
import type { HTMLAttributes } from "react";
import { Icon } from "@tmog/icons";
import styles from "./IconBox.module.css";

export type IconBoxType = "default" | "round";
export type IconBoxVariant =
  | "default"
  | "primary"
  | "secondary"
  | "danger"
  | "positive"
  | "accent"
  | "third";
export type IconBoxSize = "sm" | "md" | "lg";

export type IconBoxProps = Omit<
  MantineThemeIconProps,
  "variant" | "color" | "size" | "radius" | "gradient" | "children"
> &
  Omit<
    HTMLAttributes<HTMLDivElement>,
    keyof MantineThemeIconProps | "color"
  > & {
    icon: string;
    type?: IconBoxType;
    variant?: IconBoxVariant;
    size?: IconBoxSize;
  };

const IconBoxStyles = {
  root: "inline-flex items-center justify-center box-border shrink-0 border border-solid",
  sizes: {
    sm: { root: "size-lg", icon: "w-4 h-4" },
    md: { root: "size-xl", icon: "w-5 h-5" },
    lg: { root: "size-10", icon: "w-6 h-6" },
  },
  types: {
    default: "rounded-lg",
    round: "rounded-full",
  },
  colors: {
    default: {
      default: "bg-third/10 border-third/30 text-third",
      primary: "bg-primary/10 border-primary/30 text-primary",
      secondary: "bg-secondary/10 border-secondary/30 text-secondary",
      danger: "bg-danger/10 border-danger/30 text-danger",
      positive: "bg-positive/10 border-positive/30 text-positive",
      accent: "bg-accent/10 border-accent/30 text-accent",
      third: "bg-third/10 border-third/30 text-third",
    },
    round: {
      default: "border-third/50 text-third shadow-glow-third",
      primary: "border-primary/50 text-primary shadow-glow-primary",
      secondary: "border-secondary/50 text-secondary shadow-glow-secondary",
      danger: "border-danger/50 text-danger shadow-glow-danger",
      positive: "border-positive/50 text-positive shadow-glow-positive",
      accent: "border-accent/50 text-accent shadow-glow-accent",
      third: "border-third/50 text-third shadow-glow-third",
    },
  },
};

export function IconBox({
  icon,
  type = "default",
  variant = "default",
  size = "md",
  className,
  "aria-label": ariaLabel,
  ...props
}: IconBoxProps) {
  return (
    <MantineThemeIcon
      {...props}
      variant="unstyled"
      role={ariaLabel ? "img" : undefined}
      aria-label={ariaLabel}
      data-tmog-type={type}
      data-tmog-variant={variant}
      data-tmog-size={size}
      className={`${styles.root} ${IconBoxStyles.root} ${IconBoxStyles.sizes[size].root} ${IconBoxStyles.types[type]} ${type === "round" ? styles.round : ""} ${IconBoxStyles.colors[type][variant]} ${className ?? ""}`}
    >
      <Icon
        name={icon}
        className={IconBoxStyles.sizes[size].icon}
        aria-hidden
      />
    </MantineThemeIcon>
  );
}
