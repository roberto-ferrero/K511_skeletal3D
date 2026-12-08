import React from "react";
import { Icon } from "@tmog/icons";

export type NavigationVariant =
  | "default"
  | "primary"
  | "secondary"
  | "danger"
  | "positive"
  | "accent";

export type NavigationSize = "md" | "sm";

export type NavigationAlign = "center" | "start";

export type NavigationProps = {
  variant?: NavigationVariant;
  size?: NavigationSize;
  align?: NavigationAlign;
  title?: string;
  titleIcon?: string;
  children?: React.ReactNode;
  className?: string;
};

const NavigationStyles = {
  frame: "relative h-full w-16 shrink-0 self-stretch",
  panel:
    "group/rail absolute inset-y-0 left-0 z-40 flex w-16 flex-col overflow-hidden border-r border-foreground/5 bg-gradient-to-b from-ground to-background shadow-[8px_0_28px_-16px_rgba(0,0,0,.7)] transition-[width] duration-300 ease-out hover:w-60 [&_.label]:pointer-events-none [&_.label]:opacity-0 [&_.label]:transition-opacity [&_.label]:duration-200 group-hover/rail:[&_.label]:pointer-events-auto group-hover/rail:[&_.label]:opacity-100",
  header: "flex shrink-0 items-center gap-3 px-3.5",
  logo: "grid size-9 shrink-0 place-items-center rounded-xl border text-sm font-extrabold",
  titleWrap:
    "min-w-0 whitespace-nowrap opacity-0 transition-opacity duration-200 group-hover/rail:opacity-100",
  title: "font-extrabold tracking-wide",
  divider: "mx-3.5 mt-4 h-px shrink-0 bg-foreground/10",
  list: {
    center:
      "mt-2 flex shrink-0 flex-col items-center gap-0.5 px-2 [&>li]:w-full",
    start: "mt-2 flex shrink-0 flex-col items-start gap-0.5 px-2 [&>li]:w-full",
  },
  sizes: {
    md: {
      panel: "py-4",
      title: "text-[13px]",
    },
    sm: {
      panel: "py-3",
      title: "text-[13px]",
    },
  },
  colors: {
    default: {
      logo: "border-foreground/20 text-foreground",
      title: "text-foreground",
    },
    primary: {
      logo: "border-primary/45 text-primary shadow-[0_0_18px_-6px_color-mix(in_srgb,var(--color-primary)_65%,transparent)]",
      title:
        "text-primary [text-shadow:0_0_10px_color-mix(in_srgb,var(--color-primary)_55%,transparent)]",
    },
    secondary: {
      logo: "border-secondary/45 text-secondary shadow-[0_0_18px_-6px_color-mix(in_srgb,var(--color-secondary)_65%,transparent)]",
      title:
        "text-secondary [text-shadow:0_0_10px_color-mix(in_srgb,var(--color-secondary)_55%,transparent)]",
    },
    danger: {
      logo: "border-danger/45 text-danger shadow-[0_0_18px_-6px_color-mix(in_srgb,var(--color-danger)_65%,transparent)]",
      title:
        "text-danger [text-shadow:0_0_10px_color-mix(in_srgb,var(--color-danger)_55%,transparent)]",
    },
    positive: {
      logo: "border-positive/45 text-positive shadow-[0_0_18px_-6px_color-mix(in_srgb,var(--color-positive)_65%,transparent)]",
      title:
        "text-positive [text-shadow:0_0_10px_color-mix(in_srgb,var(--color-positive)_55%,transparent)]",
    },
    accent: {
      logo: "border-accent/45 text-accent shadow-[0_0_18px_-6px_color-mix(in_srgb,var(--color-accent)_65%,transparent)]",
      title:
        "text-accent [text-shadow:0_0_10px_color-mix(in_srgb,var(--color-accent)_55%,transparent)]",
    },
  },
};

export function Navigation({
  variant = "default",
  size = "md",
  align = "start",
  title,
  titleIcon,
  children,
  className,
}: NavigationProps) {
  const c = NavigationStyles.colors[variant];
  const s = NavigationStyles.sizes[size];
  const showHeader = Boolean(title || titleIcon);

  return (
    <div
      className={`${NavigationStyles.frame}${className ? ` ${className}` : ""}`}
    >
      <nav className={`${NavigationStyles.panel} ${s.panel}`}>
        {showHeader ? (
          <>
            <div className={NavigationStyles.header}>
              <div className={`${NavigationStyles.logo} ${c.logo}`}>
                {titleIcon ? (
                  <Icon name={titleIcon} className="size-[18px]" />
                ) : (
                  title?.charAt(0)
                )}
              </div>
              {title ? (
                <div className={NavigationStyles.titleWrap}>
                  <div
                    className={`${NavigationStyles.title} ${s.title} ${c.title}`}
                  >
                    {title}
                  </div>
                </div>
              ) : null}
            </div>
            <div className={NavigationStyles.divider} aria-hidden />
          </>
        ) : null}
        <ul className={NavigationStyles.list[align]}>{children}</ul>
      </nav>
    </div>
  );
}
