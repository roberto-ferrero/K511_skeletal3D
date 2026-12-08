import type { ButtonHTMLAttributes, ReactNode } from "react";
import { Icon } from "@tmog/icons";

export type SidebarNavItemSize = "sm" | "md";

export type SidebarNavItemProps = Omit<
  ButtonHTMLAttributes<HTMLButtonElement>,
  "children"
> & {
  children: ReactNode;
  icon?: string;
  count?: ReactNode;
  active?: boolean;
  size?: SidebarNavItemSize;
};

const SidebarNavItemStyles = {
  root: "flex w-full items-center gap-2.5 rounded-lg text-left transition-colors",
  sizes: {
    sm: "px-2.5 py-1.5",
    md: "px-2.5 py-2",
  },
  inactive:
    "border border-transparent text-foreground/60 hover:bg-foreground/5 hover:text-foreground",
  active:
    "border border-primary/50 bg-gradient-to-r from-primary/15 to-primary/5 text-primary-light shadow-[0_0_18px_-6px_color-mix(in_srgb,var(--color-primary)_70%,transparent),inset_0_0_20px_-12px_color-mix(in_srgb,var(--color-primary)_90%,transparent)]",
  icon: {
    sm: "size-3.5 shrink-0 opacity-60",
    md: "size-4 shrink-0",
  },
  iconActive: "text-primary opacity-100",
  label: "flex-1 font-body text-sm",
  count: "font-mono text-[10px]",
  countActive: "text-primary",
  countInactive: "text-foreground/40",
};

export function SidebarNavItem({
  children,
  icon,
  count,
  active = false,
  size = "md",
  className,
  type = "button",
  ...props
}: SidebarNavItemProps) {
  return (
    <button
      type={type}
      data-active={active ? "true" : "false"}
      aria-current={active ? "page" : undefined}
      className={[
        SidebarNavItemStyles.root,
        SidebarNavItemStyles.sizes[size],
        active ? SidebarNavItemStyles.active : SidebarNavItemStyles.inactive,
        className ?? "",
      ]
        .filter(Boolean)
        .join(" ")}
      {...props}
    >
      {icon ? (
        <Icon
          name={icon}
          className={[
            SidebarNavItemStyles.icon[size],
            active ? SidebarNavItemStyles.iconActive : "",
          ]
            .filter(Boolean)
            .join(" ")}
        />
      ) : null}
      <span className={SidebarNavItemStyles.label}>{children}</span>
      {count != null ? (
        <span
          className={[
            SidebarNavItemStyles.count,
            active
              ? SidebarNavItemStyles.countActive
              : SidebarNavItemStyles.countInactive,
          ].join(" ")}
        >
          {count}
        </span>
      ) : null}
    </button>
  );
}
