import { Progress as MantineProgress } from "@mantine/core";
import type { ComponentProps, CSSProperties } from "react";
import styles from "./Progress.module.css";

export type ProgressVariant =
  | "default"
  | "primary"
  | "secondary"
  | "danger"
  | "positive"
  | "accent";
export type ProgressSize = "sm" | "md" | "lg";

type MantineProgressRootProps = ComponentProps<typeof MantineProgress.Root>;

export const ProgressStyles = {
  root: "flex w-full flex-col gap-xxs overflow-visible",
  header: "flex w-full items-start",
  label: "font-mono text-xs leading-none",
  value: "ml-auto font-mono text-xs leading-none",
  track: "relative w-full overflow-visible rounded-full",
  section: "block h-full rounded-full",
  sizes: {
    sm: { track: "h-0.5" },
    md: { track: "h-1" },
    lg: { track: "h-1.5" },
  },
  colors: {
    default: {
      root: "[--progress-fill:var(--color-primary)]",
      label: "text-primary-muted",
      value: "text-primary-light",
      track: "bg-primary/10",
    },
    primary: {
      root: "[--progress-fill:var(--color-primary)]",
      label: "text-primary-muted",
      value: "text-primary-light",
      track: "bg-primary/10",
    },
    secondary: {
      root: "[--progress-fill:var(--color-secondary)]",
      label: "text-secondary-muted",
      value: "text-secondary-light",
      track: "bg-secondary/10",
    },
    danger: {
      root: "[--progress-fill:var(--color-danger)]",
      label: "text-danger-muted",
      value: "text-danger-light",
      track: "bg-danger/10",
    },
    positive: {
      root: "[--progress-fill:var(--color-positive)]",
      label: "text-positive-muted",
      value: "text-positive-light",
      track: "bg-positive/10",
    },
    accent: {
      root: "[--progress-fill:var(--color-accent)]",
      label: "text-accent-muted",
      value: "text-accent-light",
      track: "bg-accent/10",
    },
  },
};

const ProgressTrackHeight: Record<ProgressSize, number> = {
  sm: 2,
  md: 4,
  lg: 6,
};

export function clampPercent(value: number): number {
  if (Number.isNaN(value)) return 0;
  return Math.min(100, Math.max(0, value));
}

export type ProgressTrackProps = Omit<
  MantineProgressRootProps,
  "variant" | "color" | "size" | "unstyled" | "classNames" | "className"
> & {
  variant?: ProgressVariant;
  size?: ProgressSize;
  fillValue: number;
  indeterminate?: boolean;
  className?: string;
};

export function ProgressTrack({
  variant = "default",
  size = "md",
  fillValue,
  indeterminate = false,
  className,
  role = "presentation",
  ...props
}: ProgressTrackProps) {
  const colors = ProgressStyles.colors[variant];
  const clampedFill = clampPercent(fillValue);

  return (
    <MantineProgress.Root
      unstyled
      size={ProgressTrackHeight[size]}
      radius={100}
      role={role}
      {...props}
      classNames={{
        root: `${ProgressStyles.track} ${ProgressStyles.sizes[size].track} ${colors.track} ${colors.root} ${className ?? ""}`,
        section: `${indeterminate ? styles.stripe : styles.section} ${ProgressStyles.section}`,
      }}
    >
      <MantineProgress.Section
        value={clampedFill}
        withAria={false}
        style={
          {
            width: `${clampedFill}%`,
            "--progress-fill-width": `${clampedFill}%`,
          } as CSSProperties
        }
      />
    </MantineProgress.Root>
  );
}
