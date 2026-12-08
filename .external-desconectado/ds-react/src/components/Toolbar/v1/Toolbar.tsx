import type { ButtonHTMLAttributes, ReactNode } from "react";
import { Icon } from "@tmog/icons";
import { Panel, type PanelVariant } from "../../Panel";
import styles from "./Toolbar.module.css";

export type ToolbarOrientation = "horizontal" | "vertical";
export type ToolbarGap = "xxs" | "xs" | "sm" | "md" | "lg";
export type ToolbarAppearance = "default" | "floating";

export type ToolbarProps = {
  appearance?: ToolbarAppearance;
  orientation?: ToolbarOrientation;
  gap?: ToolbarGap;
  variant?: PanelVariant;
  children: ReactNode;
  className?: string;
};

export type ToolbarGroupProps = {
  children: ReactNode;
  className?: string;
};

export type ToolbarButtonProps = Omit<
  ButtonHTMLAttributes<HTMLButtonElement>,
  "children"
> & {
  icon: string;
  active?: boolean;
};

export type ToolbarLabelProps = {
  children: ReactNode;
  className?: string;
};

export type ToolbarValueProps = ButtonHTMLAttributes<HTMLButtonElement>;

const ToolbarStyles = {
  root: {
    horizontal:
      "flex w-full flex-row items-center border-b border-foreground/10 px-sm",
    vertical:
      "flex w-fit flex-col items-center border-e border-foreground/10 py-sm",
  },
  floating: "flex w-fit flex-row items-center self-center px-1.5 py-1.5",
  gap: {
    xxs: "gap-xxs",
    xs: "gap-xs",
    sm: "gap-sm",
    md: "gap-md",
    lg: "gap-lg",
  },
  group: "inline-flex items-center gap-xxs",
  button:
    "grid size-8 shrink-0 place-items-center rounded-lg border-0 bg-transparent p-0 text-foreground/40 transition-all hover:bg-primary/10 hover:text-primary",
  icon: "size-4",
  divider: "mx-xxs w-px shrink-0 bg-foreground/10",
  label: "font-body text-xs italic text-foreground/20",
  value:
    "inline-flex h-6 min-w-[46px] items-center justify-center rounded-md border-0 bg-transparent px-xs font-body text-xs font-medium text-foreground/40",
};

export function Toolbar({
  appearance = "default",
  orientation = "horizontal",
  gap = "xxs",
  variant = "primary",
  children,
  className,
}: ToolbarProps) {
  if (appearance === "floating") {
    return (
      <Panel
        role="toolbar"
        variant={variant}
        data-appearance="floating"
        className={[ToolbarStyles.floating, ToolbarStyles.gap[gap], className]
          .filter(Boolean)
          .join(" ")}
      >
        {children}
      </Panel>
    );
  }

  return (
    <div
      role="toolbar"
      data-appearance="default"
      className={[
        ToolbarStyles.root[orientation],
        ToolbarStyles.gap[gap],
        className,
      ]
        .filter(Boolean)
        .join(" ")}
    >
      {children}
    </div>
  );
}

export function ToolbarGroup({ children, className }: ToolbarGroupProps) {
  return (
    <div className={[ToolbarStyles.group, className].filter(Boolean).join(" ")}>
      {children}
    </div>
  );
}

export function ToolbarButton({
  icon,
  active = false,
  className,
  type = "button",
  ...props
}: ToolbarButtonProps) {
  return (
    <button
      type={type}
      data-active={active ? "true" : "false"}
      aria-pressed={active}
      aria-current={active ? "true" : undefined}
      className={[styles.button, ToolbarStyles.button, className]
        .filter(Boolean)
        .join(" ")}
      {...props}
    >
      <Icon name={icon} className={ToolbarStyles.icon} />
    </button>
  );
}

export function ToolbarDivider({ className }: { className?: string }) {
  return (
    <span
      className={[ToolbarStyles.divider, className ?? "h-5"]
        .filter(Boolean)
        .join(" ")}
      aria-hidden
    />
  );
}

export function ToolbarLabel({ children, className }: ToolbarLabelProps) {
  return (
    <span
      className={[ToolbarStyles.label, className].filter(Boolean).join(" ")}
    >
      {children}
    </span>
  );
}

export function ToolbarValue({
  className,
  type = "button",
  ...props
}: ToolbarValueProps) {
  return (
    <button
      type={type}
      className={[ToolbarStyles.value, className].filter(Boolean).join(" ")}
      {...props}
    />
  );
}
