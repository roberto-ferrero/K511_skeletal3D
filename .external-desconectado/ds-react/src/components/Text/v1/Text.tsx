import {
  Text as MantineText,
  type TextProps as MantineTextProps,
} from "@mantine/core";
import type { HTMLAttributes } from "react";

export type TextSize = "sm" | "md" | "lg";
export type TextWeight = "normal" | "medium" | "bold" | "extrabold";

export type TextProps = Omit<
  MantineTextProps,
  "size" | "fw" | "c" | "color" | "variant" | "gradient"
> &
  Omit<
    HTMLAttributes<HTMLParagraphElement>,
    keyof MantineTextProps | "color"
  > & {
    size?: TextSize;
    weight?: TextWeight;
  };

const TextStyles = {
  root: "font-sans text-foreground",
  sizes: {
    sm: "text-sm leading-md",
    md: "text-md leading-lg",
    lg: "text-lg leading-xl",
  },
  weights: {
    normal: "font-normal",
    medium: "font-medium",
    bold: "font-bold",
    extrabold: "font-extrabold",
  },
};

export function Text({
  size = "md",
  weight = "normal",
  className,
  children,
  ...props
}: TextProps) {
  return (
    <MantineText
      variant="unstyled"
      className={`${TextStyles.root} ${TextStyles.sizes[size]} ${TextStyles.weights[weight]} ${className ?? ""}`}
      {...props}
    >
      {children}
    </MantineText>
  );
}
