import type { HTMLAttributes, ReactNode } from "react";

export type ActivityItemVariant =
  | "default"
  | "primary"
  | "secondary"
  | "danger"
  | "positive"
  | "accent"
  | "third";

export type ActivityItemProps = HTMLAttributes<HTMLDivElement> & {
  action: ReactNode;
  subject: ReactNode;
  time: ReactNode;
  variant?: ActivityItemVariant;
  /** Omit bottom border on the last row. */
  last?: boolean;
};

const ActivityItemStyles = {
  root: "flex items-baseline gap-2 py-2",
  bordered: "border-b border-foreground/5",
  action: "text-[11.5px] font-semibold",
  subject: "mt-0.5 block text-[11.5px] text-foreground/60",
  time: "ml-auto shrink-0 font-mono text-[9px] text-foreground/40",
  colors: {
    default: "text-foreground/50",
    primary: "text-primary",
    secondary: "text-secondary",
    danger: "text-danger",
    positive: "text-positive",
    accent: "text-accent",
    third: "text-third",
  },
};

export function ActivityItem({
  action,
  subject,
  time,
  variant = "default",
  last = false,
  className,
  ...props
}: ActivityItemProps) {
  return (
    <div
      data-tmog-variant={variant}
      className={[
        ActivityItemStyles.root,
        last ? "" : ActivityItemStyles.bordered,
        className ?? "",
      ]
        .filter(Boolean)
        .join(" ")}
      {...props}
    >
      <div>
        <span
          className={`${ActivityItemStyles.action} ${ActivityItemStyles.colors[variant]}`}
        >
          {action}
        </span>
        <span className={ActivityItemStyles.subject}>{subject}</span>
      </div>
      <span className={ActivityItemStyles.time}>{time}</span>
    </div>
  );
}
