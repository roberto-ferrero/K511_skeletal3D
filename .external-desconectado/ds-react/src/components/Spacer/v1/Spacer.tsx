export type SpacerVariant =
  | "default"
  | "primary"
  | "secondary"
  | "danger"
  | "positive"
  | "accent";
export type SpacerSpacing = "xxs" | "xs" | "sm" | "md" | "lg" | "xl";

export type SpacerProps = {
  variant?: SpacerVariant;
  spacing?: SpacerSpacing;
  className?: string;
};

const SpacerStyles = {
  colors: {
    default: "border-input-fg/50",
    primary: "border-primary-light/50",
    secondary: "border-secondary-light/50",
    danger: "border-danger-light/50",
    positive: "border-positive-light/50",
    accent: "border-accent-light/50",
  },
  spacing: {
    xxs: "my-xxs",
    xs: "my-xs",
    sm: "my-sm",
    md: "my-md",
    lg: "my-lg",
    xl: "my-xl",
  },
};

export function Spacer({
  variant = "default",
  spacing = "md",
  className,
}: SpacerProps) {
  return (
    <hr
      className={`border-0 border-t ${SpacerStyles.colors[variant]} ${SpacerStyles.spacing[spacing]}${className ? ` ${className}` : ""}`}
    />
  );
}
