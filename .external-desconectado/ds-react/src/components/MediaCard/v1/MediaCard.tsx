import type { HTMLAttributes, ReactNode } from "react";
import { Badge, type BadgeVariant } from "../../Badge";
import styles from "./MediaCard.module.css";

export type MediaCardVariant =
  | "default"
  | "primary"
  | "secondary"
  | "danger"
  | "positive"
  | "accent"
  | "third";

export type MediaCardProps = Omit<HTMLAttributes<HTMLElement>, "title"> & {
  variant?: MediaCardVariant;
  selected?: boolean;
  moduleLabel?: ReactNode;
  moduleVariant?: BadgeVariant;
  title: ReactNode;
  description?: ReactNode;
  meta?: ReactNode;
  statusLabel?: ReactNode;
  statusVariant?: BadgeVariant;
  progressLabel?: ReactNode;
  overlay?: ReactNode;
  children?: ReactNode;
};

const MediaCardStyles = {
  root: "relative cursor-pointer overflow-hidden rounded-xl border border-solid bg-gradient-to-br from-[color-mix(in_srgb,var(--color-ground)_88%,transparent)] to-ground transition-all hover:-translate-y-0.5",
  banner: "h-16",
  body: "flex flex-col gap-0.5 p-3",
  title: "mt-1.5 font-bold text-[13.5px] text-foreground",
  description: "text-[11px] text-foreground/60",
  metaRow: "mt-2 flex items-center gap-2 font-mono text-2xs text-foreground/40",
  progress: "font-semibold",
};

export function MediaCard({
  variant = "default",
  selected = false,
  moduleLabel,
  moduleVariant,
  title,
  description,
  meta,
  statusLabel,
  statusVariant,
  progressLabel,
  overlay,
  children,
  className,
  ...props
}: MediaCardProps) {
  return (
    <article
      {...props}
      data-tmog-variant={variant}
      data-selected={selected ? "true" : undefined}
      className={`${styles.root} ${styles[variant]} ${selected ? styles.selected : ""} ${MediaCardStyles.root} ${className ?? ""}`}
    >
      {overlay}
      <div
        className={`${styles.banner} ${MediaCardStyles.banner}`}
        aria-hidden
      />
      <div className={MediaCardStyles.body}>
        {moduleLabel != null ? (
          <Badge
            appearance="outline"
            variant={moduleVariant ?? variant}
            size="sm"
          >
            {moduleLabel}
          </Badge>
        ) : null}
        <h3 className={MediaCardStyles.title}>{title}</h3>
        {description != null ? (
          <p className={MediaCardStyles.description}>{description}</p>
        ) : null}
        {meta != null || statusLabel != null || progressLabel != null ? (
          <div className={MediaCardStyles.metaRow}>
            {meta != null ? <span>{meta}</span> : null}
            {statusLabel != null ? (
              <Badge
                appearance="outline"
                variant={statusVariant ?? variant}
                size="sm"
                className="ml-auto"
              >
                {statusLabel}
              </Badge>
            ) : null}
            {progressLabel != null ? (
              <span
                className={`${styles.progress} ${MediaCardStyles.progress}`}
              >
                {progressLabel}
              </span>
            ) : null}
          </div>
        ) : null}
        {children}
      </div>
    </article>
  );
}
