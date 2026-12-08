import { ComponentPropsWithoutRef } from 'react';
import { Accordion as MantineAccordion, AccordionProps as MantineAccordionProps, AccordionItemProps as MantineAccordionItemProps } from '@mantine/core';
export type AccordionVariant = "default" | "primary" | "secondary" | "danger" | "positive" | "accent";
export type AccordionProps<Multiple extends boolean = false> = Omit<MantineAccordionProps<Multiple>, "variant" | "color" | "unstyled"> & {
    variant?: AccordionVariant;
};
export type AccordionItemProps = MantineAccordionItemProps;
export type AccordionControlProps = Omit<ComponentPropsWithoutRef<typeof MantineAccordion.Control>, "icon"> & {
    icon?: string;
};
export type AccordionPanelProps = ComponentPropsWithoutRef<typeof MantineAccordion.Panel>;
export declare function Accordion<Multiple extends boolean = false>({ variant, children, ...props }: AccordionProps<Multiple>): import("react/jsx-runtime").JSX.Element;
export declare function AccordionItem(props: AccordionItemProps): import("react/jsx-runtime").JSX.Element;
export declare function AccordionControl({ icon, children, ...props }: AccordionControlProps): import("react/jsx-runtime").JSX.Element;
export declare function AccordionPanel(props: AccordionPanelProps): import("react/jsx-runtime").JSX.Element;
//# sourceMappingURL=Accordion.d.ts.map