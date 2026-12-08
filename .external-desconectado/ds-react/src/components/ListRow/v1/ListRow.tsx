import type { ButtonHTMLAttributes, ReactNode } from "react";
import { StatusDot, type StatusDotVariant } from "../../StatusDot";

export type ListRowVariant = StatusDotVariant;

export type ListRowProps = Omit<
  ButtonHTMLAttributes<HTMLButtonElement>,
  "color" | "children"
> & {
  variant?: ListRowVariant;
  label: ReactNode;
  trailing?: ReactNode;
  bordered?: boolean;
};

const ListRowStyles = {
  root: "recent-row flex w-full cursor-pointer items-center gap-2.5 rounded-md px-1.5 py-2 text-left transition-colors hover:bg-white/[.04] -mx-1.5",
  bordered: "border-b border-white/5",
  label: "truncate text-[12px] text-foreground",
  trailing: "ml-auto shrink-0",
};

export function ListRow({
  variant = "default",
  label,
  trailing,
  bordered = true,
  className,
  type = "button",
  ...props
}: ListRowProps) {
  return (
    <button
      {...props}
      type={type}
      data-tmog-variant={variant}
      className={`${ListRowStyles.root} ${bordered ? ListRowStyles.bordered : ""} ${className ?? ""}`}
    >
      <StatusDot variant={variant} />
      <span className={ListRowStyles.label}>{label}</span>
      {trailing != null ? (
        <span className={ListRowStyles.trailing}>{trailing}</span>
      ) : null}
    </button>
  );
}
