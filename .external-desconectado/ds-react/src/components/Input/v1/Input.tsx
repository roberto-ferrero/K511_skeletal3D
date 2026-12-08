import {
  TextInput as MantineTextInput,
  type TextInputProps as MantineTextInputProps,
} from "@mantine/core";
import type { InputHTMLAttributes } from "react";
import { Icon } from "@tmog/icons";
import styles from "./Input.module.css";

export type InputVariant = "default" | "danger" | "positive";
export type InputSize = "xs" | "sm" | "md" | "lg";
export type InputType = "default" | "transparent";

export type InputProps = Omit<
  MantineTextInputProps,
  "size" | "variant" | "color" | "leftSection"
> &
  Omit<
    InputHTMLAttributes<HTMLInputElement>,
    keyof MantineTextInputProps | "color" | "size"
  > & {
    variant?: InputVariant;
    size?: InputSize;
    inputType?: InputType;
    icon?: string;
    /** Visually hide the label while keeping it in the accessibility tree. */
    hideLabel?: boolean;
  };

const InputStyles = {
  root: "flex flex-col gap-xxs group",
  input:
    "flex-1 border-0 outline-0 !ps-0 !pe-0 h-auto min-h-auto font-sans not-italic text-foreground placeholder:text-primary/40 placeholder:not-italic disabled:bg-ghost disabled:opacity-100",
  label: "font-sans font-normal uppercase tracking-widest text-foreground/70",
  description: "font-sans text-sm text-foreground/70 order-3",
  error: "font-sans text-sm text-danger order-4",
  icon: "text-primary/40",
  wrapperBase:
    "flex items-center gap-xs rounded-lg order-2 my-0 border bg-ground/80 backdrop-blur-[10px] data-[disabled]:opacity-30",
  sizes: {
    xs: {
      label: "text-xs pb-xxs",
      input: "text-sm leading-md",
      wrapper: "px-xs py-xxs",
      icon: "w-4 h-4",
    },
    sm: {
      label: "text-xs pb-xxs",
      input: "text-sm leading-lg",
      wrapper: "px-sm py-xxs",
      icon: "w-4 h-4",
    },
    md: {
      label: "text-sm pb-xxs",
      input: "text-sm leading-xl",
      wrapper: "px-sm py-xs",
      icon: "w-5 h-5",
    },
    lg: {
      label: "text-sm pb-xs",
      input: "text-md leading-xl",
      wrapper: "px-md py-sm",
      icon: "w-5 h-5",
    },
  },
  colors: {
    default: "border-primary/30 focus-within:border-primary",
    danger: "border-danger/75 shadow-glow-danger",
    positive: "border-positive/70 focus-within:border-positive",
  },
};

export function Input({
  size = "md",
  variant = "default",
  inputType = "transparent",
  error,
  placeholder,
  icon,
  readOnly,
  disabled,
  hideLabel = false,
  ...props
}: InputProps) {
  const activeVariant = error ? "danger" : variant;
  const isRestricted = disabled || readOnly;
  return (
    <div className={isRestricted ? "cursor-not-allowed" : undefined}>
      <MantineTextInput
        variant="unstyled"
        error={error}
        readOnly={readOnly}
        disabled={disabled}
        leftSection={
          icon ? (
            <Icon
              name={icon}
              className={`${InputStyles.icon} ${InputStyles.sizes[size].icon}`}
            />
          ) : undefined
        }
        classNames={{
          root: `${InputStyles.root} ${styles.root} ${activeVariant}${isRestricted ? " pointer-events-none" : ""}`,
          label: `${InputStyles.label} ${styles.label} ${InputStyles.sizes[size].label}${hideLabel ? " sr-only" : ""}`,
          description: InputStyles.description,
          error: InputStyles.error,
          input: `${InputStyles.input} ${InputStyles.sizes[size].input}`,
          wrapper: `${InputStyles.wrapperBase} ${InputStyles.colors[activeVariant]} ${InputStyles.sizes[size].wrapper}${inputType === "default" ? " !bg-background" : ""}`,
          section: "!relative !w-auto flex-shrink-0",
        }}
        placeholder={placeholder}
        {...props}
      />
    </div>
  );
}
