import {
  Anchor as MantineAnchor,
  type AnchorProps as MantineAnchorProps,
} from "@mantine/core";
import React, { type AnchorHTMLAttributes } from "react";
import { Icon } from "@tmog/icons";

export type LinkVariant =
  | "default"
  | "primary"
  | "secondary"
  | "danger"
  | "positive"
  | "accent";
export type LinkSize = "sm" | "md" | "lg";
export type LinkWeight =
  | "normal"
  | "medium"
  | "semibold"
  | "bold"
  | "extrabold";

export type LinkProps = Omit<
  MantineAnchorProps,
  "variant" | "color" | "fw" | "size"
> &
  Omit<
    AnchorHTMLAttributes<HTMLAnchorElement>,
    keyof MantineAnchorProps | "color" | "size"
  > & {
    as?: React.ElementType;
    variant?: LinkVariant;
    size?: LinkSize;
    weight?: LinkWeight;
    icon?: string;
  };

const LinkStyles = {
  root: "inline-flex items-center gap-xxs font-mono uppercase tracking-widest cursor-pointer transition-colors no-underline hover:no-underline",
  sizes: {
    sm: "text-2xs",
    md: "text-xs",
    lg: "text-sm",
  },
  weights: {
    normal: "font-normal",
    medium: "font-medium",
    semibold: "font-semibold",
    bold: "font-bold",
    extrabold: "font-extrabold",
  },
  colors: {
    default: "text-third hover:text-third-light",
    primary: "text-primary hover:text-primary-light",
    secondary: "text-secondary hover:text-secondary-light",
    danger: "text-danger hover:text-danger-light",
    positive: "text-positive hover:text-positive-light",
    accent: "text-accent hover:text-accent-light",
  },
  icon: "w-3 h-3 shrink-0",
};

export function Link({
  as,
  variant = "default",
  size = "sm",
  weight = "normal",
  icon,
  className,
  children,
  ...props
}: LinkProps) {
  return (
    <MantineAnchor
      variant="unstyled"
      unstyled
      component={as as "a"}
      classNames={{
        root: `${LinkStyles.root} ${LinkStyles.sizes[size]} ${LinkStyles.weights[weight]} ${LinkStyles.colors[variant]}${className ? ` ${className}` : ""}`,
      }}
      {...props}
    >
      {icon && <Icon name={icon} className={LinkStyles.icon} />}
      {children}
    </MantineAnchor>
  );
}
