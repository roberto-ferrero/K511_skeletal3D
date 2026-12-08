import {
  Tooltip as MantineTooltip,
  type TooltipProps as MantineTooltipProps,
} from "@mantine/core";

export type TooltipVariant =
  | "default"
  | "primary"
  | "secondary"
  | "danger"
  | "positive"
  | "accent";

export type TooltipProps = Omit<
  MantineTooltipProps,
  "color" | "variant" | "arrowSize" | "unstyled"
> & {
  variant?: TooltipVariant;
};

const TooltipStyles = {
  tooltip:
    "absolute pointer-events-none whitespace-nowrap data-[fixed]:fixed data-[multiline]:whitespace-normal rounded-lg border bg-ground/80 backdrop-blur-[10px] px-sm py-xs font-sans text-sm text-foreground",
  arrow: "absolute border bg-ground/80",
  colors: {
    default: "border-primary/30",
    primary: "border-primary/30",
    secondary: "border-secondary/30",
    danger: "border-danger/30",
    positive: "border-positive/30",
    accent: "border-accent/30",
  },
};

export function Tooltip({ variant = "default", ...props }: TooltipProps) {
  const border = TooltipStyles.colors[variant];
  return (
    <MantineTooltip
      {...props}
      variant="unstyled"
      unstyled
      arrowSize={8}
      classNames={{
        tooltip: `${TooltipStyles.tooltip} ${border}`,
        arrow: `${TooltipStyles.arrow} ${border}`,
      }}
    />
  );
}
