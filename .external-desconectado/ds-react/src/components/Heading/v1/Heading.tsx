import {
  Title as MantineTitle,
  type TitleProps as MantineTitleProps,
} from "@mantine/core";
import type { HTMLAttributes } from "react";
import { Icon } from "@tmog/icons";

export type HeadingOrder = 1 | 2 | 3 | 4 | 5 | 6;
export type HeadingSize = "sm" | "md" | "lg" | "xl" | "xxl" | "2xl" | "3xl";
export type HeadingVariant =
  | "default"
  | "primary"
  | "secondary"
  | "danger"
  | "positive"
  | "accent";

export type HeadingProps = Omit<MantineTitleProps, "order" | "size" | "color"> &
  Omit<
    HTMLAttributes<HTMLHeadingElement>,
    keyof MantineTitleProps | "color"
  > & {
    order?: HeadingOrder;
    size?: HeadingSize;
    variant?: HeadingVariant;
    icon?: string;
    glow?: boolean;
  };

const HeadingStyles = {
  root: "font-sans font-bold",
  orders: {
    1: "text-xl leading-xl",
    2: "text-lg leading-xl",
    3: "text-md leading-xl",
    4: "text-sm leading-xl",
    5: "text-sm leading-lg",
    6: "text-sm leading-lg",
  } as Record<HeadingOrder, string>,
  sizes: {
    sm: "text-sm leading-md",
    md: "text-md leading-lg",
    lg: "text-lg leading-xl",
    xl: "text-xl leading-xl",
    xxl: "text-xxl leading-xl",
    "2xl": "text-2xl leading-xl",
    "3xl": "text-3xl leading-xl",
  },
  variants: {
    default: "text-foreground",
    primary: "text-primary",
    secondary: "text-secondary",
    danger: "text-danger",
    positive: "text-positive",
    accent: "text-accent",
  },
  glows: {
    default: "",
    primary: "text-primary-light text-shadow-glow-primary",
    secondary: "text-secondary-light text-shadow-glow-secondary",
    danger: "text-danger-light text-shadow-glow-danger",
    positive: "text-positive-light text-shadow-glow-positive",
    accent: "text-accent-light text-shadow-glow-accent",
  } as Record<HeadingVariant, string>,
};

export function Heading({
  order = 1,
  size,
  variant = "default",
  glow,
  className,
  children,
  icon,
  ...props
}: HeadingProps) {
  const sizeClass = size
    ? HeadingStyles.sizes[size]
    : HeadingStyles.orders[order];
  const iconClass =
    size && ["sm", "md"].includes(size)
      ? "w-4 h-4"
      : !size && order >= 3
        ? "w-4 h-4"
        : "w-5 h-5";
  const content = (
    <MantineTitle
      order={order}
      className={`${HeadingStyles.root} ${sizeClass} ${glow ? HeadingStyles.glows[variant] : HeadingStyles.variants[variant]} ${className ?? ""}`}
      {...props}
    >
      {children}
    </MantineTitle>
  );
  return icon ? (
    <span className="inline-flex items-start gap-xs">
      <Icon name={icon} className={`${iconClass} shrink-0 text-inherit`} />
      {content}
    </span>
  ) : (
    content
  );
}
