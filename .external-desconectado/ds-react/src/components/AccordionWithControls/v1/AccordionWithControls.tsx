import { useRef } from "react";
import type { ReactNode } from "react";
import {
  AccordionItem,
  AccordionControl,
  AccordionPanel,
  type AccordionVariant,
} from "../../Accordion/v1/Accordion";
import { Group } from "../../Group/v1/Group";
import { ActionIcon } from "../../ActionIcon/v1/ActionIcon";

export type AccordionWithControlsProps = {
  value: string;
  label: ReactNode;
  controls?: ReactNode;
  children?: ReactNode;
  className?: string;
  variant?: AccordionVariant;
};

const AccordionWithControlsStyles = {
  item: "rounded-lg group mt-xs first:mt-0 border bg-ground/80 backdrop-blur-[10px]",
  control:
    "flex items-center px-sm py-xs font-sans text-sm text-foreground rounded-lg outline-0 data-[disabled]:opacity-30",
  label: "flex items-center font-sans text-sm text-foreground p-0 not-italic",
  panel: "font-sans text-sm text-foreground px-sm pb-sm pt-0",
  chevron: "hidden",
  toggle:
    "flex items-center text-primary/40 hover:text-primary hover:bg-transparent hover:border-transparent hover:shadow-none focus-visible:border-primary transition-transform group-data-[active]:rotate-180 [&_svg]:block",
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

export function AccordionWithControls({
  value,
  label,
  controls,
  children,
  className,
  variant = "default",
}: AccordionWithControlsProps) {
  const controlRef = useRef<HTMLDivElement>(null);

  return (
    <AccordionItem
      value={value}
      className={`${AccordionWithControlsStyles.item} ${AccordionWithControlsStyles.colors[variant]}${className ? ` ${className}` : ""}`}
    >
      <div className="flex items-center">
        <div ref={controlRef} className="flex flex-1 items-center">
          <AccordionControl
            className={AccordionWithControlsStyles.control}
            classNames={{
              chevron: AccordionWithControlsStyles.chevron,
              label: AccordionWithControlsStyles.label,
            }}
          >
            {label}
          </AccordionControl>
        </div>
        <Group gap="md" align="center" className="shrink-0 px-sm">
          {controls}
          <ActionIcon
            icon="chevron-down"
            variant="primary"
            size="sm"
            className={AccordionWithControlsStyles.toggle}
            onClick={() => controlRef.current?.querySelector("button")?.click()}
            aria-label="toggle"
          />
        </Group>
      </div>
      <AccordionPanel className={AccordionWithControlsStyles.panel}>
        {children}
      </AccordionPanel>
    </AccordionItem>
  );
}
