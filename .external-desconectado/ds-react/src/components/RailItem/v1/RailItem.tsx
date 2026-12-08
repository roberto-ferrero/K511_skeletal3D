import type { ButtonHTMLAttributes, ReactNode } from "react";
import { Icon } from "@tmog/icons";

export type RailItemVariant =
  | "default"
  | "primary"
  | "secondary"
  | "danger"
  | "positive"
  | "accent"
  | "third";

export type RailItemProps = Omit<
  ButtonHTMLAttributes<HTMLButtonElement>,
  "color" | "children"
> & {
  variant?: RailItemVariant;
  icon?: string;
  iconContent?: ReactNode;
  label: ReactNode;
  description?: ReactNode;
  active?: boolean;
};

const RailItemStyles = {
  root: "rail-item flex w-full items-center gap-3 rounded-lg px-1.5 py-2 text-left transition-colors hover:bg-white/5",
  iconWell: "grid size-8 shrink-0 place-items-center",
  icon: "size-[18px]",
  text: "label min-w-0 whitespace-nowrap",
  label: "block font-semibold text-[12.5px] text-foreground",
  description: "block text-[10px] text-foreground/40",
  labelOnly: "font-medium text-[12.5px] text-foreground/70",
  colors: {
    default: "text-foreground/70",
    primary: "text-primary",
    secondary: "text-secondary",
    danger: "text-danger",
    positive: "text-positive",
    accent: "text-accent",
    third: "text-third",
  },
};

export function RailItem({
  variant = "default",
  icon,
  iconContent,
  label,
  description,
  active = false,
  className,
  type = "button",
  ...props
}: RailItemProps) {
  return (
    <button
      {...props}
      type={type}
      data-tmog-variant={variant}
      data-active={active ? "true" : undefined}
      aria-current={active ? "page" : undefined}
      className={`${RailItemStyles.root} ${active ? "bg-white/5 shadow-[inset_2px_0_0_0_currentColor]" : ""} ${RailItemStyles.colors[variant]} ${className ?? ""}`}
    >
      <span className={RailItemStyles.iconWell}>
        {iconContent ??
          (icon ? (
            <Icon name={icon} className={RailItemStyles.icon} aria-hidden />
          ) : null)}
      </span>
      <span className={RailItemStyles.text}>
        {description != null ? (
          <>
            <span className={RailItemStyles.label}>{label}</span>
            <span className={RailItemStyles.description}>{description}</span>
          </>
        ) : (
          <span className={RailItemStyles.labelOnly}>{label}</span>
        )}
      </span>
    </button>
  );
}
