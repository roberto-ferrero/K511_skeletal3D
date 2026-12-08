import React from "react";
import { type SpacingToken } from "../../shared/breakpoints";

export type BoxVariant =
  | "default"
  | "primary"
  | "secondary"
  | "danger"
  | "positive"
  | "accent";

export type BoxProps<T extends React.ElementType = "div"> = {
  as?: T;
  variant?: BoxVariant;
  padding?: SpacingToken;
  children?: React.ReactNode;
  className?: string;
  innerClassName?: string;
} & Omit<React.ComponentPropsWithoutRef<T>, "children" | "className">;

const BoxStyles = {
  root: "bg-background border-3 border-background rounded-md",
  inner: "rounded-md",
  padding: {
    xxs: "p-xxs",
    xs: "p-xs",
    sm: "p-sm",
    md: "p-md",
    lg: "p-lg",
    xl: "p-xl",
    "2xl": "px-xl md:px-2xl py-xl",
  },
  colors: {
    default: "border border-foreground/20",
    primary: "border border-primary/20",
    secondary: "border border-secondary/20",
    danger: "border border-danger/20",
    positive: "border border-positive/20",
    accent: "border border-accent/20",
  },
  glow: {
    primary: "shadow-glow-primary",
    secondary: "shadow-glow-secondary",
    danger: "shadow-glow-danger",
    positive: "shadow-glow-positive",
    accent: "shadow-glow-accent",
  },
};

export function Box<T extends React.ElementType = "div">({
  as,
  variant,
  padding = "lg",
  children,
  className,
  innerClassName,
  ...props
}: BoxProps<T>) {
  const Component = (as ?? "div") as React.ElementType;
  const glow = variant && variant !== "default" ? BoxStyles.glow[variant] : "";
  return (
    <Component
      className={[BoxStyles.root, glow, className].filter(Boolean).join(" ")}
      {...props}
    >
      <div
        className={[
          BoxStyles.inner,
          variant ? BoxStyles.colors[variant] : "",
          padding ? BoxStyles.padding[padding] : "",
          innerClassName,
        ]
          .filter(Boolean)
          .join(" ")}
      >
        {children}
      </div>
    </Component>
  );
}
