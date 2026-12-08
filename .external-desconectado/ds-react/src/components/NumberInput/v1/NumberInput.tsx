import {
  NumberInput as MantineNumberInput,
  type NumberInputProps as MantineNumberInputProps,
} from "@mantine/core";
import type { InputHTMLAttributes } from "react";
import { Icon } from "@tmog/icons";
import { ActionIcon } from "../../ActionIcon/v1";
import styles from "./NumberInput.module.css";

export type NumberInputVariant = "default" | "danger" | "positive";
export type NumberInputSize = "xs" | "sm" | "md" | "lg";
export type NumberInputType = "default" | "transparent";

export type NumberInputProps = Omit<
  MantineNumberInputProps,
  "size" | "variant" | "color" | "leftSection"
> &
  Omit<
    InputHTMLAttributes<HTMLInputElement>,
    keyof MantineNumberInputProps | "color" | "size"
  > & {
    variant?: NumberInputVariant;
    size?: NumberInputSize;
    numberInputType?: NumberInputType;
    icon?: string;
    /** Visually hide the label while keeping it in the accessibility tree. */
    hideLabel?: boolean;
    /**
     * Whether this field currently holds a value the consumer considers a
     * departure from its "clean" one (a page default, a seed value, an
     * untouched state — this component has no opinion on which). When true
     * and `onReset` is given, a clear button is rendered in the field's
     * `rightSection`, ahead of any `rightSection` the consumer passed.
     */
    isTouched?: boolean;
    /** Invoked by the clear button — see `isTouched`. */
    onReset?: () => void;
    /** Accessible name/tooltip for the clear button. @default "Clear" */
    clearLabel?: string;
  };

const NumberInputStyles = {
  root: "flex flex-col gap-xxs group",
  input:
    "flex-1 min-w-0 border-0 outline-0 !ps-0 !pe-0 h-auto min-h-auto font-sans not-italic text-foreground placeholder:text-primary/40 placeholder:not-italic disabled:bg-ghost disabled:opacity-100",
  label: "font-sans font-normal uppercase tracking-widest text-foreground/70",
  description: "font-sans text-sm text-foreground/70 order-3",
  error: "font-sans text-sm text-danger order-4",
  icon: "text-primary/40",
  controls: "flex flex-col justify-center items-center shrink-0 bg-transparent",
  control:
    "inline-flex items-center justify-center !h-4 !w-4 !min-h-4 !min-w-4 border-0 p-0 outline-0 bg-transparent text-primary hover:bg-primary/15 hover:text-foreground [&_svg]:!w-4 [&_svg]:!h-4 [&_svg]:block [&_svg]:shrink-0 [&_svg]:fill-current",
  wrapperBase:
    "flex items-center flex-nowrap gap-xs rounded-lg order-2 my-0 border bg-ground/80 backdrop-blur-[10px] data-[disabled]:opacity-30",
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

export function NumberInput({
  size = "md",
  variant = "default",
  numberInputType = "transparent",
  hideControls = false,
  error,
  icon,
  hideLabel = false,
  isTouched = false,
  onReset,
  clearLabel = "Clear",
  rightSection,
  readOnly,
  disabled,
  placeholder,
  ...props
}: NumberInputProps) {
  const activeVariant = error ? "danger" : variant;
  const isRestricted = disabled || readOnly;
  // The clear button never *replaces* a consumer's own `rightSection` (a
  // unit suffix like "px", most commonly) — both share the slot, clear
  // first, so a field's unit stays readable while it's clearable.
  const clearButton =
    isTouched && onReset ? (
      <ActionIcon
        variant="default"
        buttonType="default"
        size="xs"
        icon="x"
        aria-label={clearLabel}
        title={clearLabel}
        onClick={onReset}
      />
    ) : null;
  const resolvedRightSection =
    clearButton && rightSection !== undefined ? (
      <span className="inline-flex items-center gap-xxs">
        {clearButton}
        {rightSection}
      </span>
    ) : (
      (clearButton ?? rightSection)
    );
  return (
    <div className={isRestricted ? "cursor-not-allowed" : undefined}>
      <MantineNumberInput
        variant="unstyled"
        unstyled
        error={error}
        readOnly={readOnly}
        disabled={disabled}
        hideControls={hideControls}
        rightSection={resolvedRightSection}
        leftSection={
          icon ? (
            <Icon
              name={icon}
              className={`${NumberInputStyles.icon} ${NumberInputStyles.sizes[size].icon}`}
            />
          ) : undefined
        }
        classNames={{
          root: `${NumberInputStyles.root} ${styles.root} ${activeVariant}${isRestricted ? " pointer-events-none" : ""}`,
          label: `${NumberInputStyles.label} ${styles.label} ${NumberInputStyles.sizes[size].label}${hideLabel ? " sr-only" : ""}`,
          description: NumberInputStyles.description,
          error: NumberInputStyles.error,
          input: `${NumberInputStyles.input} ${NumberInputStyles.sizes[size].input}`,
          wrapper: `${NumberInputStyles.wrapperBase} ${NumberInputStyles.colors[activeVariant]} ${NumberInputStyles.sizes[size].wrapper}${numberInputType === "default" ? " !bg-background" : ""}`,
          controls: `${NumberInputStyles.controls} ${styles.controls}`,
          control: `${NumberInputStyles.control} ${styles.control}`,
          section:
            "!relative !w-auto !min-w-4 flex-shrink-0 inline-flex items-center justify-center leading-[0]",
        }}
        placeholder={placeholder}
        {...props}
      />
    </div>
  );
}
