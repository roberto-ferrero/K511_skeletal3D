import { describe, it, expect } from "vitest";
import { render } from "@testing-library/react";
import { MantineProvider } from "@mantine/core";
import { axe } from "vitest-axe";
import { ColorSwatch } from "./ColorSwatch";
import React from "react";

const wrap = (ui: React.ReactElement) =>
  render(<MantineProvider>{ui}</MantineProvider>);

describe("ColorSwatch v1", () => {
  it("renders at the md default size (24px / 1.5rem)", () => {
    const { container } = wrap(<ColorSwatch color="#e64980" />);
    const root = container.querySelector(".mantine-ColorSwatch-root");
    expect(root?.getAttribute("style")).toContain("--cs-size: calc(1.5rem");
  });

  it("size lg renders at 32px / 2rem", () => {
    const { container } = wrap(<ColorSwatch color="#e64980" size="lg" />);
    const root = container.querySelector(".mantine-ColorSwatch-root");
    expect(root?.getAttribute("style")).toContain("--cs-size: calc(2rem");
  });

  it("forwards withShadow unchanged", () => {
    const { container } = wrap(
      <ColorSwatch color="#e64980" withShadow={false} />,
    );
    const root = container.querySelector(".mantine-ColorSwatch-root");
    expect(root?.className).toBeTruthy();
    expect(
      root?.querySelector(".mantine-ColorSwatch-shadowOverlay"),
    ).toBeNull();
  });

  it("forwards a custom radius unchanged", () => {
    const { container } = wrap(<ColorSwatch color="#e64980" radius="sm" />);
    const root = container.querySelector(".mantine-ColorSwatch-root");
    expect(root?.getAttribute("style")).toContain("--cs-radius");
  });

  it("applies the DS border class to the root", () => {
    const { container } = wrap(<ColorSwatch color="#e64980" />);
    const root = container.querySelector(".mantine-ColorSwatch-root");
    expect(root?.className).toContain("border-foreground/20");
  });

  it("passes axe accessibility check", async () => {
    const { container } = wrap(<ColorSwatch color="#e64980" />);
    expect(await axe(container)).toHaveNoViolations();
  });
});
