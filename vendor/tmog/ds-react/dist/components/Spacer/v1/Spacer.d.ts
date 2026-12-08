export type SpacerVariant = "default" | "primary" | "secondary" | "danger" | "positive" | "accent";
export type SpacerSpacing = "xxs" | "xs" | "sm" | "md" | "lg" | "xl";
export type SpacerProps = {
    variant?: SpacerVariant;
    spacing?: SpacerSpacing;
    className?: string;
};
export declare function Spacer({ variant, spacing, className, }: SpacerProps): import("react/jsx-runtime").JSX.Element;
//# sourceMappingURL=Spacer.d.ts.map