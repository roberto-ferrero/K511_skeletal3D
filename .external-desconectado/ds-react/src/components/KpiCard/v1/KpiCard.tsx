import type { HTMLAttributes, ReactNode } from "react";
import { Icon } from "@tmog/icons";
import { Card, type CardVariant } from "../../Card";
import styles from "./KpiCard.module.css";

export type KpiCardVariant = CardVariant;

export type KpiCardProps = Omit<HTMLAttributes<HTMLDivElement>, "title"> & {
  variant?: KpiCardVariant;
  label: ReactNode;
  value: ReactNode;
  hint?: ReactNode;
  icon?: string;
};

const KpiCardStyles = {
  root: "flex flex-col gap-1 p-3",
  header: "flex items-center gap-2",
  label: "font-mono text-[9px] uppercase tracking-[0.16em] text-foreground/40",
  icon: "ml-auto size-3 opacity-90",
  value: "mt-1 font-mono text-2xl font-bold",
  hint: "text-[11px] text-foreground/40",
  colors: {
    default: styles.default,
    primary: styles.primary,
    secondary: styles.secondary,
    danger: styles.danger,
    positive: styles.positive,
    accent: styles.accent,
    third: styles.third,
  },
};

export function KpiCard({
  variant = "primary",
  label,
  value,
  hint,
  icon,
  className,
  ...props
}: KpiCardProps) {
  return (
    <Card
      appearance="glow"
      variant={variant}
      className={[KpiCardStyles.root, className ?? ""]
        .filter(Boolean)
        .join(" ")}
      {...props}
    >
      <div className={KpiCardStyles.header}>
        <span className={KpiCardStyles.label}>{label}</span>
        {icon ? (
          <Icon
            name={icon}
            className={`${KpiCardStyles.icon} ${KpiCardStyles.colors[variant]}`}
          />
        ) : null}
      </div>
      <div
        className={`${KpiCardStyles.value} ${KpiCardStyles.colors[variant]}`}
      >
        {value}
      </div>
      {hint != null ? <div className={KpiCardStyles.hint}>{hint}</div> : null}
    </Card>
  );
}
