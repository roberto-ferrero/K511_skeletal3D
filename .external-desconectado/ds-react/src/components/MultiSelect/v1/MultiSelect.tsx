import {
  MultiSelect as MantineMultiSelect,
  type MultiSelectProps as MantineMultiSelectProps,
} from "@mantine/core";
import type { HTMLAttributes } from "react";
import { Icon } from "@tmog/icons";
import {
  mergeWrapperRef,
  useFieldAlignedMenu,
} from "../../shared/fieldAlignedComboboxProps";
import styles from "./MultiSelect.module.css";

export type MultiSelectVariant = "default" | "danger" | "positive";
export type MultiSelectSize = "xs" | "sm" | "md" | "lg";
export type MultiSelectType = "default" | "transparent";

export type MultiSelectProps = Omit<
  MantineMultiSelectProps,
  "size" | "variant" | "color" | "leftSection" | "rightSection"
> &
  Omit<
    HTMLAttributes<HTMLInputElement>,
    keyof MantineMultiSelectProps | "color" | "size"
  > & {
    variant?: MultiSelectVariant;
    size?: MultiSelectSize;
    multiSelectType?: MultiSelectType;
    icon?: string;
  };

const MultiSelectStyles = {
  root: "flex flex-col gap-xxs group",
  label: "font-sans font-normal uppercase tracking-widest text-foreground/70",
  description: "font-sans text-sm text-foreground/70 order-3",
  error: "font-sans text-sm text-danger order-4",
  icon: "text-primary/40",
  wrapperBase:
    "flex items-center gap-xs rounded-lg order-2 my-0 border bg-ground/80 backdrop-blur-[10px] data-[disabled]:opacity-30",
  input:
    "flex-1 border-0 outline-0 !ps-0 !pe-0 p-0 !h-auto min-h-auto font-sans not-italic text-foreground placeholder:text-primary/40 placeholder:not-italic disabled:bg-ghost disabled:opacity-100 bg-transparent",
  inputField:
    "font-sans not-italic text-foreground placeholder:text-primary/40 placeholder:not-italic outline-0 border-0 bg-transparent",
  dropdown:
    "absolute data-[fixed]:fixed box-border bg-ground/80 backdrop-blur-[10px] border border-primary/30 rounded-lg",
  option:
    "flex w-full cursor-pointer items-center rounded-md border-b border-white/5 px-1.5 py-2 text-left font-sans text-[12px] text-foreground truncate transition-colors hover:bg-white/[.04] hover:text-foreground data-[combobox-selected]:bg-white/[.04] data-[combobox-active]:bg-primary/15 data-[combobox-active]:text-foreground last:border-b-0",
  pill: "inline-flex items-center border border-primary/30 rounded-sm pl-xxs py-0 pr-0 h-auto leading-none font-sans not-italic text-xs text-foreground bg-primary/15 [&_.mantine-Pill-remove]:inline-flex [&_.mantine-Pill-remove]:items-center [&_.mantine-Pill-remove]:justify-center [&_.mantine-Pill-remove]:p-0 [&_.mantine-Pill-remove]:leading-none [&_svg]:block",
  pillsList: "flex-1 flex flex-wrap gap-xs !p-0 m-0",
  sizes: {
    xs: {
      label: "text-xs pb-xxs",
      input: "text-sm leading-md",
      wrapper: "px-xs py-xxs",
      pill: "!h-4",
      icon: "w-4 h-4",
      field: "text-sm !leading-md",
    },
    sm: {
      label: "text-xs pb-xxs",
      input: "text-sm leading-lg",
      wrapper: "px-sm py-xxs",
      pill: "!h-5",
      icon: "w-4 h-4",
      field: "text-sm leading-lg",
    },
    md: {
      label: "text-sm pb-xxs",
      input: "text-sm leading-xl",
      wrapper: "px-sm py-xs",
      pill: "",
      icon: "w-5 h-5",
      field: "text-sm leading-xl",
    },
    lg: {
      label: "text-sm pb-xs",
      input: "text-md leading-xl",
      wrapper: "px-md py-sm",
      pill: "",
      icon: "w-5 h-5",
      field: "text-md leading-xl",
    },
  },
  colors: {
    default: "border-primary/30 focus-within:border-primary",
    danger: "border-danger/75 shadow-glow-danger",
    positive: "border-positive/70 focus-within:border-positive",
  },
};

export function MultiSelect({
  size = "md",
  variant = "default",
  multiSelectType = "transparent",
  error,
  icon,
  readOnly,
  disabled,
  comboboxProps,
  wrapperProps,
  ...props
}: MultiSelectProps) {
  const menu = useFieldAlignedMenu(".mantine-MultiSelect-wrapper");
  const activeVariant = error ? "danger" : variant;
  const isRestricted = disabled || readOnly;
  return (
    <div className={isRestricted ? "cursor-not-allowed" : undefined}>
      <MantineMultiSelect
        variant="unstyled"
        unstyled
        error={error}
        readOnly={readOnly}
        disabled={disabled}
        {...props}
        wrapperProps={
          {
            ...wrapperProps,
            ref: mergeWrapperRef(
              (wrapperProps as { ref?: typeof menu.ref } | undefined)?.ref,
              menu.ref,
            ),
          } as MultiSelectProps["wrapperProps"]
        }
        comboboxProps={{
          ...menu.comboboxProps,
          ...comboboxProps,
        }}
        leftSection={
          icon ? (
            <Icon
              name={icon}
              className={`${MultiSelectStyles.icon} ${MultiSelectStyles.sizes[size].icon}`}
            />
          ) : undefined
        }
        rightSection={
          <Icon
            name="chevron-down"
            className={`${MultiSelectStyles.icon} h-3.5 w-3.5`}
          />
        }
        classNames={{
          root: `${MultiSelectStyles.root} ${styles.root} ${activeVariant}${isRestricted ? " pointer-events-none" : ""}`,
          label: `${MultiSelectStyles.label} ${styles.label} ${MultiSelectStyles.sizes[size].label}`,
          description: MultiSelectStyles.description,
          error: MultiSelectStyles.error,
          wrapper: `${styles.wrapper} ${MultiSelectStyles.wrapperBase} ${MultiSelectStyles.colors[activeVariant]} ${MultiSelectStyles.sizes[size].wrapper}${multiSelectType === "default" ? " !bg-background" : ""}`,
          input: `${MultiSelectStyles.input} ${MultiSelectStyles.sizes[size].input}`,
          inputField: `${MultiSelectStyles.inputField} ${MultiSelectStyles.sizes[size].field}`,
          section: "!relative !w-auto flex-shrink-0",
          dropdown: `${styles.dropdown} ${MultiSelectStyles.dropdown}`,
          option: MultiSelectStyles.option,
          pill: `${styles.pill} ${MultiSelectStyles.pill} ${MultiSelectStyles.sizes[size].pill}`,
          pillsList: MultiSelectStyles.pillsList,
        }}
      />
    </div>
  );
}
