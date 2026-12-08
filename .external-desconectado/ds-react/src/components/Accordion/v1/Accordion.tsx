import type { ComponentPropsWithoutRef } from "react";
import {
  Accordion as MantineAccordion,
  type AccordionProps as MantineAccordionProps,
  type AccordionItemProps as MantineAccordionItemProps,
} from "@mantine/core";
import { Icon } from "@tmog/icons";
import styles from "./Accordion.module.css";

export type AccordionVariant =
  | "default"
  | "primary"
  | "secondary"
  | "danger"
  | "positive"
  | "accent";

export type AccordionProps<Multiple extends boolean = false> = Omit<
  MantineAccordionProps<Multiple>,
  "variant" | "color" | "unstyled"
> & {
  variant?: AccordionVariant;
};

export type AccordionItemProps = MantineAccordionItemProps;

export type AccordionControlProps = Omit<
  ComponentPropsWithoutRef<typeof MantineAccordion.Control>,
  "icon"
> & {
  icon?: string;
};

export type AccordionPanelProps = ComponentPropsWithoutRef<
  typeof MantineAccordion.Panel
>;

const AccordionStyles = {
  item: "rounded-lg group mt-xs first:mt-0 border bg-ground/80 backdrop-blur-[10px]",
  control:
    "flex items-center gap-sm px-sm py-xs font-sans text-sm text-foreground rounded-lg outline-0 data-[disabled]:opacity-30",
  label: "flex items-center font-sans text-sm text-foreground p-0",
  content: "font-sans text-sm text-foreground px-sm pb-sm pt-0",
  icon: "flex items-center shrink-0 text-primary/40 [&_svg]:block [&_svg]:w-5 [&_svg]:h-5",
  chevron: "flex items-center m-0 text-primary/40 [&_svg]:block",
  colors: {
    default:
      "border-primary/30 data-[active]:border-primary focus-within:border-primary",
    primary:
      "border-primary/30 data-[active]:border-primary focus-within:border-primary",
    secondary:
      "border-primary/30 data-[active]:border-primary focus-within:border-primary",
    danger:
      "border-danger/75 data-[active]:border-danger focus-within:border-danger",
    positive:
      "border-positive/70 data-[active]:border-positive focus-within:border-positive",
    accent:
      "border-primary/30 data-[active]:border-primary focus-within:border-primary",
  },
};

export function Accordion<Multiple extends boolean = false>({
  variant = "default",
  children,
  ...props
}: AccordionProps<Multiple>) {
  return (
    <MantineAccordion<Multiple>
      variant="unstyled"
      unstyled
      classNames={{
        item: `${AccordionStyles.item} ${AccordionStyles.colors[variant]}`,
        control: AccordionStyles.control,
        label: AccordionStyles.label,
        panel: styles.panel,
        content: `${styles.content} ${AccordionStyles.content}`,
        chevron: AccordionStyles.chevron,
        icon: AccordionStyles.icon,
      }}
      {...props}
    >
      {children}
    </MantineAccordion>
  );
}

export function AccordionItem(props: AccordionItemProps) {
  return <MantineAccordion.Item {...props} />;
}

export function AccordionControl({
  icon,
  children,
  ...props
}: AccordionControlProps) {
  return (
    <MantineAccordion.Control
      icon={icon ? <Icon name={icon} className="w-5 h-5" /> : undefined}
      {...props}
    >
      {children}
    </MantineAccordion.Control>
  );
}

export function AccordionPanel(props: AccordionPanelProps) {
  return <MantineAccordion.Panel {...props} keepMounted />;
}
