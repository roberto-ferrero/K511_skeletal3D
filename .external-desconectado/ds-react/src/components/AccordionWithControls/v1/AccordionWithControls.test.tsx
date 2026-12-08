import { describe, it, expect } from "vitest";
import { render, screen, fireEvent } from "@testing-library/react";
import { MantineProvider } from "@mantine/core";
import { axe } from "vitest-axe";
import { Accordion } from "../../Accordion/v1/Accordion";
import { AccordionWithControls } from "./AccordionWithControls";
import React from "react";

const wrap = (ui: React.ReactElement) =>
  render(<MantineProvider>{ui}</MantineProvider>);

describe("AccordionWithControls v1", () => {
  it("renders label", () => {
    wrap(
      <Accordion>
        <AccordionWithControls value="item-1" label="Item Label">
          Panel content
        </AccordionWithControls>
      </Accordion>,
    );
    expect(screen.getByText("Item Label")).toBeTruthy();
  });

  it("renders controls when provided", () => {
    wrap(
      <Accordion>
        <AccordionWithControls
          value="item-1"
          label="Item Label"
          controls={<button>Edit</button>}
        >
          Panel content
        </AccordionWithControls>
      </Accordion>,
    );
    expect(screen.getByText("Edit")).toBeTruthy();
  });

  it("toggle button is present with aria-label", () => {
    wrap(
      <Accordion>
        <AccordionWithControls value="item-1" label="Item Label">
          Panel content
        </AccordionWithControls>
      </Accordion>,
    );
    expect(screen.getByLabelText("toggle")).toBeTruthy();
  });

  it("panel content is visible after toggle click", () => {
    wrap(
      <Accordion>
        <AccordionWithControls value="item-1" label="Item Label">
          Panel content
        </AccordionWithControls>
      </Accordion>,
    );
    fireEvent.click(screen.getByLabelText("toggle"));
    expect(screen.getByText("Panel content")).toBeTruthy();
  });

  it("renders multiple items in an Accordion", () => {
    wrap(
      <Accordion>
        <AccordionWithControls value="item-1" label="First Item">
          First panel
        </AccordionWithControls>
        <AccordionWithControls value="item-2" label="Second Item">
          Second panel
        </AccordionWithControls>
      </Accordion>,
    );
    expect(screen.getByText("First Item")).toBeTruthy();
    expect(screen.getByText("Second Item")).toBeTruthy();
  });

  it("item uses Accordion Input chrome", () => {
    const { container } = wrap(
      <Accordion>
        <AccordionWithControls value="item-1" label="Item Label">
          Panel content
        </AccordionWithControls>
      </Accordion>,
    );
    const item = container.querySelector(".mantine-Accordion-item");
    expect(item?.className).toContain("rounded-lg");
    expect(item?.className).toContain("bg-ground/80");
    expect(item?.className).toContain("backdrop-blur-[10px]");
    expect(item?.className).toContain("border-primary/30");
    expect(item?.className).not.toContain("bg-background");
    expect(item?.className).not.toContain("bg-input");
  });

  it("header label uses readable section type, not italic field label", () => {
    const { container } = wrap(
      <Accordion>
        <AccordionWithControls value="item-1" label="Item Label">
          Panel content
        </AccordionWithControls>
      </Accordion>,
    );
    const label = container.querySelector(".mantine-Accordion-label");
    const control = container.querySelector(".mantine-Accordion-control");
    expect(label?.className).toContain("text-foreground");
    expect(label?.className).toContain("font-sans");
    expect(label?.className).toContain("text-sm");
    expect(label?.className).toContain("not-italic");
    expect(label?.className).toContain("items-center");
    expect(control?.className).toContain("flex");
    expect(control?.className).toContain("items-center");
  });

  it("toggle chevron uses muted primary, not orange hover", () => {
    wrap(
      <Accordion>
        <AccordionWithControls value="item-1" label="Item Label">
          Panel content
        </AccordionWithControls>
      </Accordion>,
    );
    const toggle = screen.getByLabelText("toggle");
    expect(toggle.className).toContain("text-primary/40");
    expect(toggle.className).toContain("flex");
    expect(toggle.className).toContain("items-center");
    expect(toggle.className).toContain("[&_svg]:block");
    expect(toggle.className).not.toContain("secondary-light");
  });

  it("open item uses border-primary with no secondary-light hover", () => {
    const { container } = wrap(
      <Accordion>
        <AccordionWithControls value="item-1" label="Item Label">
          Panel content
        </AccordionWithControls>
      </Accordion>,
    );
    fireEvent.click(screen.getByLabelText("toggle"));
    const item = container.querySelector(".mantine-Accordion-item");
    expect(item?.className).toContain("data-[active]:border-primary");
    expect(item?.className).not.toContain("secondary-light");
  });

  it("danger variant uses danger border, not orange hover", () => {
    const { container } = wrap(
      <Accordion>
        <AccordionWithControls
          value="item-1"
          label="Item Label"
          variant="danger"
        >
          Panel content
        </AccordionWithControls>
      </Accordion>,
    );
    const item = container.querySelector(".mantine-Accordion-item");
    expect(item?.className).toContain("border-danger/75");
    expect(item?.className).not.toContain("hover:border-secondary-light");
  });

  it("passes axe accessibility check", async () => {
    const { container } = wrap(
      <Accordion>
        <AccordionWithControls
          value="item-1"
          label="Item Label"
          controls={<button type="button">Edit</button>}
        >
          Panel content
        </AccordionWithControls>
      </Accordion>,
    );
    expect(await axe(container)).toHaveNoViolations();
  });
});
