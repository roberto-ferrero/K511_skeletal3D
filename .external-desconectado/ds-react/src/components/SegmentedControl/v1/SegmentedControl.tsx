import type { ReactNode } from "react";
import {
  SegmentedControl as MantineSegmentedControl,
  type SegmentedControlProps as MantineSegmentedControlProps,
} from "@mantine/core";
import { useUncontrolled } from "@mantine/hooks";
import { Icon } from "@tmog/icons";
import styles from "./SegmentedControl.module.css";

export type SegmentedControlVariant =
  | "default"
  | "primary"
  | "secondary"
  | "danger"
  | "positive"
  | "accent";

export type SegmentedControlSize = "xs" | "sm" | "md";

export type SegmentedControlGap = "none" | "xxs" | "xs" | "sm" | "md" | "lg";

export type SegmentedControlAppearance = "default" | "icons";

export type SegmentedControlItem = {
  value: string;
  label?: ReactNode;
  icon?: string;
  disabled?: boolean;
};

export type SegmentedControlProps = Omit<
  MantineSegmentedControlProps,
  "data" | "variant" | "color" | "size" | "radius" | "unstyled"
> & {
  data: SegmentedControlItem[];
  variant?: SegmentedControlVariant;
  size?: SegmentedControlSize;
  gap?: SegmentedControlGap;
  appearance?: SegmentedControlAppearance;
  label?: ReactNode;
};

const SegmentedControlStyles = {
  root: "flex items-center !bg-transparent !shadow-none data-[disabled]:pointer-events-none",
  appearances: {
    default: "",
    icons: "rounded-lg overflow-hidden border border-foreground/10",
  },
  gaps: {
    none: "gap-0",
    xxs: "gap-xxs",
    xs: "gap-1",
    sm: "gap-sm",
    md: "gap-md",
    lg: "gap-lg",
  },
  indicator: "!hidden",
  input: "sr-only",
  control: "!border-0 bg-transparent",
  labels: {
    default:
      "px-2.5 py-1.5 rounded-lg font-medium text-foreground/60 hover:text-foreground transition-colors cursor-pointer flex items-center justify-center border border-transparent data-[active]:font-semibold data-[active]:text-foreground data-[active]:bg-gradient-to-b data-[disabled]:opacity-30 data-[disabled]:pointer-events-none",
    icons:
      "size-8 p-0 rounded-none grid place-items-center font-medium text-foreground/40 bg-ground/80 hover:text-foreground transition-colors cursor-pointer border border-transparent data-[active]:font-semibold data-[active]:text-foreground data-[active]:bg-gradient-to-b data-[disabled]:opacity-30 data-[disabled]:pointer-events-none",
  },
  iconSizes: {
    default: "block w-5 h-5 shrink-0",
    icons: "block w-3.5 h-3.5 shrink-0",
  },
  fieldLabel:
    "font-sans font-normal uppercase tracking-widest text-foreground/70 block",
  sizes: {
    xs: "text-xs",
    sm: "text-sm",
    md: "text-md",
  },
  fieldLabelSizes: {
    xs: "text-xs pb-xxs",
    sm: "text-xs pb-xxs",
    md: "text-sm pb-xxs",
  },
  colors: {
    default:
      "data-[active]:from-primary/28 data-[active]:to-primary/10 data-[active]:border-primary/50",
    primary:
      "data-[active]:from-primary/28 data-[active]:to-primary/10 data-[active]:border-primary/50",
    secondary:
      "data-[active]:from-secondary/28 data-[active]:to-secondary/10 data-[active]:border-secondary/50",
    danger:
      "data-[active]:from-danger/28 data-[active]:to-danger/10 data-[active]:border-danger/50",
    positive:
      "data-[active]:from-positive/28 data-[active]:to-positive/10 data-[active]:border-positive/50",
    accent:
      "data-[active]:from-accent/28 data-[active]:to-accent/10 data-[active]:border-accent/50",
  },
};

export function SegmentedControl({
  data,
  variant = "primary",
  size = "xs",
  gap = "xs",
  appearance = "default",
  label,
  value,
  defaultValue,
  onChange,
  ...props
}: SegmentedControlProps) {
  const [_value, handleChange] = useUncontrolled({
    value,
    defaultValue,
    finalValue: data.find((item) => !item.disabled)?.value ?? data[0]?.value,
    onChange,
  });

  const resolvedGap = appearance === "icons" ? "none" : gap;

  const mantineData = data.map((item) => ({
    value: item.value,
    disabled: item.disabled,
    label: (
      <span
        className="flex items-center justify-center gap-xs"
        aria-current={item.value === _value ? "true" : undefined}
      >
        {item.icon && (
          <Icon
            name={item.icon}
            className={SegmentedControlStyles.iconSizes[appearance]}
          />
        )}
        {item.label}
      </span>
    ),
  }));

  return (
    <div>
      {label && (
        <label
          className={`${SegmentedControlStyles.fieldLabel} ${SegmentedControlStyles.fieldLabelSizes[size]}`}
        >
          {label}
        </label>
      )}
      <MantineSegmentedControl
        {...props}
        data={mantineData}
        value={_value}
        onChange={handleChange}
        withItemsBorders={false}
        variant="unstyled"
        unstyled
        data-appearance={appearance}
        classNames={{
          root: `${styles.root} ${SegmentedControlStyles.root} ${SegmentedControlStyles.appearances[appearance]} ${SegmentedControlStyles.gaps[resolvedGap]} ${variant}`,
          indicator: SegmentedControlStyles.indicator,
          input: SegmentedControlStyles.input,
          control: SegmentedControlStyles.control,
          label: `${styles.label} ${SegmentedControlStyles.labels[appearance]} ${SegmentedControlStyles.sizes[size]} ${SegmentedControlStyles.colors[variant]}`,
        }}
      />
    </div>
  );
}
