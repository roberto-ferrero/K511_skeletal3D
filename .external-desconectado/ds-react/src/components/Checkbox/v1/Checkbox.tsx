import {
  Checkbox as MantineCheckbox,
  Flex,
  type CheckboxProps as MantineCheckboxProps,
} from "@mantine/core";
import type { CSSProperties, InputHTMLAttributes } from "react";
import { Icon } from "@tmog/icons";
import styles from "./Checkbox.module.css";

export type CheckboxSize = "sm" | "md";
export type CheckboxVariant = "default" | "danger" | "positive";
export type CheckboxType = "default" | "transparent";

export type CheckboxProps = Omit<
  MantineCheckboxProps,
  "size" | "variant" | "color" | "icon"
> &
  Omit<
    InputHTMLAttributes<HTMLInputElement>,
    keyof MantineCheckboxProps | "color" | "size"
  > & {
    size?: CheckboxSize;
    variant?: CheckboxVariant;
    checkboxType?: CheckboxType;
    inputPosition?: "left" | "right";
    icon?: string;
  };

const CheckboxStyles = {
  root: "group data-[disabled]:pointer-events-none",
  body: "flex items-center gap-sm",
  label:
    "px-0 mb-0 font-mono text-2xs uppercase tracking-ultra text-foreground/70 not-italic leading-none",
  description:
    "font-sans text-foreground opacity-60 leading-lg p-0 mt-0 italic",
  error: "font-sans text-danger leading-lg m-0 p-0 italic",
  input: "outline-none bg-transparent border-0",
  inner: "rounded-sm !shrink-0 border group-has-[:disabled]:opacity-30",
  labelWrapper: "px-0 gap-xxs",
  sizes: {
    sm: { box: "1rem" },
    md: { box: "1.25rem" },
  },
  colors: {
    default:
      "border-primary/15 has-[:checked]:border-primary has-[:checked]:bg-primary/10 has-[:indeterminate]:border-primary has-[:indeterminate]:bg-primary/10 group-hover:border-primary-light group-focus-within:border-primary-light",
    danger:
      "border-danger/40 has-[:checked]:border-danger has-[:checked]:bg-danger/10 has-[:indeterminate]:border-danger has-[:indeterminate]:bg-danger/10 group-hover:border-danger-light group-focus-within:border-danger-light",
    positive:
      "border-positive/40 has-[:checked]:border-positive has-[:checked]:bg-positive/10 has-[:indeterminate]:border-positive has-[:indeterminate]:bg-positive/10 group-hover:border-positive-light group-focus-within:border-positive-light",
  },
};

export function Checkbox({
  size: sizeProp = "md",
  variant = "default",
  checkboxType = "transparent",
  inputPosition,
  error,
  required,
  label,
  icon,
  style,
  ...props
}: CheckboxProps) {
  const size: CheckboxSize = sizeProp in CheckboxStyles.sizes ? sizeProp : "md";
  const activeVariant = error ? "danger" : variant;
  const displayLabel =
    required && label ? (
      <>
        {label}
        <span aria-hidden className="text-danger">
          {" "}
          *
        </span>
      </>
    ) : (
      label
    );
  const labelWithIcon = icon ? (
    <Flex align="flex-start" gap="xs">
      <Icon
        name={icon}
        className={`${size === "sm" ? "w-4 h-4" : "w-5 h-5"} shrink-0`}
      />
      {displayLabel}
    </Flex>
  ) : (
    displayLabel
  );
  return (
    <MantineCheckbox
      variant="unstyled"
      error={error}
      required={required}
      label={labelWithIcon}
      style={
        {
          "--checkbox-size": CheckboxStyles.sizes[size].box,
          ...style,
        } as CSSProperties & Record<string, string>
      }
      classNames={{
        root: `${styles.root} ${CheckboxStyles.root} ${activeVariant}`,
        body: CheckboxStyles.body,
        label: CheckboxStyles.label,
        labelWrapper: `${CheckboxStyles.labelWrapper}${inputPosition === "right" ? " !order-1" : ""}`,
        description: CheckboxStyles.description,
        error: CheckboxStyles.error,
        inner: `${styles.inner} ${CheckboxStyles.inner} ${CheckboxStyles.colors[activeVariant]}${checkboxType === "default" ? " bg-background" : ""}${inputPosition === "right" ? " !order-2" : ""}`,
        input: CheckboxStyles.input,
        icon: styles.icon,
      }}
      {...props}
    />
  );
}
