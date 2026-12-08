import type { HTMLAttributes, ReactNode } from "react";
import styles from "./StatStrip.module.css";

export type StatStripVariant =
  | "default"
  | "primary"
  | "secondary"
  | "danger"
  | "positive"
  | "accent"
  | "third";

export type StatStripItem = {
  value: ReactNode;
  label: ReactNode;
  variant?: StatStripVariant;
};

export type StatStripProps = Omit<
  HTMLAttributes<HTMLDivElement>,
  "children"
> & {
  items: StatStripItem[];
};

const StatStripStyles = {
  root: "flex items-stretch divide-x divide-white/10 rounded-lg border border-white/10 bg-white/[.02]",
  cell: "flex-1 px-3 py-2",
  value: "font-mono text-lg font-bold",
  label: "text-[10px] text-foreground/40",
  colors: {
    default: "text-foreground",
    primary: "text-primary",
    secondary: "text-secondary",
    danger: "text-danger",
    positive: "text-positive",
    accent: "text-accent",
    third: "text-third",
  },
};

export function StatStrip({ items, className, ...props }: StatStripProps) {
  return (
    <div {...props} className={`${StatStripStyles.root} ${className ?? ""}`}>
      {items.map((item, index) => {
        const variant = item.variant ?? "default";
        return (
          <div key={index} className={StatStripStyles.cell}>
            <div
              className={`${styles.value} ${styles[variant]} ${StatStripStyles.value} ${StatStripStyles.colors[variant]}`}
            >
              {item.value}
            </div>
            <div className={StatStripStyles.label}>{item.label}</div>
          </div>
        );
      })}
    </div>
  );
}
