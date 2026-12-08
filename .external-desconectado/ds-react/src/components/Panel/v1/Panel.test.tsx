import { readFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { describe, it, expect } from "vitest";
import { render, screen } from "@testing-library/react";
import { axe } from "vitest-axe";
import { Panel, type PanelVariant } from "./Panel";

const panelCss = readFileSync(
  join(dirname(fileURLToPath(import.meta.url)), "Panel.module.css"),
  "utf8",
);

describe("Panel v1", () => {
  it("renders children", () => {
    render(<Panel>Content</Panel>);
    expect(screen.getByText("Content")).toBeTruthy();
  });

  it("applies dotted pattern class when dotted", () => {
    const { container } = render(<Panel dotted>Dots</Panel>);
    const root = container.firstElementChild;
    expect(root?.className).toMatch(/dotted/);
  });

  it.each([
    "default",
    "primary",
    "secondary",
    "danger",
    "positive",
    "accent",
    "third",
  ] as PanelVariant[])("%s variant sets data attribute", (variant) => {
    const { container } = render(<Panel variant={variant}>X</Panel>);
    expect(container.firstElementChild?.getAttribute("data-tmog-variant")).toBe(
      variant,
    );
  });

  it("applies hover lift transition classes from the HTML card-glow articles", () => {
    const { container } = render(<Panel>Glow</Panel>);
    const className = container.firstElementChild?.className ?? "";
    expect(className).toContain("transition-all");
    expect(className).toContain("duration-200");
    expect(className).toContain("hover:-translate-y-0.5");
    expect(className).not.toContain("outline");
  });

  it("hover glow uses the panel accent token at 65% border and a modest outer shadow", () => {
    expect(panelCss).toContain(".root:hover");
    expect(panelCss).toContain(
      "border-color: color-mix(in srgb, var(--panel-accent) 65%, transparent)",
    );
    expect(panelCss).toContain(
      "0 0 0 1px color-mix(in srgb, var(--panel-accent) 12%, transparent)",
    );
    expect(panelCss).toContain(
      "0 10px 34px -14px color-mix(in srgb, var(--panel-accent) 90%, transparent)",
    );
  });

  it("renders as aside when as=aside", () => {
    const { container } = render(<Panel as="aside">Rail</Panel>);
    expect(container.querySelector("aside")).toBeTruthy();
  });

  it("passes axe accessibility check", async () => {
    const { container } = render(<Panel>Panel</Panel>);
    expect(await axe(container)).toHaveNoViolations();
  });
});
