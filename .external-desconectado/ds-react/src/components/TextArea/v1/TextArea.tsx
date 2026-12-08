import { Textarea as MantineTextarea } from "@mantine/core";
import { forwardRef, useCallback, useEffect, useRef } from "react";
import type {
  ChangeEventHandler,
  FocusEventHandler,
  MutableRefObject,
  ReactNode,
} from "react";
import styles from "./TextArea.module.css";

export type TextAreaVariant = "default" | "danger" | "positive";
export type TextAreaSize = "xs" | "sm" | "md" | "lg";
export type TextAreaType = "default" | "transparent";

export type TextAreaProps = {
  variant?: TextAreaVariant;
  size?: TextAreaSize;
  inputType?: TextAreaType;
  hideLabel?: boolean;
  className?: string;
  label?: ReactNode;
  description?: ReactNode;
  error?: ReactNode;
  autosize?: boolean;
  minRows?: number;
  maxRows?: number;
  maxLength?: number;
  required?: boolean;
  disabled?: boolean;
  placeholder?: string;
  value?: string;
  defaultValue?: string;
  onChange?: ChangeEventHandler<HTMLTextAreaElement>;
  onBlur?: FocusEventHandler<HTMLTextAreaElement>;
  name?: string;
  id?: string;
};

const TextAreaStyles = {
  root: "flex flex-col gap-xxs group",
  input:
    "flex-1 border-0 outline-0 !ps-0 !pe-0 h-auto min-h-[3lh] resize-y font-sans not-italic text-foreground placeholder:text-primary/40 placeholder:not-italic disabled:bg-ghost disabled:opacity-100",
  label: "font-sans font-normal uppercase tracking-widest text-foreground/70",
  description: "font-sans text-sm text-foreground/70 order-3",
  error: "font-sans text-sm text-danger order-4",
  wrapperBase:
    "flex items-start gap-xs rounded-lg order-2 my-0 border bg-ground/80 backdrop-blur-[10px] data-[disabled]:opacity-30",
  sizes: {
    xs: {
      label: "text-xs pb-xxs",
      input: "text-sm leading-md",
      wrapper: "px-xs py-xxs",
    },
    sm: {
      label: "text-xs pb-xxs",
      input: "text-sm leading-lg",
      wrapper: "px-sm py-xxs",
    },
    md: {
      label: "text-sm pb-xxs",
      input: "text-sm leading-xl",
      wrapper: "px-sm py-xs",
    },
    lg: {
      label: "text-sm pb-xs",
      input: "text-md leading-xl",
      wrapper: "px-md py-sm",
    },
  },
  colors: {
    default: "border-primary/30 focus-within:border-primary",
    danger: "border-danger/75 shadow-glow-danger",
    positive: "border-positive/70 focus-within:border-positive",
  },
};

export const TextArea = forwardRef<HTMLTextAreaElement, TextAreaProps>(
  function TextArea(
    {
      size = "md",
      variant = "default",
      inputType = "transparent",
      error,
      placeholder,
      disabled,
      hideLabel = false,
      className,
      label,
      description,
      autosize,
      minRows,
      maxRows,
      maxLength,
      required,
      value,
      defaultValue,
      onChange,
      onBlur,
      name,
      id,
    },
    forwardedRef,
  ) {
    const activeVariant = error ? "danger" : variant;
    const internalRef = useRef<HTMLTextAreaElement | null>(null);

    // Mantine sets aria-invalid={!!error} internally and overrides any prop we pass.
    // When variant="danger" with no error prop, we imperatively set the attribute
    // after render so screen readers announce the invalid state correctly.
    useEffect(() => {
      const el = internalRef.current;
      if (!el) return;
      if (activeVariant === "danger" && !error) {
        el.setAttribute("aria-invalid", "true");
      }
    }, [activeVariant, error]);

    const refCallback = useCallback(
      (el: HTMLTextAreaElement | null) => {
        internalRef.current = el;
        if (typeof forwardedRef === "function") {
          forwardedRef(el);
        } else if (forwardedRef) {
          (
            forwardedRef as MutableRefObject<HTMLTextAreaElement | null>
          ).current = el;
        }
      },
      [forwardedRef],
    );

    return (
      <MantineTextarea
        variant="unstyled"
        unstyled
        ref={refCallback}
        error={error}
        disabled={disabled}
        label={label}
        description={description}
        autosize={autosize}
        minRows={minRows}
        maxRows={maxRows}
        maxLength={maxLength}
        required={required}
        placeholder={placeholder}
        value={value}
        defaultValue={defaultValue}
        onChange={onChange}
        onBlur={onBlur}
        name={name}
        id={id}
        classNames={{
          root: `${TextAreaStyles.root} ${styles.root} ${activeVariant}${className ? ` ${className}` : ""}`,
          label: `${TextAreaStyles.label} ${styles.label} ${TextAreaStyles.sizes[size].label}${hideLabel ? " sr-only" : ""}`,
          description: TextAreaStyles.description,
          error: TextAreaStyles.error,
          input: `${TextAreaStyles.input} ${TextAreaStyles.sizes[size].input}`,
          wrapper: `${TextAreaStyles.wrapperBase} ${TextAreaStyles.colors[activeVariant]} ${TextAreaStyles.sizes[size].wrapper}${inputType === "default" ? " !bg-background" : ""}`,
        }}
      />
    );
  },
);
