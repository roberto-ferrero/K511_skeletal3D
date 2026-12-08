import {
  Select as MantineSelect,
  type SelectProps as MantineSelectProps,
} from "@mantine/core";
import type { HTMLAttributes } from "react";
import { Icon } from "@tmog/icons";
import {
  mergeWrapperRef,
  useFieldAlignedMenu,
} from "../../shared/fieldAlignedComboboxProps";
import styles from "./Select.module.css";

export type SelectVariant = "default" | "danger" | "positive";
export type SelectSize = "xs" | "sm" | "md" | "lg";
export type SelectType = "default" | "transparent";

export type SelectProps = Omit<
  MantineSelectProps,
  "size" | "variant" | "color" | "leftSection"
> &
  Omit<
    HTMLAttributes<HTMLInputElement>,
    keyof MantineSelectProps | "color" | "size"
  > & {
    variant?: SelectVariant;
    size?: SelectSize;
    selectType?: SelectType;
    icon?: string;
    /** Visually hide the label while keeping it in the accessibility tree. */
    hideLabel?: boolean;
  };

const SelectStyles = {
  root: "flex flex-col gap-xxs group w-full",
  label: "font-sans font-normal uppercase tracking-widest text-foreground/70",
  description: "font-sans text-sm text-foreground/70 order-3",
  error: "font-sans text-sm text-danger order-4",
  icon: "text-primary/40",
  wrapperBase:
    "flex items-center gap-xs rounded-lg order-2 my-0 border bg-ground/80 backdrop-blur-[10px] data-[disabled]:opacity-30",
  input:
    "flex-1 border-0 outline-0 !ps-0 !pe-0 h-auto min-h-auto font-sans not-italic text-foreground placeholder:text-primary/40 placeholder:not-italic disabled:bg-ghost disabled:opacity-100 bg-transparent",
  dropdown:
    "absolute data-[fixed]:fixed box-border bg-ground/80 backdrop-blur-[10px] border border-primary/30 rounded-lg",
  option:
    "flex w-full cursor-pointer items-center gap-xs rounded-md border-b border-white/5 px-1.5 py-2 text-left font-sans text-[12px] text-foreground truncate transition-colors hover:bg-white/[.04] hover:text-foreground data-[combobox-selected]:bg-white/[.04] data-[combobox-active]:bg-primary/15 data-[combobox-active]:text-foreground last:border-b-0",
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

export function Select({
  size = "md",
  variant = "default",
  selectType = "transparent",
  error,
  icon,
  rightSection = (
    <Icon name="chevron-down" className={`${SelectStyles.icon} h-3.5 w-3.5`} />
  ),
  hideLabel = false,
  readOnly,
  disabled,
  comboboxProps,
  wrapperProps,
  ...props
}: SelectProps) {
  const menu = useFieldAlignedMenu(".mantine-Select-wrapper");
  const activeVariant = error ? "danger" : variant;
  const isRestricted = disabled || readOnly;
  return (
    <div className={isRestricted ? "cursor-not-allowed" : undefined}>
      <MantineSelect
        variant="unstyled"
        unstyled
        error={error}
        readOnly={readOnly}
        disabled={disabled}
        leftSection={
          icon ? (
            <Icon
              name={icon}
              className={`${SelectStyles.icon} ${SelectStyles.sizes[size].icon}`}
            />
          ) : undefined
        }
        rightSection={rightSection}
        wrapperProps={
          {
            ...wrapperProps,
            ref: mergeWrapperRef(
              (wrapperProps as { ref?: typeof menu.ref } | undefined)?.ref,
              menu.ref,
            ),
          } as SelectProps["wrapperProps"]
        }
        classNames={{
          root: `${SelectStyles.root} ${styles.root} ${activeVariant}${isRestricted ? " pointer-events-none" : ""}`,
          label: `${SelectStyles.label} ${styles.label} ${SelectStyles.sizes[size].label}${hideLabel ? " sr-only" : ""}`,
          description: SelectStyles.description,
          error: SelectStyles.error,
          wrapper: `${styles.wrapper} ${SelectStyles.wrapperBase} ${SelectStyles.colors[activeVariant]} ${SelectStyles.sizes[size].wrapper}${selectType === "default" ? " !bg-background" : ""}`,
          input: `${SelectStyles.input} ${SelectStyles.sizes[size].input}`,
          section: "!relative !w-auto flex-shrink-0",
          dropdown: `${styles.dropdown} ${SelectStyles.dropdown}`,
          option: SelectStyles.option,
        }}
        {...props}
        comboboxProps={{
          ...menu.comboboxProps,
          ...comboboxProps,
        }}
      />
    </div>
  );
}
