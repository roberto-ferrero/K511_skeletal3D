import { describe, it, expect } from "vitest";
import { render, screen, fireEvent } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { MantineProvider } from "@mantine/core";
import { axe } from "vitest-axe";
import {
  Accordion,
  AccordionItem,
  AccordionControl,
  AccordionPanel,
} from "./Accordion";
import React from "react";

const wrap = (ui: React.ReactElement) =>
  render(<MantineProvider>{ui}</MantineProvider>);

function TestAccordion({
  variant,
  multiple,
}: {
  variant?:
    | "default"
    | "primary"
    | "secondary"
    | "danger"
    | "positive"
    | "accent";
  multiple?: boolean;
}) {
  return (
    <Accordion variant={variant} multiple={multiple}>
      <AccordionItem value="item-1">
        <AccordionControl>Title One</AccordionControl>
        <AccordionPanel>Content One</AccordionPanel>
      </AccordionItem>
      <AccordionItem value="item-2">
        <AccordionControl>Title Two</AccordionControl>
        <AccordionPanel>Content Two</AccordionPanel>
      </AccordionItem>
    </Accordion>
  );
}

describe("Accordion v1", () => {
  it("renders accordion controls", () => {
    wrap(<TestAccordion />);
    expect(screen.getByText("Title One")).toBeTruthy();
    expect(screen.getByText("Title Two")).toBeTruthy();
  });

  it("clicking control expands panel", () => {
    wrap(<TestAccordion />);
    fireEvent.click(screen.getByText("Title One"));
    expect(screen.getByText("Content One")).toBeTruthy();
  });

  it("allows multiple panels open when multiple is set", () => {
    wrap(<TestAccordion multiple />);
    fireEvent.click(screen.getByText("Title One"));
    fireEvent.click(screen.getByText("Title Two"));
    expect(screen.getByText("Content One")).toBeTruthy();
    expect(screen.getByText("Content Two")).toBeTruthy();
  });

  it("does not expand a disabled control", () => {
    wrap(
      <Accordion>
        <AccordionItem value="item-1">
          <AccordionControl disabled>Locked</AccordionControl>
          <AccordionPanel>Hidden content</AccordionPanel>
        </AccordionItem>
      </Accordion>,
    );
    const control = screen.getByRole("button", { name: "Locked" });
    expect(control).toHaveProperty("disabled", true);
    fireEvent.click(control);
    expect(control.getAttribute("aria-expanded")).toBe("false");
  });

  it("toggles from the keyboard", async () => {
    const user = userEvent.setup();
    wrap(<TestAccordion />);
    const control = screen.getByRole("button", { name: "Title One" });
    control.focus();
    await user.keyboard("{Enter}");
    expect(screen.getByText("Content One")).toBeTruthy();
    expect(control.getAttribute("aria-expanded")).toBe("true");
  });

  it("renders all variants without error", () => {
    const variants = [
      "default",
      "primary",
      "secondary",
      "danger",
      "positive",
      "accent",
    ] as const;
    for (const variant of variants) {
      const { unmount } = wrap(<TestAccordion variant={variant} />);
      expect(screen.getByText("Title One")).toBeTruthy();
      unmount();
    }
  });

  it("item uses Input field chrome", () => {
    const { container } = wrap(<TestAccordion />);
    const item = container.querySelector(".mantine-Accordion-item");
    expect(item?.className).toContain("rounded-lg");
    expect(item?.className).toContain("border-primary/30");
    expect(item?.className).toContain("bg-ground/80");
    expect(item?.className).toContain("backdrop-blur-[10px]");
    expect(item?.className).toContain("data-[active]:border-primary");
    expect(item?.className).toContain("focus-within:border-primary");
    expect(item?.className).not.toContain("bg-input");
    expect(item?.className).not.toContain("border-2");
    expect(item?.className).not.toContain("hover:border-secondary-light");
    expect(item?.className).not.toContain("shadow-glow");
    expect(item?.className.split(/\s+/)).not.toContain("outline");
  });

  it("header and chevron use Input-readable text, not a form label", () => {
    const { container } = wrap(<TestAccordion />);
    const label = container.querySelector(".mantine-Accordion-label");
    const chevron = container.querySelector(".mantine-Accordion-chevron");
    const control = container.querySelector(".mantine-Accordion-control");
    expect(label?.className).toContain("text-foreground");
    expect(label?.className).toContain("text-sm");
    expect(label?.className).toContain("font-sans");
    expect(label?.className).toContain("items-center");
    expect(label?.className).not.toContain("uppercase");
    expect(label?.className.split(/\s+/)).not.toContain("italic");
    expect(chevron?.className).toContain("text-primary/40");
    expect(chevron?.className).toContain("items-center");
    expect(chevron?.className).toContain("[&_svg]:block");
    expect(chevron?.className.split(/\s+/)).toContain("m-0");
    expect(control?.className).toContain("flex");
    expect(control?.className).toContain("items-center");
    expect(control?.className).toContain("gap-sm");
    expect(control?.className).toContain("px-sm");
    expect(control?.className).not.toContain("flex-row-reverse");
    expect(label?.className.split(/\s+/)).not.toContain("flex-1");
    expect(control?.className).toContain("outline-0");
    expect(control?.className.split(/\s+/)).not.toContain("outline");
  });

  it("danger variant uses Input danger border", () => {
    const { container } = wrap(<TestAccordion variant="danger" />);
    const item = container.querySelector(".mantine-Accordion-item");
    expect(item?.className).toContain("border-danger/75");
    expect(item?.className).not.toContain("border-danger-light");
  });

  it("positive variant uses Input positive border", () => {
    const { container } = wrap(<TestAccordion variant="positive" />);
    const item = container.querySelector(".mantine-Accordion-item");
    expect(item?.className).toContain("border-positive/70");
    expect(item?.className).not.toContain("border-positive-light");
  });

  it("strips Mantine chrome via unstyled", () => {
    const { container } = wrap(<TestAccordion />);
    const control = container.querySelector(".mantine-Accordion-control");
    expect(control?.className).not.toContain("mantine-focus-auto");
    expect(control?.className).not.toContain("mantine-focus-always");
  });

  it("passes axe accessibility check", async () => {
    const { container } = wrap(<TestAccordion />);
    expect(await axe(container)).toHaveNoViolations();
  });

  it("AccordionControl is exported as a named function", () => {
    expect(typeof AccordionControl).toBe("function");
  });

  it("AccordionPanel is exported as a named function", () => {
    expect(typeof AccordionPanel).toBe("function");
  });
});
