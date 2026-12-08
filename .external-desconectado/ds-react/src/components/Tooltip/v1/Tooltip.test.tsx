import { describe, it, expect } from "vitest";
import { render, screen } from "@testing-library/react";
import { MantineProvider } from "@mantine/core";
import { axe } from "vitest-axe";
import { Tooltip, type TooltipVariant } from "./Tooltip";
import React from "react";

const wrap = (ui: React.ReactElement) =>
  render(<MantineProvider>{ui}</MantineProvider>);

const VARIANT_BORDERS: Record<TooltipVariant, string> = {
  default: "border-primary/30",
  primary: "border-primary/30",
  secondary: "border-secondary/30",
  danger: "border-danger/30",
  positive: "border-positive/30",
  accent: "border-accent/30",
};

describe("Tooltip v1", () => {
  it("renders children", () => {
    wrap(
      <Tooltip label="Helpful tip">
        <button>Hover me</button>
      </Tooltip>,
    );
    expect(screen.getByRole("button", { name: "Hover me" })).toBeTruthy();
  });

  it("accepts label prop", () => {
    const { container } = wrap(
      <Tooltip label="Helpful tip">
        <button>Hover me</button>
      </Tooltip>,
    );
    expect(container).toBeTruthy();
  });

  it("shows Input chrome on the floating panel", () => {
    wrap(
      <Tooltip label="Helpful tip" opened>
        <button>Hover me</button>
      </Tooltip>,
    );
    const tooltip = screen.getByRole("tooltip");
    expect(tooltip.className).toContain("rounded-lg");
    expect(tooltip.className).toContain("border-primary/30");
    expect(tooltip.className).toContain("bg-ground/80");
    expect(tooltip.className).toContain("backdrop-blur-[10px]");
    expect(tooltip.className).toContain("text-foreground");
    expect(tooltip.className).toContain("font-sans");
    expect(tooltip.className).toContain("text-sm");
    expect(tooltip.className).toContain("px-sm");
    expect(tooltip.className).toContain("py-xs");
    expect(tooltip.className).not.toContain("shadow-glow");
    expect(tooltip.className).not.toMatch(/(^|\s)outline(\s|$)/);
    expect(tooltip.className).toContain("absolute");
    expect(tooltip.className).toContain("pointer-events-none");
    expect(tooltip.className).toContain("data-[fixed]:fixed");
  });

  it("matches the panel ground and border on the arrow", () => {
    wrap(
      <Tooltip label="Helpful tip" opened withArrow>
        <button>Hover me</button>
      </Tooltip>,
    );
    const tooltip = screen.getByRole("tooltip");
    const arrow = tooltip.querySelector("[class*='bg-ground']");
    expect(arrow?.className).toContain("absolute");
    expect(arrow?.className).toContain("bg-ground/80");
    expect(arrow?.className).toContain("border-primary/30");
    expect(arrow?.className).not.toContain("bg-primary-light");
    expect(arrow?.className).not.toContain("bg-secondary-light");
  });

  it.each(Object.entries(VARIANT_BORDERS) as [TooltipVariant, string][])(
    "applies %s border color on the panel and arrow only",
    (variant, borderClass) => {
      wrap(
        <Tooltip label="Helpful tip" opened withArrow variant={variant}>
          <button>Hover me</button>
        </Tooltip>,
      );
      const tooltip = screen.getByRole("tooltip");
      const arrow = tooltip.querySelector("[class*='bg-ground']");
      expect(tooltip.className).toContain(borderClass);
      expect(arrow?.className).toContain(borderClass);
      expect(tooltip.className).toContain("bg-ground/80");
      expect(tooltip.className).toContain("text-foreground");
      expect(tooltip.className).not.toContain("shadow-glow");
      expect(tooltip.className).not.toMatch(/(^|\s)outline(\s|$)/);
      expect(arrow?.className).toContain("bg-ground/80");
    },
  );

  it("strips Mantine chrome via unstyled", () => {
    wrap(
      <Tooltip label="Helpful tip" opened>
        <button>Hover me</button>
      </Tooltip>,
    );
    const tooltip = screen.getByRole("tooltip");
    expect(tooltip.className).not.toContain("mantine-focus-auto");
    expect(tooltip.className).not.toContain("mantine-focus-always");
  });

  it("color prop is not accepted", () => {
    // @ts-expect-error color is omitted from TooltipProps
    const _color: Parameters<typeof Tooltip>[0]["color"] = "blue";
    const _variant: Parameters<typeof Tooltip>[0]["variant"] = "danger";
    expect(_variant).toBe("danger");
  });

  it("passes axe accessibility check", async () => {
    const { container } = wrap(
      <Tooltip label="Helpful tip">
        <button>Hover me</button>
      </Tooltip>,
    );
    expect(await axe(container)).toHaveNoViolations();
  });
});
