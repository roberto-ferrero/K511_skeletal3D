import {
  Radio as MantineRadio,
  Flex,
  type RadioProps as MantineRadioProps,
} from "@mantine/core";
import type { CSSProperties, InputHTMLAttributes } from "react";
import { Icon } from "@tmog/icons";
import styles from "./Radio.module.css";

export type RadioVariant = "default" | "danger" | "positive";
export type RadioSize = "sm" | "md";

export type RadioProps = Omit<
  MantineRadioProps,
  "size" | "variant" | "color" | "icon"
> &
  Omit<
    InputHTMLAttributes<HTMLInputElement>,
    keyof MantineRadioProps | "color" | "size"
  > & {
    variant?: RadioVariant;
    size?: RadioSize;
    inputPosition?: "left" | "right";
    icon?: string;
  };

const RadioStyles = {
  root: "group data-[disabled]:pointer-events-none",
  body: "flex items-center gap-sm",
  label: "px-0 font-mono not-italic leading-none",
  description:
    "font-sans text-foreground opacity-60 leading-lg p-0 mt-0 italic",
  error: "font-sans text-danger leading-lg m-0 p-0 italic",
  inner: "rounded-full !shrink-0 border group-has-[:disabled]:opacity-30",
  radio: "bg-transparent border-0",
  labelWrapper: "px-0 gap-xxs",
  sizes: {
    sm: { label: "text-xs", box: "1rem" },
    md: { label: "text-sm", box: "1.25rem" },
  },
  colors: {
    default:
      "border-primary/15 has-[:checked]:border-primary has-[:checked]:bg-primary/10 group-hover:border-primary-light group-focus-within:border-primary-light",
    danger:
      "border-danger/40 has-[:checked]:border-danger has-[:checked]:bg-danger/10 group-hover:border-danger-light group-focus-within:border-danger-light",
    positive:
      "border-positive/40 has-[:checked]:border-positive has-[:checked]:bg-positive/10 group-hover:border-positive-light group-focus-within:border-positive-light",
  },
  labels: {
    default:
      "text-primary/70 group-has-[:checked]:text-primary group-hover:text-primary-light group-focus-within:text-primary-light",
    danger:
      "text-danger/70 group-has-[:checked]:text-danger group-hover:text-danger-light group-focus-within:text-danger-light",
    positive:
      "text-positive/70 group-has-[:checked]:text-positive group-hover:text-positive-light group-focus-within:text-positive-light",
  },
};

export function Radio({
  size: sizeProp = "md",
  variant = "default",
  inputPosition,
  error,
  required,
  label,
  icon,
  style,
  ...props
}: RadioProps) {
  const size: RadioSize = sizeProp in RadioStyles.sizes ? sizeProp : "md";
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
    <MantineRadio
      {...props}
      variant="unstyled"
      unstyled
      error={error}
      required={required}
      label={labelWithIcon}
      style={
        {
          "--radio-size": RadioStyles.sizes[size].box,
          ...style,
        } as CSSProperties & Record<string, string>
      }
      classNames={{
        root: `${styles.root} ${RadioStyles.root} ${activeVariant}`,
        body: RadioStyles.body,
        label: `${RadioStyles.label} ${RadioStyles.sizes[size].label} ${RadioStyles.labels[activeVariant]}`,
        labelWrapper: `${RadioStyles.labelWrapper}${inputPosition === "right" ? " !order-1" : ""}`,
        description: RadioStyles.description,
        error: RadioStyles.error,
        inner: `${styles.inner} ${RadioStyles.inner} ${RadioStyles.colors[activeVariant]}${inputPosition === "right" ? " !order-2" : ""}`,
        radio: `${styles.radio} ${RadioStyles.radio}`,
        icon: styles.icon,
      }}
    />
  );
}

export const RadioGroup = MantineRadio.Group;
