import { FieldsetProps as MantineFieldsetProps } from '@mantine/core';
export type FieldsetVariant = "default" | "danger" | "positive" | "primary" | "secondary" | "accent";
export type FieldsetType = "default" | "transparent";
export type FieldsetProps = Omit<MantineFieldsetProps, "variant" | "color"> & {
    variant?: FieldsetVariant;
    fieldsetType?: FieldsetType;
    icon?: string;
    /** Visually hide the legend while keeping it in the accessibility tree. */
    hideLegend?: boolean;
    /** Render a chevron toggle in the legend that collapses/expands the body. */
    collapsible?: boolean;
    /** Initial open state when `collapsible` is set. @default true */
    defaultOpened?: boolean;
};
export declare function Fieldset({ variant, fieldsetType, children, icon, legend, hideLegend, collapsible, defaultOpened, ...props }: FieldsetProps): import("react/jsx-runtime").JSX.Element;
//# sourceMappingURL=Fieldset.d.ts.map