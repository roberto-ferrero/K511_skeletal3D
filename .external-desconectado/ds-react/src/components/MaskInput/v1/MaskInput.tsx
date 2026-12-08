import {
  InputBase as MantineInputBase,
  type InputBaseProps as MantineInputBaseProps,
} from "@mantine/core";
import { IMaskInput, type IMaskInputProps } from "react-imask";
import { Icon } from "@tmog/icons";
import styles from "./MaskInput.module.css";

export type MaskInputVariant = "default" | "danger" | "positive";
export type MaskInputSize = "xs" | "sm" | "md" | "lg";
export type MaskInputType = "default" | "transparent";

type IMaskProps = IMaskInputProps<HTMLInputElement>;

export type MaskInputProps = Omit<
  MantineInputBaseProps,
  "size" | "variant" | "color" | "component" | "leftSection"
> &
  Pick<IMaskProps, "mask" | "onAccept" | "onComplete" | "unmask" | "value"> & {
    variant?: MaskInputVariant;
    size?: MaskInputSize;
    maskInputType?: MaskInputType;
    icon?: string;
  };

const MaskInputStyles = {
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

export function MaskInput({
  size = "md",
  variant = "default",
  maskInputType = "transparent",
  error,
  icon,
  disabled,
  ...props
}: MaskInputProps) {
  const activeVariant = error ? "danger" : variant;
  const isRestricted = Boolean(disabled);
  return (
    <div className={isRestricted ? "cursor-not-allowed" : undefined}>
      <MantineInputBase
        // eslint-disable-next-line @typescript-eslint/no-explicit-any
        component={IMaskInput as any}
        variant="unstyled"
        unstyled
        error={error}
        disabled={disabled}
        leftSection={
          icon ? (
            <Icon
              name={icon}
              className={`${MaskInputStyles.icon} ${MaskInputStyles.sizes[size].icon}`}
            />
          ) : undefined
        }
        classNames={{
          root: `${MaskInputStyles.root} ${styles.root} ${activeVariant}${isRestricted ? " pointer-events-none" : ""}`,
          label: `${MaskInputStyles.label} ${styles.label} ${MaskInputStyles.sizes[size].label}`,
          description: MaskInputStyles.description,
          error: MaskInputStyles.error,
          input: `${MaskInputStyles.input} ${MaskInputStyles.sizes[size].input}`,
          wrapper: `${MaskInputStyles.wrapperBase} ${MaskInputStyles.colors[activeVariant]} ${MaskInputStyles.sizes[size].wrapper}${maskInputType === "default" ? " !bg-background" : ""}`,
          section: "!relative !w-auto flex-shrink-0",
        }}
        // eslint-disable-next-line @typescript-eslint/no-explicit-any
        {...(props as any)}
      />
    </div>
  );
}
