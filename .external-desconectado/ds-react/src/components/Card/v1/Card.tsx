import {
  Card as MantineCard,
  type CardProps as MantineCardProps,
} from "@mantine/core";
import { Icon } from "@tmog/icons";
import type { HTMLAttributes, MouseEvent, ReactNode } from "react";
import { Badge, type BadgeVariant } from "../../Badge";
import { IconBox } from "../../IconBox";
import { MediaCard } from "../../MediaCard";
import { StatusDot } from "../../StatusDot";
import styles from "./Card.module.css";

export type CardVariant =
  | "default"
  | "primary"
  | "secondary"
  | "danger"
  | "positive"
  | "accent"
  | "third";
export type CardAppearance = "default" | "glow" | "project" | "pending";

export type CardProps = Omit<
  MantineCardProps,
  "padding" | "radius" | "shadow" | "withBorder" | "unstyled"
> & {
  variant?: CardVariant;
  appearance?: CardAppearance;
  title?: ReactNode;
  subtitle?: ReactNode;
  icon?: string;
  actions?: ReactNode;
  description?: ReactNode;
  preview?: ReactNode;
  statusLabel?: ReactNode;
  statusVariant?: BadgeVariant;
  tags?: string[];
  pages?: ReactNode;
  views?: ReactNode;
  updatedAt?: ReactNode;
  done?: boolean;
  priorityLabel?: ReactNode;
  priorityVariant?: BadgeVariant;
  dueLabel?: ReactNode;
  onToggleDone?: () => void;
  onClick?: HTMLAttributes<HTMLElement>["onClick"];
  selected?: boolean;
  moduleLabel?: ReactNode;
  moduleVariant?: BadgeVariant;
  lift?: boolean;
};

const CardStyles = {
  root: "relative flex w-full flex-col overflow-hidden rounded-xl transition-all duration-200",
  lift: "hover:-translate-y-0.5",
  glow: "w-full rounded-lg border bg-gradient-to-br from-ground/80 to-ground transition-all duration-200",
  header: "flex items-center gap-sm border-b px-md py-sm",
  titles: "flex min-w-0 flex-col items-start",
  title: "font-sans font-semibold uppercase tracking-widest text-xs",
  subtitle: "font-mono text-xs",
  actions: "ml-auto flex shrink-0 items-center",
  body: "flex flex-col px-md py-sm",
  colors: {
    default: {
      root: "border border-primary hover:shadow-glow-primary",
      header: "border-primary/30",
      title: "text-primary",
      subtitle: "text-primary-muted",
    },
    primary: {
      root: "border border-primary hover:shadow-glow-primary",
      header: "border-primary/30",
      title: "text-primary",
      subtitle: "text-primary-muted",
    },
    secondary: {
      root: "border border-secondary hover:shadow-glow-secondary",
      header: "border-secondary/30",
      title: "text-secondary",
      subtitle: "text-secondary-muted",
    },
    danger: {
      root: "border border-danger hover:shadow-glow-danger",
      header: "border-danger/30",
      title: "text-danger",
      subtitle: "text-danger-muted",
    },
    positive: {
      root: "border border-positive hover:shadow-glow-positive",
      header: "border-positive/30",
      title: "text-positive",
      subtitle: "text-positive-muted",
    },
    accent: {
      root: "border border-accent hover:shadow-glow-accent",
      header: "border-accent/30",
      title: "text-accent",
      subtitle: "text-accent-muted",
    },
    third: {
      root: "border border-third hover:shadow-glow-third",
      header: "border-third/30",
      title: "text-third",
      subtitle: "text-third-muted",
    },
  },
  project: {
    root: "flex flex-col !rounded-xl overflow-hidden hover:-translate-y-0.5",
    preview: "relative h-[126px] border-b",
    previewBorders: {
      default: "border-primary/20",
      primary: "border-primary/20",
      secondary: "border-secondary/20",
      danger: "border-danger/20",
      positive: "border-positive/20",
      accent: "border-accent/20",
      third: "border-third/20",
    },
    status: "absolute left-2.5 top-2.5",
    body: "flex flex-1 flex-col px-3.5 pb-0 pt-3.5",
    title: "text-[14.5px] font-bold tracking-tight text-foreground",
    description: "mt-1.5 line-clamp-2 text-xs text-foreground/60",
    tags: "mb-3.5 mt-2.5 flex flex-wrap gap-1.5",
    footer:
      "flex items-center gap-3 border-t border-foreground/5 px-3.5 py-2.5 font-mono text-[9.5px] text-foreground/40",
    metaEnd: "ml-auto",
  },
  pending: {
    check:
      "absolute top-2 left-2 z-10 grid size-5 place-items-center rounded-full border border-white/30 bg-black/40 backdrop-blur-sm transition-all",
    checkDone: "border-[var(--media-accent)] bg-[var(--media-accent)]",
    checkIcon: "size-3 transition-opacity",
    priority: "absolute top-2 right-2 z-10",
    titleDone: "line-through opacity-55",
    rootDone: "opacity-60",
  },
};

function GlowShell({
  variant,
  appearance,
  className,
  children,
  ...props
}: {
  variant: CardVariant;
  appearance: "glow" | "project";
  className?: string;
  children?: ReactNode;
} & HTMLAttributes<HTMLDivElement>) {
  return (
    <div
      data-appearance={appearance}
      data-tmog-variant={variant}
      className={[styles.glow, styles[variant], CardStyles.glow, className]
        .filter(Boolean)
        .join(" ")}
      {...props}
    >
      {children}
    </div>
  );
}

export function Card({
  variant: variantProp,
  appearance = "default",
  title,
  subtitle,
  icon,
  actions,
  description,
  preview,
  statusLabel,
  statusVariant = "primary",
  tags,
  pages,
  views,
  updatedAt,
  done = false,
  priorityLabel,
  priorityVariant,
  dueLabel,
  onToggleDone,
  selected,
  moduleLabel,
  moduleVariant,
  lift = false,
  children,
  className,
  onClick,
  ...props
}: CardProps) {
  const variant =
    variantProp ?? (appearance === "project" ? "primary" : "default");

  if (appearance === "glow") {
    return (
      <GlowShell
        appearance="glow"
        variant={variant}
        className={className}
        onClick={onClick as HTMLAttributes<HTMLDivElement>["onClick"]}
        {...(props as HTMLAttributes<HTMLDivElement>)}
      >
        {children}
      </GlowShell>
    );
  }

  if (appearance === "project") {
    return (
      <GlowShell
        appearance="project"
        variant={variant}
        className={[CardStyles.project.root, className ?? ""]
          .filter(Boolean)
          .join(" ")}
        onClick={onClick as HTMLAttributes<HTMLDivElement>["onClick"]}
        {...(props as HTMLAttributes<HTMLDivElement>)}
      >
        <div
          className={`${CardStyles.project.preview} ${CardStyles.project.previewBorders[variant]}`}
        >
          {preview}
          {statusLabel != null ? (
            <span className={CardStyles.project.status}>
              <Badge
                appearance="pill"
                variant={statusVariant}
                size="md"
                leading={<StatusDot variant={statusVariant} />}
              >
                {statusLabel}
              </Badge>
            </span>
          ) : null}
        </div>
        <div className={CardStyles.project.body}>
          <h3 className={CardStyles.project.title}>{title}</h3>
          {description != null ? (
            <p className={CardStyles.project.description}>{description}</p>
          ) : null}
          {tags && tags.length > 0 ? (
            <div className={CardStyles.project.tags}>
              {tags.map((tag) => (
                <Badge
                  key={tag}
                  appearance="outline"
                  variant={variant}
                  size="sm"
                >
                  {tag}
                </Badge>
              ))}
            </div>
          ) : null}
        </div>
        {pages != null || views != null || updatedAt != null ? (
          <div className={CardStyles.project.footer}>
            {pages != null ? <span>{pages}</span> : null}
            {views != null ? <span>{views}</span> : null}
            {updatedAt != null ? (
              <span className={CardStyles.project.metaEnd}>{updatedAt}</span>
            ) : null}
          </div>
        ) : null}
      </GlowShell>
    );
  }

  if (appearance === "pending") {
    const handleToggle = (event: MouseEvent<HTMLButtonElement>) => {
      event.stopPropagation();
      onToggleDone?.();
    };

    return (
      <MediaCard
        {...(props as HTMLAttributes<HTMLElement>)}
        variant={variant}
        selected={selected}
        moduleLabel={moduleLabel}
        moduleVariant={moduleVariant}
        title={
          <span className={done ? CardStyles.pending.titleDone : undefined}>
            {title}
          </span>
        }
        description={description}
        meta={dueLabel}
        statusLabel={statusLabel}
        statusVariant={statusVariant}
        className={`${done ? CardStyles.pending.rootDone : ""} ${className ?? ""}`}
        data-appearance="pending"
        onClick={(event) => {
          onToggleDone?.();
          onClick?.(event);
        }}
        overlay={
          <>
            <button
              type="button"
              aria-pressed={done}
              aria-label={done ? "Mark as pending" : "Mark as done"}
              className={`${CardStyles.pending.check} ${done ? CardStyles.pending.checkDone : ""}`}
              onClick={handleToggle}
            >
              <Icon
                name="check"
                className={`${CardStyles.pending.checkIcon} ${done ? "opacity-100" : "opacity-0"}`}
                aria-hidden
              />
            </button>
            {priorityLabel != null ? (
              <Badge
                appearance="outline"
                variant={priorityVariant ?? variant}
                size="sm"
                className={CardStyles.pending.priority}
              >
                {done ? "Hecho" : priorityLabel}
              </Badge>
            ) : null}
          </>
        }
      >
        {children}
      </MediaCard>
    );
  }

  const colors = CardStyles.colors[variant];
  const showHeader = Boolean(title || subtitle || icon || actions);

  return (
    <MantineCard
      unstyled
      padding={0}
      className={className}
      classNames={{
        root: `${styles.root} ${styles[variant]} ${CardStyles.root} ${colors.root} ${lift ? CardStyles.lift : ""}`,
      }}
      onClick={onClick}
      {...props}
    >
      {showHeader ? (
        <div
          className={`${styles.header} ${CardStyles.header} ${colors.header}`}
        >
          {icon ? (
            <IconBox
              icon={icon}
              size="md"
              variant={variant === "default" ? "primary" : variant}
            />
          ) : null}
          {title || subtitle ? (
            <div className={CardStyles.titles}>
              {title ? (
                <p className={`${CardStyles.title} ${colors.title}`}>{title}</p>
              ) : null}
              {subtitle ? (
                <p className={`${CardStyles.subtitle} ${colors.subtitle}`}>
                  {subtitle}
                </p>
              ) : null}
            </div>
          ) : null}
          {actions ? <div className={CardStyles.actions}>{actions}</div> : null}
        </div>
      ) : null}
      {children ? (
        <div className={`${styles.body} ${CardStyles.body}`}>{children}</div>
      ) : null}
    </MantineCard>
  );
}
