import {
  ActionIcon,
  ColorInput as MantineColorInput,
  type ColorInputProps as MantineColorInputProps,
  convertHsvaTo,
  parseColor,
} from "@mantine/core";
import { useEyeDropper } from "@mantine/hooks";
import { useRef, type InputHTMLAttributes, type KeyboardEvent } from "react";
import { Icon } from "@tmog/icons";
import styles from "./ColorInput.module.css";

export type ColorInputVariant = "default" | "danger" | "positive";
export type ColorInputSize = "xs" | "sm" | "md" | "lg";
export type ColorInputType = "default" | "transparent";

export type ColorInputProps = Omit<
  MantineColorInputProps,
  "size" | "variant" | "color" | "leftSection" | "eyeDropperIcon"
> &
  Omit<
    InputHTMLAttributes<HTMLInputElement>,
    keyof MantineColorInputProps | "color" | "size"
  > & {
    variant?: ColorInputVariant;
    size?: ColorInputSize;
    colorInputType?: ColorInputType;
  };

const ColorInputStyles = {
  root: "@container flex flex-col gap-xxs group",
  input:
    "flex-1 min-w-0 border-0 outline-0 !ps-0 !pe-0 pr-0 h-auto min-h-auto font-sans not-italic text-foreground placeholder:text-primary/40 placeholder:not-italic disabled:bg-ghost disabled:opacity-100",
  label: "font-sans font-normal uppercase tracking-widest text-foreground/70",
  description: "font-sans text-sm text-foreground/70 order-3",
  error: "font-sans text-sm text-danger order-4",
  icon: "text-primary/40",
  // Mantine sizes the swatch/button itself via its own CSS vars (--cs-size,
  // --ai-size), pinned to Mantine's internal default ("sm") since we never
  // forward our own size to MantineColorInput (same as Input/PasswordInput).
  // Both rules also set min-width/min-height off the same var, which clamps
  // the box back up regardless of an !important width/height — so min-w/
  // min-h need the same !important override, not just w/h.
  colorPreview: "!rounded-sm border-0 cursor-pointer",
  eyeDropperButton:
    "!h-5 !w-5 !min-h-5 !min-w-5 inline-flex items-center justify-center bg-transparent hover:bg-transparent border-0 p-0 outline-0 leading-[0] [&_svg]:block [&_svg]:w-5 [&_svg]:h-5 text-primary",
  dropdown: "!bg-background p-2 min-w-[200px]",
  // Mantine's ColorInput reuses the "wrapper" styles-key for both the real
  // input field wrapper AND its internal ColorPicker sizing container (they
  // share one classNames namespace). Every wrapper utility below is gated
  // with [&.mantine-Input-wrapper] so it only ever lands on the real input
  // wrapper — Mantine always stamps that extra class there, but never on
  // the picker's container — otherwise `flex` collapses the picker's
  // saturation panel to 0 width (it sizes itself via a CSS var meant for a
  // block-level parent, not a flex item).
  wrapperBase:
    "[&.mantine-Input-wrapper]:flex [&.mantine-Input-wrapper]:items-center [&.mantine-Input-wrapper]:gap-xs [&.mantine-Input-wrapper]:rounded-lg [&.mantine-Input-wrapper]:order-2 [&.mantine-Input-wrapper]:my-0 [&.mantine-Input-wrapper]:border [&.mantine-Input-wrapper]:bg-ground/80 [&.mantine-Input-wrapper]:backdrop-blur-[10px] [&.mantine-Input-wrapper]:data-[disabled]:opacity-30",
  sizes: {
    xs: {
      label: "text-xs pb-xxs",
      input: "text-sm leading-md",
      wrapper:
        "[&.mantine-Input-wrapper]:px-xs [&.mantine-Input-wrapper]:py-xxs @max-[130px]:[&.mantine-Input-wrapper]:gap-0",
      colorPreview: "!w-4 !h-4 !min-w-4 !min-h-4 @max-[130px]:hidden",
      icon: "w-4 h-4",
    },
    sm: {
      label: "text-xs pb-xxs",
      input: "text-sm leading-lg",
      wrapper:
        "[&.mantine-Input-wrapper]:px-sm [&.mantine-Input-wrapper]:py-xxs @max-[130px]:[&.mantine-Input-wrapper]:gap-0",
      colorPreview: "!w-5 !h-5 !min-w-5 !min-h-5 @max-[130px]:hidden",
      icon: "w-4 h-4",
    },
    md: {
      label: "text-sm pb-xxs",
      input: "text-sm leading-xl",
      wrapper:
        "[&.mantine-Input-wrapper]:px-sm [&.mantine-Input-wrapper]:py-xs @max-[150px]:[&.mantine-Input-wrapper]:gap-0",
      colorPreview: "!w-5 !h-5 !min-w-5 !min-h-5 @max-[150px]:hidden",
      icon: "w-5 h-5",
    },
    lg: {
      label: "text-sm pb-xs",
      input: "text-md leading-xl",
      wrapper:
        "[&.mantine-Input-wrapper]:px-md [&.mantine-Input-wrapper]:py-sm @max-[170px]:[&.mantine-Input-wrapper]:gap-0",
      colorPreview: "!w-5 !h-5 !min-w-5 !min-h-5 @max-[170px]:hidden",
      icon: "w-5 h-5",
    },
  },
  colors: {
    default:
      "[&.mantine-Input-wrapper]:border-primary/30 [&.mantine-Input-wrapper]:focus-within:border-primary",
    danger:
      "[&.mantine-Input-wrapper]:border-danger/75 [&.mantine-Input-wrapper]:shadow-glow-danger",
    positive:
      "[&.mantine-Input-wrapper]:border-positive/70 [&.mantine-Input-wrapper]:focus-within:border-positive",
  },
};

export function ColorInput({
  size = "md",
  variant = "default",
  colorInputType = "transparent",
  format = "hex",
  error,
  placeholder = " ",
  readOnly,
  disabled,
  withEyeDropper = true,
  closeOnColorSwatchClick = false,
  rightSection,
  eyeDropperButtonProps,
  onKeyDown,
  ...props
}: ColorInputProps) {
  const activeVariant = error ? "danger" : variant;
  const isRestricted = disabled || readOnly;
  const inputRef = useRef<HTMLInputElement>(null);
  const { supported: eyeDropperSupported, open: openEyeDropper } =
    useEyeDropper();

  // Mantine's ColorInput has no built-in "commit and close" keyboard
  // affordance — the dropdown only closes on blur or (with
  // closeOnColorSwatchClick) a swatch click. Blurring the input reuses that
  // existing close-on-blur behavior instead of reaching into Mantine's
  // internal (unexposed) dropdown-open state.
  const handleKeyDown = (event: KeyboardEvent<HTMLInputElement>) => {
    onKeyDown?.(event);
    if (event.key === "Enter") {
      event.currentTarget.blur();
    }
  };

  // Mantine's own eye dropper trusts the browser's EyeDropper API to report
  // alpha, but a screen-sampled pixel is always opaque — some platforms
  // (observed on Linux Chromium) hand back alpha=0 anyway. We take over the
  // button so we can force alpha to 1 ourselves rather than trusting it.
  const handleEyeDropperClick = () => {
    openEyeDropper()
      .then((result) => {
        if (!result?.sRGBHex) return;
        const opaqueColor = { ...parseColor(result.sRGBHex), a: 1 };
        const value = convertHsvaTo(format, opaqueColor);
        const input = inputRef.current;
        if (!input) return;
        const nativeSetter = Object.getOwnPropertyDescriptor(
          window.HTMLInputElement.prototype,
          "value",
        )?.set;
        nativeSetter?.call(input, value);
        input.dispatchEvent(new Event("input", { bubbles: true }));
      })
      .catch(() => {});
  };

  return (
    <div
      className={isRestricted ? "cursor-not-allowed" : undefined}
      onMouseDown={(event) => {
        const target = event.target;
        if (!(target instanceof Element)) return;
        if (!target.closest(".mantine-ColorInput-colorPreview")) return;
        event.preventDefault();
        inputRef.current?.focus();
      }}
    >
      <MantineColorInput
        ref={inputRef}
        variant="unstyled"
        error={error}
        readOnly={readOnly}
        disabled={disabled}
        format={format}
        withEyeDropper={false}
        closeOnColorSwatchClick={closeOnColorSwatchClick}
        onKeyDown={handleKeyDown}
        rightSection={
          rightSection ??
          (!isRestricted ? (
            <ActionIcon
              type="button"
              variant="unstyled"
              unstyled
              aria-label={
                withEyeDropper && eyeDropperSupported
                  ? "Pick color with eye dropper"
                  : "Open color picker"
              }
              onMouseDown={(event) => event.preventDefault()}
              onClick={
                withEyeDropper && eyeDropperSupported
                  ? handleEyeDropperClick
                  : () => inputRef.current?.focus()
              }
              {...eyeDropperButtonProps}
              className={ColorInputStyles.eyeDropperButton}
            >
              <Icon
                name={
                  withEyeDropper && eyeDropperSupported ? "pipette" : "palette"
                }
                className={`${ColorInputStyles.icon} ${ColorInputStyles.sizes[size].icon} text-primary`}
              />
            </ActionIcon>
          ) : undefined)
        }
        classNames={{
          root: `${ColorInputStyles.root} ${styles.root} ${activeVariant}${isRestricted ? " pointer-events-none" : ""}`,
          label: `${ColorInputStyles.label} ${styles.label} ${ColorInputStyles.sizes[size].label}`,
          description: ColorInputStyles.description,
          error: ColorInputStyles.error,
          input: `${ColorInputStyles.input} ${ColorInputStyles.sizes[size].input}`,
          wrapper: `${styles.wrapper} ${ColorInputStyles.wrapperBase} ${ColorInputStyles.colors[activeVariant]} ${ColorInputStyles.sizes[size].wrapper}${colorInputType === "default" ? " [&.mantine-Input-wrapper]:!bg-background" : ""}`,
          section: "!relative !w-auto flex-shrink-0",
          colorPreview: `${styles.colorPreview} ${ColorInputStyles.colorPreview} ${ColorInputStyles.sizes[size].colorPreview}`,
          dropdown: ColorInputStyles.dropdown,
        }}
        placeholder={placeholder}
        {...props}
      />
    </div>
  );
}
