import React from "react";
import { Icon } from "@tmog/icons";

export type NavLinkVariant =
  | "default"
  | "primary"
  | "secondary"
  | "danger"
  | "positive"
  | "accent";
export type NavLinkDisplayType = "default" | "inline";

export type NavLinkProps<T extends React.ElementType = "a"> = {
  as?: T;
  variant?: NavLinkVariant;
  displayType?: NavLinkDisplayType;
  active?: boolean;
  disabled?: boolean;
  icon?: string;
  children: React.ReactNode;
  className?: string;
} & Omit<React.ComponentPropsWithoutRef<T>, "as" | "children" | "className">;

const NavLinkStyles = {
  root: "flex w-full cursor-pointer items-center rounded-lg text-left no-underline transition-colors disabled:pointer-events-none data-[disabled]:pointer-events-none data-[disabled]:opacity-30",
  default: "gap-2.5 px-2.5 py-2",
  inline: "gap-3 px-1.5 py-2",
  idle: "border border-transparent text-foreground/60 hover:bg-foreground/5 hover:text-foreground",
  active: {
    default:
      "border border-primary/50 bg-gradient-to-r from-primary/15 to-primary/5 text-primary-light shadow-[0_0_18px_-6px_color-mix(in_srgb,var(--color-primary)_70%,transparent),inset_0_0_20px_-12px_color-mix(in_srgb,var(--color-primary)_90%,transparent)]",
    primary:
      "border border-primary/50 bg-gradient-to-r from-primary/15 to-primary/5 text-primary-light shadow-[0_0_18px_-6px_color-mix(in_srgb,var(--color-primary)_70%,transparent),inset_0_0_20px_-12px_color-mix(in_srgb,var(--color-primary)_90%,transparent)]",
    secondary:
      "border border-secondary/50 bg-gradient-to-r from-secondary/15 to-secondary/5 text-secondary-light shadow-[0_0_18px_-6px_color-mix(in_srgb,var(--color-secondary)_70%,transparent),inset_0_0_20px_-12px_color-mix(in_srgb,var(--color-secondary)_90%,transparent)]",
    danger:
      "border border-danger/50 bg-gradient-to-r from-danger/15 to-danger/5 text-danger-light shadow-[0_0_18px_-6px_color-mix(in_srgb,var(--color-danger)_70%,transparent),inset_0_0_20px_-12px_color-mix(in_srgb,var(--color-danger)_90%,transparent)]",
    positive:
      "border border-positive/50 bg-gradient-to-r from-positive/15 to-positive/5 text-positive-light shadow-[0_0_18px_-6px_color-mix(in_srgb,var(--color-positive)_70%,transparent),inset_0_0_20px_-12px_color-mix(in_srgb,var(--color-positive)_90%,transparent)]",
    accent:
      "border border-accent/50 bg-gradient-to-r from-accent/15 to-accent/5 text-accent-light shadow-[0_0_18px_-6px_color-mix(in_srgb,var(--color-accent)_70%,transparent),inset_0_0_20px_-12px_color-mix(in_srgb,var(--color-accent)_90%,transparent)]",
  },
  iconWell: "grid size-8 shrink-0 place-items-center",
  icon: {
    default: "size-4 shrink-0",
    inline: "size-[18px]",
  },
  iconIdle: "opacity-80",
  iconActive: {
    default: "text-primary opacity-100",
    primary: "text-primary opacity-100",
    secondary: "text-secondary opacity-100",
    danger: "text-danger opacity-100",
    positive: "text-positive opacity-100",
    accent: "text-accent opacity-100",
  },
  label: "label min-w-0 flex-1 whitespace-nowrap font-body text-sm",
};

export function NavLink<T extends React.ElementType = "a">({
  as,
  variant = "default",
  displayType = "default",
  active = false,
  disabled = false,
  icon,
  children,
  className,
  ...rest
}: NavLinkProps<T>) {
  const Tag = (as ?? "a") as React.ElementType;
  return (
    <Tag
      className={[
        NavLinkStyles.root,
        displayType === "inline" ? NavLinkStyles.inline : NavLinkStyles.default,
        active ? NavLinkStyles.active[variant] : NavLinkStyles.idle,
        className ?? "",
      ]
        .filter(Boolean)
        .join(" ")}
      data-active={active || undefined}
      aria-current={active ? "page" : undefined}
      aria-disabled={disabled || undefined}
      data-disabled={disabled || undefined}
      disabled={disabled || undefined}
      {...rest}
    >
      {icon ? (
        displayType === "inline" ? (
          <span className={NavLinkStyles.iconWell}>
            <Icon
              name={icon}
              className={[
                NavLinkStyles.icon.inline,
                active
                  ? NavLinkStyles.iconActive[variant]
                  : NavLinkStyles.iconIdle,
              ]
                .filter(Boolean)
                .join(" ")}
            />
          </span>
        ) : (
          <Icon
            name={icon}
            className={[
              NavLinkStyles.icon.default,
              active
                ? NavLinkStyles.iconActive[variant]
                : NavLinkStyles.iconIdle,
            ]
              .filter(Boolean)
              .join(" ")}
          />
        )
      ) : null}
      <span className={NavLinkStyles.label}>{children}</span>
    </Tag>
  );
}
