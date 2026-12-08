import {
  Switch as MantineSwitch,
  type SwitchProps as MantineSwitchProps,
} from "@mantine/core";
import type { InputHTMLAttributes } from "react";
import { Icon } from "@tmog/icons";
import styles from "./Switch.module.css";

export type SwitchVariant = "default" | "danger" | "positive";
export type SwitchSize = "sm" | "md";
export type SwitchType = "default" | "transparent";

export type SwitchProps = Omit<
  MantineSwitchProps,
  "size" | "variant" | "color" | "withThumbIndicator"
> &
  Omit<
    InputHTMLAttributes<HTMLInputElement>,
    keyof MantineSwitchProps | "color" | "size"
  > & {
    variant?: SwitchVariant;
    size?: SwitchSize;
    switchType?: SwitchType;
    inputPosition?: "left" | "right";
    icon?: string;
  };

const SwitchStyles = {
  root: "group data-[disabled]:pointer-events-none",
  body: "flex items-center gap-sm group-has-[:disabled]:opacity-30",
  label: "px-0 font-mono not-italic leading-none",
  description:
    "font-sans text-foreground opacity-60 leading-lg p-0 mt-0 italic",
  error: "font-sans text-danger leading-lg m-0 p-0 italic",
  labelWrapper: "px-0 gap-xxs",
  thumb: "left-0",
  icon: "opacity-100",
  sizes: {
    sm: { label: "text-xs" },
    md: { label: "text-sm" },
  },
  track: {
    default:
      "border border-primary/30 bg-transparent group-hover:border-primary-light group-focus-within:border-primary-light group-has-[:checked]:border-primary/90 group-has-[:checked]:bg-primary/15",
    danger:
      "border border-danger/30 bg-transparent group-hover:border-danger-light group-focus-within:border-danger-light group-has-[:checked]:border-danger/90 group-has-[:checked]:bg-danger/15",
    positive:
      "border border-positive/30 bg-transparent group-hover:border-positive-light group-focus-within:border-positive-light group-has-[:checked]:border-positive/90 group-has-[:checked]:bg-positive/15",
  },
  thumbColors: {
    default: "bg-primary/40 group-has-[:checked]:bg-primary",
    danger: "bg-danger/40 group-has-[:checked]:bg-danger",
    positive: "bg-positive/40 group-has-[:checked]:bg-positive",
  },
  labels: {
    default:
      "text-primary/70 group-has-[:checked]:text-primary group-hover:text-primary-light",
    danger:
      "text-danger/70 group-has-[:checked]:text-danger group-hover:text-danger-light",
    positive:
      "text-positive/70 group-has-[:checked]:text-positive group-hover:text-positive-light",
  },
};

export function Switch({
  size = "md",
  variant = "default",
  switchType = "transparent",
  inputPosition = "left",
  icon,
  error,
  ...props
}: SwitchProps) {
  const activeVariant = error ? "danger" : variant;
  const compact = size === "sm";

  return (
    <MantineSwitch
      {...props}
      error={error}
      variant="unstyled"
      thumbIcon={
        icon ? (
          <Icon
            name={icon}
            className={`${SwitchStyles.icon} text-primary-fg ${compact ? "w-2 h-2" : "w-3 h-3"}`}
          />
        ) : undefined
      }
      classNames={{
        root: `${styles.root} ${SwitchStyles.root} ${activeVariant}`,
        body: SwitchStyles.body,
        label: `${SwitchStyles.label} ${SwitchStyles.sizes[size].label} ${SwitchStyles.labels[activeVariant]}`,
        labelWrapper: `${SwitchStyles.labelWrapper} ${inputPosition === "right" ? "order-1" : "order-2"}`,
        description: SwitchStyles.description,
        error: SwitchStyles.error,
        track: `${styles.track} ${compact ? styles.trackSm : ""} ${SwitchStyles.track[activeVariant]} ${inputPosition === "right" ? "order-2" : "order-1"}${switchType === "default" ? " bg-ground/80" : ""}`,
        thumb: `${styles.thumb} ${compact ? styles.thumbSm : ""} ${SwitchStyles.thumb} ${SwitchStyles.thumbColors[activeVariant]}`,
      }}
      withThumbIndicator={false}
    />
  );
}
