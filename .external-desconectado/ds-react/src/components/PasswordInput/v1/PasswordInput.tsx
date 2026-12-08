import {
  PasswordInput as MantinePasswordInput,
  type PasswordInputProps as MantinePasswordInputProps,
} from "@mantine/core";
import type { InputHTMLAttributes } from "react";
import { Icon } from "@tmog/icons";
import styles from "./PasswordInput.module.css";

export type PasswordInputVariant = "default" | "danger" | "positive";
export type PasswordInputSize = "xs" | "sm" | "md" | "lg";
export type PasswordInputType = "default" | "transparent";

export type PasswordInputProps = Omit<
  MantinePasswordInputProps,
  "size" | "variant" | "color" | "leftSection"
> &
  Omit<
    InputHTMLAttributes<HTMLInputElement>,
    keyof MantinePasswordInputProps | "color" | "size"
  > & {
    variant?: PasswordInputVariant;
    size?: PasswordInputSize;
    passwordInputType?: PasswordInputType;
    icon?: string;
  };

const PasswordInputStyles = {
  root: "flex flex-col gap-xxs group",
  innerInput:
    "w-full min-w-0 border-0 outline-0 !ps-0 !pe-0 h-auto min-h-auto font-sans not-italic text-foreground placeholder:text-primary/40 placeholder:not-italic disabled:bg-ghost disabled:opacity-100",
  label: "font-sans font-normal uppercase tracking-widest text-foreground/70",
  description: "font-sans text-sm text-foreground/70 order-3",
  error: "font-sans text-sm text-danger order-4",
  icon: "text-primary/40",
  visibilityToggle:
    "!h-5 !w-5 !min-h-5 !min-w-5 shrink-0 p-0 border-0 outline-0 rounded-lg bg-transparent text-primary hover:bg-primary/15 hover:text-primary active:bg-primary/20 inline-flex items-center justify-center leading-[0]",
  visibilityIcon: "block h-5 w-5 shrink-0",
  wrapperBase:
    "flex items-center gap-xs rounded-lg order-2 my-0 border bg-ground/80 backdrop-blur-[10px] data-[disabled]:opacity-30",
  input: "flex-1 border-0 outline-0 h-auto min-h-auto",
  sizes: {
    xs: {
      label: "text-xs pb-xxs",
      innerInput: "text-sm leading-md",
      wrapper: "px-xs py-xxs",
      icon: "w-4 h-4",
    },
    sm: {
      label: "text-xs pb-xxs",
      innerInput: "text-sm leading-lg",
      wrapper: "px-sm py-xxs",
      icon: "w-4 h-4",
    },
    md: {
      label: "text-sm pb-xxs",
      innerInput: "text-sm leading-xl",
      wrapper: "px-sm py-xs",
      icon: "w-5 h-5",
    },
    lg: {
      label: "text-sm pb-xs",
      innerInput: "text-md leading-xl",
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

function PasswordVisibilityToggleIcon({ reveal }: { reveal: boolean }) {
  return (
    <Icon
      name={reveal ? "eye-off" : "eye"}
      className={PasswordInputStyles.visibilityIcon}
    />
  );
}

export function PasswordInput({
  size = "md",
  variant = "default",
  passwordInputType = "transparent",
  error,
  placeholder = "********",
  icon,
  readOnly,
  disabled,
  visibilityToggleIcon = PasswordVisibilityToggleIcon,
  ...props
}: PasswordInputProps) {
  const activeVariant = error ? "danger" : variant;
  const isRestricted = disabled || readOnly;
  return (
    <div className={isRestricted ? "cursor-not-allowed" : undefined}>
      <MantinePasswordInput
        variant="unstyled"
        unstyled
        error={error}
        readOnly={readOnly}
        disabled={disabled}
        placeholder={placeholder}
        visibilityToggleIcon={visibilityToggleIcon}
        leftSection={
          icon ? (
            <Icon
              name={icon}
              className={`${PasswordInputStyles.icon} ${PasswordInputStyles.sizes[size].icon}`}
            />
          ) : undefined
        }
        classNames={{
          root: `${PasswordInputStyles.root} ${styles.root} ${activeVariant}${isRestricted ? " pointer-events-none" : ""}`,
          label: `${PasswordInputStyles.label} ${styles.label} ${PasswordInputStyles.sizes[size].label}`,
          description: PasswordInputStyles.description,
          error: PasswordInputStyles.error,
          input: `${PasswordInputStyles.input} min-w-0 w-full`,
          innerInput: `${PasswordInputStyles.innerInput} ${PasswordInputStyles.sizes[size].innerInput}`,
          wrapper: `${PasswordInputStyles.wrapperBase} ${PasswordInputStyles.colors[activeVariant]} ${PasswordInputStyles.sizes[size].wrapper}${passwordInputType === "default" ? " !bg-background" : ""}`,
          visibilityToggle: PasswordInputStyles.visibilityToggle,
          section:
            "!relative !w-auto !min-w-5 flex-shrink-0 inline-flex items-center justify-center leading-[0]",
        }}
        {...props}
      />
    </div>
  );
}
