import type { ComponentProps } from "react";
import {
  Progress,
  type ProgressSize,
  type ProgressVariant,
} from "../../Progress";

export type SliderVariant = Extract<
  ProgressVariant,
  "default" | "danger" | "positive"
>;
export type SliderSize = "xs" | "sm" | "md" | "lg";

export type SliderProps = Omit<
  ComponentProps<"div">,
  "onChange" | "defaultValue" | "color"
> & {
  variant?: SliderVariant;
  size?: SliderSize;
  value?: number;
  defaultValue?: number;
  min?: number;
  max?: number;
  step?: number;
  disabled?: boolean;
  onChange?: (value: number) => void;
  onChangeEnd?: (value: number) => void;
  thumbLabel?: string;
};

const SliderToProgressSize: Record<SliderSize, ProgressSize> = {
  xs: "sm",
  sm: "sm",
  md: "md",
  lg: "lg",
};

/** Drag handle for the Progress track. The percent caption stays off unless Progress `showValue` is set. */
export function Slider({
  variant = "default",
  size = "md",
  thumbLabel,
  className,
  ...props
}: SliderProps) {
  return (
    <Progress
      {...props}
      interactive
      showValue={false}
      variant={variant}
      size={SliderToProgressSize[size]}
      aria-label={thumbLabel}
      className={className}
    />
  );
}
