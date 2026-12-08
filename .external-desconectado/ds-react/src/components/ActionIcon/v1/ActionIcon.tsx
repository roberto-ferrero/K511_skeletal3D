import {
  ActionIcon as MantineActionIcon,
  type ActionIconProps as MantineActionIconProps,
} from "@mantine/core";
import type { ButtonHTMLAttributes } from "react";
import { Icon } from "@tmog/icons";

export type ActionIconVariant = "default" | "primary" | "danger" | "positive";
export type ActionIconSize = "xs" | "sm" | "md" | "lg";
export type ActionIconButtonType = "default" | "button";
export type ActionIconAppearance = "default" | "module";
export type ActionIconRotate = 0 | 90 | 180 | 270;

export type ActionIconProps = Omit<
  MantineActionIconProps,
  "variant" | "color" | "gradient"
> &
  Omit<
    ButtonHTMLAttributes<HTMLButtonElement>,
    keyof MantineActionIconProps | "color" | "size"
  > & {
    variant?: ActionIconVariant;
    size?: ActionIconSize;
    buttonType?: ActionIconButtonType;
    appearance?: ActionIconAppearance;
    icon?: string;
    rotate?: ActionIconRotate;
  };

const holographicPrimary =
  "bg-primary/10 border-primary/70 text-primary shadow-[0_0_4px_color-mix(in_srgb,var(--color-primary)_25%,transparent)] hover:bg-primary/15 hover:border-primary hover:shadow-glow-primary active:bg-primary/20 active:border-primary focus-visible:border-primary-light focus-visible:shadow-glow-primary";

const ActionIconStyles = {
  root: "outline-0 border box-border cursor-pointer transition-[color,background-color,border-color,box-shadow,filter,transform] select-none disabled:cursor-not-allowed disabled:opacity-30 disabled:pointer-events-none inline-grid place-items-center leading-[0] !overflow-visible",
  slot: "contents",
  glyph: "block shrink-0 align-top",
  appearances: {
    default: "rounded-lg",
    module:
      "size-16 shrink-0 rounded-2xl hover:scale-105 active:scale-95 shadow-[0_0_0_1px_color-mix(in_srgb,currentColor_10%,transparent),0_0_18px_-6px_color-mix(in_srgb,currentColor_65%,transparent)]",
  },
  moduleIcon: "w-6 h-6",
  sizes: {
    xs: { root: "p-xxs", icon: "w-3 h-3" },
    sm: { root: "p-xs", icon: "w-4 h-4" },
    md: { root: "p-sm", icon: "w-5 h-5" },
    lg: {
      root: "h-auto min-h-auto w-auto min-w-auto py-xs px-sm",
      icon: "w-6 h-6",
    },
  },
  buttonTypes: {
    button: "",
    default: "!border-transparent !shadow-none",
  },
  colors: {
    default:
      "bg-transparent border-input-fg text-input-fg hover:bg-foreground/10 hover:border-foreground/65 active:bg-foreground/15 focus-visible:border-foreground/70",
    primary: holographicPrimary,
    danger:
      "bg-danger/10 border-danger/60 text-danger shadow-[0_0_4px_color-mix(in_srgb,var(--color-danger)_25%,transparent)] hover:bg-danger/15 hover:border-danger hover:shadow-glow-danger active:bg-danger/20 active:border-danger focus-visible:border-danger-light focus-visible:shadow-glow-danger",
    positive:
      "bg-positive/10 border-positive/70 text-positive shadow-[0_0_4px_color-mix(in_srgb,var(--color-positive)_25%,transparent)] hover:bg-positive/15 hover:border-positive hover:shadow-glow-positive active:bg-positive/20 active:border-positive focus-visible:border-positive-light focus-visible:shadow-glow-positive",
  },
  iconGlow: {
    default: "",
    primary:
      "group-hover/ai:drop-shadow-glow-primary group-focus-within/ai:drop-shadow-glow-primary group-[&:focus-within:hover]/ai:drop-shadow-glow-primary",
    danger:
      "group-hover/ai:drop-shadow-glow-danger group-focus-within/ai:drop-shadow-glow-danger group-[&:focus-within:hover]/ai:drop-shadow-glow-danger",
    positive:
      "group-hover/ai:drop-shadow-glow-positive group-focus-within/ai:drop-shadow-glow-positive group-[&:focus-within:hover]/ai:drop-shadow-glow-positive",
  },
  rotate: {
    0: "",
    90: "rotate-90",
    180: "rotate-180",
    270: "rotate-270",
  },
};

export function ActionIcon({
  variant = "primary",
  size = "md",
  buttonType = "default",
  appearance = "default",
  disabled,
  icon,
  rotate = 0,
  ...props
}: ActionIconProps) {
  const isModule = appearance === "module";
  const { root: sizeRoot, icon: sizeIcon } = ActionIconStyles.sizes[size];
  const iconSize = isModule ? ActionIconStyles.moduleIcon : sizeIcon;
  const resolvedButtonType = isModule ? "button" : buttonType;
  const iconGlow =
    resolvedButtonType === "default" ? ActionIconStyles.iconGlow[variant] : "";
  const rotateClass = ActionIconStyles.rotate[rotate];

  return (
    <span className={`group/ai ${variant}`}>
      <MantineActionIcon
        {...props}
        variant="unstyled"
        unstyled
        disabled={disabled}
        data-appearance={appearance}
        classNames={{
          root: [
            ActionIconStyles.root,
            isModule ? "" : sizeRoot,
            ActionIconStyles.appearances[appearance],
            ActionIconStyles.colors[variant],
            ActionIconStyles.buttonTypes[resolvedButtonType],
          ]
            .filter(Boolean)
            .join(" "),
          icon: ActionIconStyles.slot,
        }}
      >
        {icon && (
          <Icon
            name={icon}
            className={`${ActionIconStyles.glyph} ${iconSize} text-inherit${iconGlow ? ` ${iconGlow}` : ""}${rotateClass ? ` ${rotateClass}` : ""}`}
          />
        )}
      </MantineActionIcon>
    </span>
  );
}
