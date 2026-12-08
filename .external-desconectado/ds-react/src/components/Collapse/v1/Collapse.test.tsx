import { describe, it, expect } from "vitest";
import { render, screen } from "@testing-library/react";
import { MantineProvider } from "@mantine/core";
import { axe } from "vitest-axe";
import { Collapse } from "./Collapse";
import React from "react";

const wrap = (ui: React.ReactElement) =>
  render(<MantineProvider>{ui}</MantineProvider>);

describe("Collapse v1", () => {
  it("renders children when open", () => {
    wrap(<Collapse in>Collapse content</Collapse>);
    expect(screen.getByText("Collapse content")).toBeTruthy();
  });

  it("keeps children mounted but visually collapsed when closed", () => {
    wrap(<Collapse in={false}>Collapse content</Collapse>);
    const root = screen.getByText("Collapse content");
    expect(root.getAttribute("style")).toContain("height: 0px");
  });

  it("forwards transitionDuration and transitionTimingFunction", () => {
    wrap(
      <Collapse in transitionDuration={500} transitionTimingFunction="linear">
        Collapse content
      </Collapse>,
    );
    const root = screen.getByText("Collapse content");
    expect(root.getAttribute("style")).toContain("500ms");
    expect(root.getAttribute("style")).toContain("linear");
  });

  it("passes axe accessibility check when open", async () => {
    const { container } = wrap(<Collapse in>Collapse content</Collapse>);
    expect(await axe(container)).toHaveNoViolations();
  });
});
