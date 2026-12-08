import type { ElementType, HTMLAttributes, ReactNode } from "react";
import styles from "./Panel.module.css";

export type PanelVariant =
  | "default"
  | "primary"
  | "secondary"
  | "danger"
  | "positive"
  | "accent"
  | "third";

export type PanelProps = HTMLAttributes<HTMLElement> & {
  as?: ElementType;
  variant?: PanelVariant;
  /** Apply the dotted canvas background pattern. @default false */
  dotted?: boolean;
  children?: ReactNode;
};

const PanelStyles = {
  root: "relative overflow-hidden rounded-xl border bg-gradient-to-b from-ground/80 via-ground/60 to-background transition-all duration-200 hover:-translate-y-0.5",
};

export function Panel({
  as: Comp = "div",
  variant = "primary",
  dotted = false,
  className,
  children,
  ...props
}: PanelProps) {
  return (
    <Comp
      data-tmog-variant={variant}
      className={[
        styles.root,
        styles[variant],
        PanelStyles.root,
        dotted ? styles.dotted : "",
        className,
      ]
        .filter(Boolean)
        .join(" ")}
      {...props}
    >
      {children}
    </Comp>
  );
}
