import type { InputHTMLAttributes, ReactNode } from "react";
import { useId } from "react";
import { Icon } from "@tmog/icons";
import { FieldLabel } from "../../FieldLabel";

export type PropFieldVariant = "default" | "danger" | "positive";

export type PropFieldProps = Omit<
  InputHTMLAttributes<HTMLInputElement>,
  "size" | "prefix" | "color"
> & {
  label?: ReactNode;
  prefix?: ReactNode;
  icon?: string;
  variant?: PropFieldVariant;
  /** Right-align the input value (W/H/X/Y style). @default false */
  align?: "start" | "end";
};

const PropFieldStyles = {
  root: "flex flex-col gap-xxs group",
  wrapper:
    "flex h-8 items-center gap-xs rounded-lg border border-foreground/10 bg-background/50 px-xs transition-[border-color,box-shadow] focus-within:border-primary/65 focus-within:shadow-[0_0_0_1px_color-mix(in_srgb,var(--color-primary)_15%,transparent),0_0_16px_-6px_color-mix(in_srgb,var(--color-primary)_80%,transparent)] data-[disabled]:opacity-30 data-[disabled]:pointer-events-none",
  prefix: "font-mono text-2xs text-foreground/40 shrink-0",
  icon: "size-3 shrink-0 text-foreground/40",
  input:
    "min-w-0 flex-1 border-0 bg-transparent outline-none font-sans text-xs text-foreground placeholder:text-foreground/40",
  align: {
    start: "text-left",
    end: "text-right",
  },
  colors: {
    default: "",
    danger: "border-danger/75 shadow-glow-danger",
    positive: "border-positive/70",
  },
};

export function PropField({
  label,
  prefix,
  icon,
  variant = "default",
  align = "start",
  disabled,
  className,
  id,
  ...props
}: PropFieldProps) {
  const autoId = useId();
  const inputId = id ?? autoId;

  return (
    <div
      className={[PropFieldStyles.root, className].filter(Boolean).join(" ")}
      data-disabled={disabled ? "true" : undefined}
    >
      {label ? (
        <FieldLabel as="label" htmlFor={inputId}>
          {label}
        </FieldLabel>
      ) : null}
      <div
        className={[PropFieldStyles.wrapper, PropFieldStyles.colors[variant]]
          .filter(Boolean)
          .join(" ")}
        data-disabled={disabled ? "true" : undefined}
      >
        {prefix ? (
          <span className={PropFieldStyles.prefix}>{prefix}</span>
        ) : null}
        {icon ? (
          <Icon name={icon} className={PropFieldStyles.icon} aria-hidden />
        ) : null}
        <input
          id={inputId}
          disabled={disabled}
          className={`${PropFieldStyles.input} ${PropFieldStyles.align[align]}`}
          {...props}
        />
      </div>
    </div>
  );
}
