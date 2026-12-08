import { describe, it, expect, vi } from "vitest";
import { render, screen, fireEvent } from "@testing-library/react";
import { MantineProvider } from "@mantine/core";
import { axe } from "vitest-axe";
import {
  SegmentedControl,
  type SegmentedControlVariant,
} from "./SegmentedControl";
import React from "react";

const wrap = (ui: React.ReactElement) =>
  render(<MantineProvider>{ui}</MantineProvider>);

const data = [
  { value: "grid", label: "Grid" },
  { value: "list", label: "List" },
];

const cmsData = [
  { value: "design", label: "Diseño" },
  { value: "sitemap", label: "Sitemap" },
  { value: "code", label: "Código" },
];

describe("SegmentedControl v1", () => {
  it("renders every item label", () => {
    wrap(<SegmentedControl data={data} />);
    expect(screen.getByText("Grid")).toBeTruthy();
    expect(screen.getByText("List")).toBeTruthy();
  });

  it("fires onChange with the clicked item value", () => {
    const onChange = vi.fn();
    wrap(<SegmentedControl data={data} value="grid" onChange={onChange} />);
    fireEvent.click(screen.getByText("List"));
    expect(onChange).toHaveBeenCalledWith("list");
  });

  it("does not fire onChange for a disabled item", () => {
    const onChange = vi.fn();
    wrap(
      <SegmentedControl
        data={[
          { value: "grid", label: "Grid" },
          { value: "list", label: "List", disabled: true },
        ]}
        value="grid"
        onChange={onChange}
      />,
    );
    fireEvent.click(screen.getByText("List"));
    expect(onChange).not.toHaveBeenCalled();
  });

  it("renders an icon when an item provides one", () => {
    const { container } = wrap(
      <SegmentedControl
        data={[{ value: "grid", icon: "grid-2x2", label: "Grid" }]}
      />,
    );
    const label = container.querySelector(".mantine-SegmentedControl-label");
    expect(label?.querySelector(".flex.items-center")).toBeTruthy();
  });

  it("renders all variants without error", () => {
    const variants: SegmentedControlVariant[] = [
      "default",
      "primary",
      "secondary",
      "danger",
      "positive",
      "accent",
    ];
    for (const variant of variants) {
      const { unmount } = wrap(
        <SegmentedControl data={data} variant={variant} />,
      );
      expect(screen.getByText("Grid")).toBeTruthy();
      unmount();
    }
  });

  it("active item uses the primary gradient, border, and selected semantics", () => {
    const { container } = wrap(
      <SegmentedControl data={cmsData} variant="primary" value="design" />,
    );
    const label = container.querySelector(
      ".mantine-SegmentedControl-label[data-active]",
    );
    expect(label?.className).toContain("data-[active]:from-primary/28");
    expect(label?.className).toContain("data-[active]:to-primary/10");
    expect(label?.className).toContain("data-[active]:border-primary/50");
    expect(label?.className).toContain("data-[active]:bg-gradient-to-b");
    expect(label?.className).toContain("data-[active]:font-semibold");
    expect(label?.className).toContain("data-[active]:text-foreground");
    expect(
      screen.getByText("Diseño").closest("[aria-current='true']"),
    ).toBeTruthy();
  });

  it("idle items use muted text without fill", () => {
    const { container } = wrap(
      <SegmentedControl data={cmsData} variant="primary" value="design" />,
    );
    const idle = Array.from(
      container.querySelectorAll(".mantine-SegmentedControl-label"),
    ).find((node) => !node.hasAttribute("data-active"));
    expect(idle?.className).toContain("text-foreground/60");
    expect(idle?.className).toContain("hover:text-foreground");
    expect(idle?.className).toContain("font-medium");
    expect(idle?.className).toContain("border-transparent");
    expect(idle?.className).toContain("px-2.5");
    expect(idle?.className).toContain("py-1.5");
    expect(idle?.className).toContain("rounded-lg");
    expect(idle?.getAttribute("data-active")).toBeNull();
  });

  it("strips Mantine focus ring via unstyled", () => {
    const { container } = wrap(<SegmentedControl data={data} value="grid" />);
    const root = container.querySelector(".mantine-SegmentedControl-root");
    expect(root?.className).not.toContain("mantine-focus-auto");
    expect(root?.className).not.toContain("mantine-focus-always");
    const label = container.querySelector(".mantine-SegmentedControl-label");
    expect(label?.className).not.toContain("mantine-focus-auto");
    expect(label?.className.split(/\s+/).includes("outline")).toBe(false);
  });

  it("applies the default gap on the root", () => {
    const { container } = wrap(<SegmentedControl data={data} />);
    const root = container.querySelector(".mantine-SegmentedControl-root");
    expect(root?.className).toContain("flex");
    expect(root?.className).toContain("items-center");
    expect(root?.className).toContain("gap-1");
  });

  it("applies a custom gap on the root", () => {
    const { container } = wrap(<SegmentedControl data={data} gap="lg" />);
    const root = container.querySelector(".mantine-SegmentedControl-root");
    expect(root?.className).toContain("gap-lg");
    expect(root?.className).not.toContain("gap-1");
  });

  it("renders a label when provided", () => {
    wrap(<SegmentedControl data={data} label="Alignment" />);
    expect(screen.getByText("Alignment")).toBeTruthy();
  });

  it("does not render a field label element when omitted", () => {
    const { container } = wrap(<SegmentedControl data={data} />);
    const labels = container.querySelectorAll("label");
    expect(labels.length).toBe(data.length);
  });

  it("icons appearance groups cells in a 32px well with no gap", () => {
    const { container } = wrap(
      <SegmentedControl
        appearance="icons"
        gap="lg"
        value="grid"
        data={[
          { value: "grid", icon: "grid-2x2" },
          { value: "list", icon: "menu" },
        ]}
      />,
    );
    const root = container.querySelector(".mantine-SegmentedControl-root");
    expect(root?.getAttribute("data-appearance")).toBe("icons");
    expect(root?.className).toContain("overflow-hidden");
    expect(root?.className).toContain("rounded-lg");
    expect(root?.className).toContain("border-foreground/10");
    expect(root?.className).toContain("gap-0");
    expect(root?.className).not.toContain("gap-lg");
    const idle = Array.from(
      container.querySelectorAll(".mantine-SegmentedControl-label"),
    ).find((node) => !node.hasAttribute("data-active"));
    expect(idle?.className).toContain("size-8");
    expect(idle?.className).toContain("rounded-none");
    expect(idle?.className).toContain("bg-ground/80");
    expect(idle?.className).toContain("text-foreground/40");
  });

  it("keeps native radios in the accessibility tree but visually hidden", () => {
    const { container } = wrap(
      <SegmentedControl data={cmsData} variant="primary" value="design" />,
    );
    const radios = screen.getAllByRole("radio");
    expect(radios).toHaveLength(cmsData.length);
    expect((radios[0] as HTMLInputElement).type).toBe("radio");
    expect((radios[0] as HTMLInputElement).checked).toBe(true);
    const nativeInputs = container.querySelectorAll(
      ".mantine-SegmentedControl-input",
    );
    expect(nativeInputs).toHaveLength(cmsData.length);
    nativeInputs.forEach((input) => {
      expect(input.className).toContain("sr-only");
    });
    expect(container.querySelectorAll('input[type="checkbox"]')).toHaveLength(
      0,
    );
  });

  it("passes axe accessibility check", async () => {
    const { container } = wrap(<SegmentedControl data={data} value="grid" />);
    expect(await axe(container)).toHaveNoViolations();
  });
});
