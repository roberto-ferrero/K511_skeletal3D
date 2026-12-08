import { TooltipProps as MantineTooltipProps } from '@mantine/core';
export type TooltipVariant = "default" | "primary" | "secondary" | "danger" | "positive" | "accent";
export type TooltipProps = Omit<MantineTooltipProps, "color" | "variant" | "arrowSize" | "unstyled"> & {
    variant?: TooltipVariant;
};
export declare function Tooltip({ variant, ...props }: TooltipProps): import("react/jsx-runtime").JSX.Element;
//# sourceMappingURL=Tooltip.d.ts.map