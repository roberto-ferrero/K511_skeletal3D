import { useState } from "react";
import {
  Fieldset as MantineFieldset,
  type FieldsetProps as MantineFieldsetProps,
  Collapse,
} from "@mantine/core";
import { Icon } from "@tmog/icons";

export type FieldsetVariant =
  | "default"
  | "danger"
  | "positive"
  | "primary"
  | "secondary"
  | "accent";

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

const FieldsetStyles = {
  root: "p-0 border-0",
  legend: "px-0 w-full",
  legendText: "font-sans text-md uppercase not-italic",
  colors: {
    default: {
      legend: "text-foreground/40",
      border: "border-foreground/40",
      focusText:
        "group-focus-within/fieldset:!text-primary-light group-focus-within/fieldset:!text-shadow-glow-primary",
      focusLine:
        "group-focus-within/fieldset:!border-primary-light group-focus-within/fieldset:!drop-shadow-glow-primary",
      focusIcon:
        "group-focus-within/fieldset:!text-primary-light group-focus-within/fieldset:!text-shadow-glow-primary group-focus-within/fieldset:!drop-shadow-glow-primary",
    },
    danger: {
      legend: "text-danger/60",
      border: "border-danger/60",
      focusText:
        "group-focus-within/fieldset:!text-danger-light group-focus-within/fieldset:!text-shadow-glow-danger",
      focusLine:
        "group-focus-within/fieldset:!border-danger-light group-focus-within/fieldset:!drop-shadow-glow-danger",
      focusIcon:
        "group-focus-within/fieldset:!text-danger-light group-focus-within/fieldset:!text-shadow-glow-danger group-focus-within/fieldset:!drop-shadow-glow-danger",
    },
    positive: {
      legend: "text-positive/60",
      border: "border-positive/60",
      focusText:
        "group-focus-within/fieldset:!text-positive-light group-focus-within/fieldset:!text-shadow-glow-positive",
      focusLine:
        "group-focus-within/fieldset:!border-positive-light group-focus-within/fieldset:!drop-shadow-glow-positive",
      focusIcon:
        "group-focus-within/fieldset:!text-positive-light group-focus-within/fieldset:!text-shadow-glow-positive group-focus-within/fieldset:!drop-shadow-glow-positive",
    },
    primary: {
      legend: "text-primary/60",
      border: "border-primary/60",
      focusText:
        "group-focus-within/fieldset:!text-primary-light group-focus-within/fieldset:!text-shadow-glow-primary",
      focusLine:
        "group-focus-within/fieldset:!border-primary-light group-focus-within/fieldset:!drop-shadow-glow-primary",
      focusIcon:
        "group-focus-within/fieldset:!text-primary-light group-focus-within/fieldset:!text-shadow-glow-primary group-focus-within/fieldset:!drop-shadow-glow-primary",
    },
    secondary: {
      legend: "text-secondary/60",
      border: "border-secondary/60",
      focusText:
        "group-focus-within/fieldset:!text-secondary-light group-focus-within/fieldset:!text-shadow-glow-secondary",
      focusLine:
        "group-focus-within/fieldset:!border-secondary-light group-focus-within/fieldset:!drop-shadow-glow-secondary",
      focusIcon:
        "group-focus-within/fieldset:!text-secondary-light group-focus-within/fieldset:!text-shadow-glow-secondary group-focus-within/fieldset:!drop-shadow-glow-secondary",
    },
    accent: {
      legend: "text-accent/60",
      border: "border-accent/60",
      focusText:
        "group-focus-within/fieldset:!text-accent-light group-focus-within/fieldset:!text-shadow-glow-accent",
      focusLine:
        "group-focus-within/fieldset:!border-accent-light group-focus-within/fieldset:!drop-shadow-glow-accent",
      focusIcon:
        "group-focus-within/fieldset:!text-accent-light group-focus-within/fieldset:!text-shadow-glow-accent group-focus-within/fieldset:!drop-shadow-glow-accent",
    },
  },
};

export function Fieldset({
  variant = "default",
  fieldsetType = "transparent",
  children,
  icon,
  legend,
  hideLegend = false,
  collapsible = false,
  defaultOpened = true,
  ...props
}: FieldsetProps) {
  const [opened, setOpened] = useState(defaultOpened);
  const isCollapsible = collapsible && !hideLegend;
  const legendInner =
    legend && icon ? (
      <span className="inline-flex items-start gap-xs">
        <Icon name={icon} className="w-6 h-6 text-inherit shrink-0" />
        {legend}
      </span>
    ) : (
      legend
    );
  const legendTextClass = `${FieldsetStyles.legendText} ${FieldsetStyles.colors[variant].legend}`;
  const focusClass = ` ${FieldsetStyles.colors[variant].focusText}`;
  const focusLineClass = ` ${FieldsetStyles.colors[variant].focusLine}`;
  const focusIconClass = ` ${FieldsetStyles.colors[variant].focusIcon}`;
  const legendContent = isCollapsible ? (
    <button
      type="button"
      className={`group/toggle inline-flex items-center gap-xs w-full text-left cursor-pointer outline-0 leading-xl ${legendTextClass}`}
      onClick={() => setOpened((o) => !o)}
      aria-expanded={opened}
    >
      <span
        className={`min-w-0 group-hover/toggle:text-secondary-light group-hover/toggle:text-shadow-glow-secondary ${focusClass} group-hover/toggle:group-focus-within/fieldset:!text-secondary-light group-hover/toggle:group-focus-within/fieldset:!text-shadow-glow-secondary`}
      >
        {legendInner}
      </span>
      <span
        aria-hidden="true"
        className={`flex-1 border-t border-current group-hover/toggle:border-secondary-light group-hover/toggle:drop-shadow-glow-secondary ${focusLineClass} group-hover/toggle:group-focus-within/fieldset:!border-secondary-light group-hover/toggle:group-focus-within/fieldset:!drop-shadow-glow-secondary`}
      />
      <Icon
        name="chevron-down"
        className={`w-5 h-5 shrink-0 text-inherit transition-transform group-hover/toggle:text-secondary-light group-hover/toggle:text-shadow-glow-secondary group-hover/toggle:drop-shadow-glow-secondary ${focusIconClass} group-hover/toggle:group-focus-within/fieldset:!text-secondary-light group-hover/toggle:group-focus-within/fieldset:!text-shadow-glow-secondary group-hover/toggle:group-focus-within/fieldset:!drop-shadow-glow-secondary${opened ? " rotate-180" : ""}`}
      />
    </button>
  ) : (
    <span className="inline-flex items-center gap-xs w-full leading-xl">
      <span className={`min-w-0 ${focusClass}`}>{legendInner}</span>
      <span
        aria-hidden="true"
        className={`flex-1 border-t border-current ${focusLineClass}`}
      />
    </span>
  );
  return (
    <MantineFieldset
      legend={legendContent}
      classNames={{
        root: `group/fieldset ${FieldsetStyles.root}${fieldsetType === "transparent" ? " bg-input" : " bg-background"}`,
        legend: `${legendTextClass} ${isCollapsible ? "leading-md" : "leading-xl"}${hideLegend ? " sr-only" : ""} ${FieldsetStyles.legend}`,
      }}
      {...props}
    >
      <Collapse in={!isCollapsible || opened} className="w-full">
        <div
          className={`w-full${hideLegend ? "" : " mt-lg"}${isCollapsible ? ` border-b pb-lg ${FieldsetStyles.colors[variant].border}` : ""}`}
        >
          {children}
        </div>
      </Collapse>
    </MantineFieldset>
  );
}
