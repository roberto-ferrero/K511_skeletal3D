import {
  Button as MantineButton,
  type ButtonProps as MantineButtonProps,
  Loader,
} from "@mantine/core";
import type { ButtonHTMLAttributes, Ref } from "react";
import { Icon } from "@tmog/icons";
import styles from "./Button.module.css";

export type ButtonVariant =
  | "default"
  | "primary"
  | "secondary"
  | "danger"
  | "positive"
  | "accent"
  | "third"
  | "ghost";
export type ButtonSize = "xs" | "sm" | "md" | "lg" | "xl";
export type ButtonType = "default" | "transparent";
export type ButtonAppearance = "default" | "icon" | "plain";
export type ButtonChrome = "outline" | "filled";

export type ButtonProps = Omit<
  MantineButtonProps,
  "variant" | "color" | "gradient" | "loading"
> &
  Omit<
    ButtonHTMLAttributes<HTMLButtonElement>,
    keyof MantineButtonProps | "color" | "size"
  > & {
    variant?: ButtonVariant;
    size?: ButtonSize;
    buttonType?: ButtonType;
    appearance?: ButtonAppearance;
    active?: boolean;
    loading?: boolean;
    icon?: string;
    ref?: Ref<HTMLButtonElement>;
  };

const holographicOutline =
  "bg-primary/10 border-primary/70 text-primary shadow-[0_0_4px_color-mix(in_srgb,var(--color-primary)_25%,transparent)] hover:bg-primary-light/15 hover:border-primary-light hover:text-primary-light hover:shadow-glow-primary active:bg-primary/20 active:border-primary active:text-primary focus-visible:border-primary-light focus-visible:shadow-glow-primary";

const filledCta =
  "bg-primary border-primary text-primary-fg font-extrabold shadow-glow-primary hover:shadow-[0_0_24px_var(--color-primary)] hover:brightness-110 active:brightness-95 focus-visible:shadow-glow-primary";

const ButtonStyles = {
  root: "inline-flex min-w-max shrink-0 items-center justify-center gap-xs outline-0 border box-border rounded-lg cursor-pointer transition-[color,background-color,border-color,box-shadow,filter] select-none uppercase tracking-widest font-sans font-semibold whitespace-nowrap disabled:cursor-not-allowed disabled:opacity-30 disabled:pointer-events-none",
  inner: "inline-flex items-center justify-center gap-xs",
  section: "inline-flex items-center justify-center me-0 text-inherit",
  label: "inline-flex items-center leading-none whitespace-nowrap",
  icon: "block shrink-0",
  sizes: {
    xs: {
      root: "px-sm py-xxs",
      label: "text-xs",
      icon: "w-3 h-3",
    },
    sm: {
      root: "px-sm py-xs",
      label: "text-xs",
      icon: "w-4 h-4",
    },
    md: {
      root: "px-md py-xs",
      label: "text-sm",
      icon: "w-5 h-5",
    },
    lg: {
      root: "px-lg py-sm",
      label: "text-sm",
      icon: "w-5 h-5",
    },
    xl: {
      root: "px-lg py-md",
      label: "text-md",
      icon: "w-6 h-6",
    },
  },
  appearances: {
    outline: {
      default: holographicOutline,
      primary: holographicOutline,
      secondary:
        "bg-secondary/10 border-secondary/70 text-secondary shadow-[0_0_4px_color-mix(in_srgb,var(--color-secondary)_25%,transparent)] hover:bg-secondary-light/15 hover:border-secondary-light hover:text-secondary-light hover:shadow-glow-secondary active:bg-secondary/20 active:border-secondary active:text-secondary focus-visible:border-secondary-light focus-visible:shadow-glow-secondary",
      positive:
        "bg-positive/10 border-positive/70 text-positive shadow-[0_0_4px_color-mix(in_srgb,var(--color-positive)_25%,transparent)] hover:bg-positive-light/15 hover:border-positive-light hover:text-positive-light hover:shadow-glow-positive active:bg-positive/20 active:border-positive active:text-positive focus-visible:border-positive-light focus-visible:shadow-glow-positive",
      accent:
        "bg-accent/10 border-accent/70 text-accent shadow-[0_0_4px_color-mix(in_srgb,var(--color-accent)_25%,transparent)] hover:bg-accent-light/15 hover:border-accent-light hover:text-accent-light hover:shadow-glow-accent active:bg-accent/20 active:border-accent active:text-accent focus-visible:border-accent-light focus-visible:shadow-glow-accent",
      third:
        "bg-third/10 border-third/70 text-third shadow-[0_0_4px_color-mix(in_srgb,var(--color-third)_25%,transparent)] hover:bg-third-light/15 hover:border-third-light hover:text-third-light hover:shadow-glow-third active:bg-third/20 active:border-third active:text-third focus-visible:border-third-light focus-visible:shadow-glow-third",
      danger:
        "bg-danger/10 border-danger/70 text-danger shadow-[0_0_4px_color-mix(in_srgb,var(--color-danger)_25%,transparent)] hover:bg-danger-light/15 hover:border-danger-light hover:text-danger-light hover:shadow-glow-danger active:bg-danger/20 active:border-danger active:text-danger focus-visible:border-danger-light focus-visible:shadow-glow-danger",
      ghost:
        "bg-transparent border-foreground/25 text-foreground/70 hover:bg-foreground/10 hover:border-foreground/55 hover:text-foreground hover:shadow-[0_0_12px_color-mix(in_srgb,var(--color-foreground)_12%,transparent)] active:bg-foreground/15 active:border-foreground/70 active:text-foreground focus-visible:border-foreground/70",
    },
    filled: {
      default: filledCta,
      primary: filledCta,
      secondary:
        "bg-secondary border-secondary text-secondary-fg font-extrabold shadow-glow-secondary hover:shadow-[0_0_24px_var(--color-secondary)] hover:brightness-110 active:brightness-95 focus-visible:shadow-glow-secondary",
      positive:
        "bg-positive border-positive text-positive-fg font-extrabold shadow-glow-positive hover:shadow-[0_0_24px_var(--color-positive)] hover:brightness-110 active:brightness-95 focus-visible:shadow-glow-positive",
      accent:
        "bg-accent border-accent text-accent-fg font-extrabold shadow-glow-accent hover:shadow-[0_0_24px_var(--color-accent)] hover:brightness-110 active:brightness-95 focus-visible:shadow-glow-accent",
      third:
        "bg-third border-third text-third-fg font-extrabold shadow-glow-third hover:shadow-[0_0_24px_var(--color-third)] hover:brightness-110 active:brightness-95 focus-visible:shadow-glow-third",
      danger:
        "bg-danger border-danger text-danger-fg font-extrabold shadow-glow-danger hover:shadow-[0_0_24px_var(--color-danger)] hover:brightness-110 active:brightness-95 focus-visible:shadow-glow-danger",
      ghost:
        "bg-foreground/10 border-foreground/40 text-foreground font-semibold hover:bg-foreground/15 hover:border-foreground/55 hover:text-foreground focus-visible:border-foreground/70",
    },
  },
};

function resolveChrome(
  variant: ButtonVariant,
  buttonType: ButtonType | undefined,
): ButtonChrome {
  if (buttonType === "transparent") return "outline";
  if (buttonType === "default") return "filled";
  return variant === "primary" ? "filled" : "outline";
}

export function Button({
  variant = "default",
  size = "md",
  buttonType,
  appearance = "default",
  active = false,
  loading = false,
  disabled,
  className,
  children,
  icon,
  ref,
  ...props
}: ButtonProps) {
  if (appearance === "icon") {
    return (
      <IconButton
        {...props}
        ref={ref}
        variant={variant}
        size={size}
        active={active}
        disabled={disabled || loading}
        className={className}
        icon={icon}
      >
        {children}
      </IconButton>
    );
  }

  // Embedded controls (menu items) keep the caller's layout and only reuse
  // Button's real `disabled` button, without CTA chrome.
  if (appearance === "plain") {
    return (
      <MantineButton
        {...props}
        ref={ref}
        variant="unstyled"
        unstyled
        className={className}
        disabled={disabled || loading}
        data-appearance="plain"
        classNames={{
          root: "disabled:cursor-not-allowed disabled:opacity-30",
          inner: "contents",
          label: "contents",
          section: "contents",
        }}
      >
        {loading ? <Loader size="xs" color="currentColor" /> : children}
      </MantineButton>
    );
  }

  const chrome = resolveChrome(variant, buttonType);

  return (
    <span
      className={`group inline-flex ${variant}${className ? ` ${className}` : ""}`}
      data-appearance={chrome}
    >
      <MantineButton
        {...props}
        ref={ref}
        variant="unstyled"
        unstyled
        className={className}
        disabled={disabled || loading}
        leftSection={
          icon ? (
            <Icon
              name={icon}
              className={`${ButtonStyles.icon} ${ButtonStyles.sizes[size].icon} me-0 text-inherit`}
            />
          ) : undefined
        }
        data-appearance={chrome}
        classNames={{
          root: `${styles.root} ${chrome === "filled" ? styles.filled : ""} ${variant} ${ButtonStyles.root} ${ButtonStyles.sizes[size].root} ${ButtonStyles.appearances[chrome][variant]}`,
          inner: `${styles.inner} ${ButtonStyles.inner}`,
          section: `${styles.section} ${ButtonStyles.section}`,
          label: `${styles.label} ${ButtonStyles.label} ${ButtonStyles.sizes[size].label}`,
        }}
      >
        {loading ? <Loader size="xs" color="currentColor" /> : children}
      </MantineButton>
    </span>
  );
}

const iconSizes: Record<ButtonSize, { root: string; icon: string }> = {
  xs: { root: "size-7", icon: "size-3.5" },
  sm: { root: "size-8 text-xs font-semibold", icon: "size-4" },
  md: { root: "size-9", icon: "size-4" },
  lg: { root: "size-10", icon: "size-5" },
  xl: { root: "size-16 rounded-2xl", icon: "size-6" },
};

const iconHover: Record<ButtonVariant, string> = {
  default: "hover:text-primary hover:bg-primary/10",
  primary: "hover:text-primary hover:bg-primary/10",
  secondary: "hover:text-secondary hover:bg-secondary/10",
  danger: "hover:text-danger hover:bg-danger/10",
  positive: "hover:text-positive hover:bg-positive/10",
  accent: "hover:text-accent hover:bg-accent/10",
  third: "hover:text-third hover:bg-third/10",
  ghost: "hover:text-foreground hover:bg-foreground/10",
};

function IconButton({
  variant,
  size,
  active,
  disabled,
  className,
  icon,
  children,
  type = "button",
  ref,
  ...props
}: ButtonProps) {
  const iconOnly = Boolean(icon) && children == null;
  return (
    <button
      {...(props as ButtonHTMLAttributes<HTMLButtonElement>)}
      ref={ref}
      type={type}
      data-appearance="icon"
      data-active={active ? "true" : "false"}
      aria-pressed={active || undefined}
      aria-current={active ? "true" : undefined}
      disabled={disabled}
      className={[
        styles.icon,
        styles[variant ?? "primary"],
        "inline-flex shrink-0 items-center justify-center gap-xs rounded-lg border-0 bg-transparent font-sans cursor-pointer select-none disabled:cursor-not-allowed disabled:opacity-30 disabled:pointer-events-none",
        iconOnly
          ? iconSizes[size ?? "md"].root
          : "h-8 px-xs text-xs font-semibold",
        active
          ? "text-foreground"
          : `text-foreground/40 ${iconHover[variant ?? "primary"]}`,
        className,
      ]
        .filter(Boolean)
        .join(" ")}
    >
      {icon ? (
        <span className="inline-flex items-center justify-center">
          <Icon
            name={icon}
            className={`${ButtonStyles.icon} ${iconSizes[size ?? "md"].icon}`}
            aria-hidden
          />
        </span>
      ) : null}
      {children}
    </button>
  );
}
