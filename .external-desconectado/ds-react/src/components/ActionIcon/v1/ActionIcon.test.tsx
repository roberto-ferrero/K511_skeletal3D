import { describe, it, expect, vi } from "vitest";
import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { MantineProvider } from "@mantine/core";
import { axe } from "vitest-axe";
import { ActionIcon } from "./ActionIcon";
import React from "react";

const wrap = (ui: React.ReactElement) =>
  render(<MantineProvider>{ui}</MantineProvider>);

describe("ActionIcon v1", () => {
  it("renders a button element (happy path)", () => {
    wrap(<ActionIcon icon="x" aria-label="close" />);
    expect(screen.getByRole("button")).toBeTruthy();
  });

  it("renders with icon prop without error", () => {
    const { container } = wrap(<ActionIcon icon="star" aria-label="star" />);
    expect(container.querySelector("button")).toBeTruthy();
  });

  it("strips Mantine focus ring via unstyled", () => {
    const { container } = wrap(<ActionIcon icon="x" aria-label="close" />);
    const btn = container.querySelector("button");
    expect(btn?.className).not.toContain("mantine-focus-auto");
    expect(btn?.className).not.toContain("mantine-focus-always");
  });

  it("primary hover intensifies primary, not secondary", () => {
    const { container } = wrap(
      <ActionIcon
        icon="x"
        variant="primary"
        buttonType="button"
        aria-label="x"
      />,
    );
    const btn = container.querySelector("button");
    expect(btn?.className).toContain("hover:shadow-glow-primary");
    expect(btn?.className).toContain("hover:border-primary");
    expect(btn?.className).toContain("text-primary");
    expect(btn?.className).not.toContain("hover:text-primary-light");
    expect(btn?.className).not.toContain("hover:border-secondary-light");
    expect(btn?.className).not.toContain("hover:shadow-glow-secondary");
  });

  it("danger hover intensifies danger, not secondary", () => {
    const { container } = wrap(
      <ActionIcon
        icon="x"
        variant="danger"
        buttonType="button"
        aria-label="x"
      />,
    );
    const btn = container.querySelector("button");
    expect(btn?.className).toContain("hover:shadow-glow-danger");
    expect(btn?.className).toContain("hover:border-danger");
    expect(btn?.className).not.toContain("hover:border-secondary-light");
    expect(btn?.className).not.toContain("hover:shadow-glow-secondary");
  });

  it("positive hover intensifies positive, not secondary", () => {
    const { container } = wrap(
      <ActionIcon
        icon="x"
        variant="positive"
        buttonType="button"
        aria-label="x"
      />,
    );
    const btn = container.querySelector("button");
    expect(btn?.className).toContain("hover:shadow-glow-positive");
    expect(btn?.className).not.toContain("hover:shadow-glow-secondary");
  });

  it("default hover uses foreground wash, not secondary", () => {
    const { container } = wrap(
      <ActionIcon
        icon="x"
        variant="default"
        buttonType="button"
        aria-label="x"
      />,
    );
    const btn = container.querySelector("button");
    expect(btn?.className).toContain("hover:bg-foreground/10");
    expect(btn?.className).not.toContain("hover:border-secondary-light");
    expect(btn?.className).not.toContain("hover:shadow-glow-secondary");
  });

  it("borderless default type uses variant icon glow, not secondary", () => {
    const { container } = wrap(
      <ActionIcon icon="x" variant="primary" aria-label="x" />,
    );
    const svg = container.querySelector("svg");
    expect(svg?.getAttribute("class")).toContain(
      "group-hover/ai:drop-shadow-glow-primary",
    );
    expect(svg?.getAttribute("class")).not.toContain(
      "drop-shadow-glow-secondary",
    );
  });

  it("no variant: outer span has primary class (primary is default)", () => {
    const { container } = wrap(<ActionIcon icon="x" aria-label="x" />);
    const span = container.querySelector("span");
    expect(span?.className).toContain("primary");
  });

  it("default variant: outer span has default class", () => {
    const { container } = wrap(
      <ActionIcon icon="x" variant="default" aria-label="x" />,
    );
    const span = container.querySelector("span");
    expect(span?.className).toContain("default");
  });

  it("primary variant: outer span has primary class", () => {
    const { container } = wrap(
      <ActionIcon icon="x" variant="primary" aria-label="x" />,
    );
    const span = container.querySelector("span");
    expect(span?.className).toContain("primary");
  });

  it("danger variant: outer span has danger class", () => {
    const { container } = wrap(
      <ActionIcon icon="x" variant="danger" aria-label="x" />,
    );
    const span = container.querySelector("span");
    expect(span?.className).toContain("danger");
  });

  it("positive variant: outer span has positive class", () => {
    const { container } = wrap(
      <ActionIcon icon="x" variant="positive" aria-label="x" />,
    );
    const span = container.querySelector("span");
    expect(span?.className).toContain("positive");
  });

  it("centers the glyph by removing the icon slot box", () => {
    const { container } = wrap(<ActionIcon icon="x" aria-label="x" />);
    const btn = container.querySelector("button");
    const iconSlot = container.querySelector(".mantine-ActionIcon-icon");
    const svg = container.querySelector("svg");
    expect(btn?.className).toContain("inline-grid");
    expect(btn?.className).toContain("place-items-center");
    expect(btn?.className).toContain("leading-[0]");
    expect(iconSlot?.className).toContain("contents");
    expect(iconSlot?.className).not.toContain("block");
    expect(svg?.getAttribute("class")).toContain("block");
    expect(svg?.getAttribute("class")).toContain("w-5");
  });

  it("xs size: root has p-xxs class and icon has w-3 h-3 class", () => {
    const { container } = wrap(
      <ActionIcon icon="x" size="xs" aria-label="x" />,
    );
    const btn = container.querySelector("button");
    const svg = container.querySelector("svg");
    expect(btn?.className).toContain("p-xxs");
    expect(svg?.getAttribute("class")).toContain("w-3");
    expect(svg?.getAttribute("class")).toContain("block");
    expect(svg?.getAttribute("class")).toContain("shrink-0");
  });

  it("sm size: root has p-xs class", () => {
    const { container } = wrap(
      <ActionIcon icon="x" size="sm" aria-label="x" />,
    );
    const btn = container.querySelector("button");
    expect(btn?.className).toContain("p-xs");
  });

  it("md size: root has p-sm class", () => {
    const { container } = wrap(
      <ActionIcon icon="x" size="md" aria-label="x" />,
    );
    const btn = container.querySelector("button");
    expect(btn?.className).toContain("p-sm");
  });

  it("lg size: icon has w-6 h-6 class", () => {
    const { container } = wrap(
      <ActionIcon icon="x" size="lg" aria-label="x" />,
    );
    const svg = container.querySelector("svg");
    expect(svg?.getAttribute("class")).toContain("w-6");
  });

  it("is disabled when disabled prop is set", () => {
    wrap(<ActionIcon icon="x" disabled aria-label="close" />);
    expect((screen.getByRole("button") as HTMLButtonElement).disabled).toBe(
      true,
    );
  });

  it("disabled: root has opacity-30 class", () => {
    const { container } = wrap(
      <ActionIcon icon="x" disabled aria-label="close" />,
    );
    const btn = container.querySelector("button");
    expect(btn?.className).toContain("opacity-30");
  });

  it("does not fire onClick when disabled", async () => {
    const onClick = vi.fn();
    wrap(<ActionIcon icon="x" disabled onClick={onClick} aria-label="close" />);
    await userEvent.click(screen.getByRole("button"));
    expect(onClick).not.toHaveBeenCalled();
  });

  it("fires onClick when clicked", async () => {
    const onClick = vi.fn();
    wrap(<ActionIcon icon="x" onClick={onClick} aria-label="close" />);
    await userEvent.click(screen.getByRole("button"));
    expect(onClick).toHaveBeenCalledOnce();
  });

  it("renders all variants without errors", () => {
    const variants = ["default", "primary", "danger", "positive"] as const;
    for (const variant of variants) {
      const { unmount } = wrap(
        <ActionIcon icon="x" variant={variant} aria-label={variant} />,
      );
      expect(screen.getByRole("button")).toBeTruthy();
      unmount();
    }
  });

  it('buttonType="button": root does not have !border-transparent class', () => {
    const { container } = wrap(
      <ActionIcon icon="x" buttonType="button" aria-label="x" />,
    );
    const btn = container.querySelector("button");
    expect(btn?.className).not.toContain("!border-transparent");
  });

  it('buttonType="default": root has !border-transparent class', () => {
    const { container } = wrap(
      <ActionIcon icon="x" buttonType="default" aria-label="x" />,
    );
    const btn = container.querySelector("button");
    expect(btn?.className).toContain("!border-transparent");
  });

  it("default buttonType is default: root has !border-transparent class when prop omitted", () => {
    const { container } = wrap(<ActionIcon icon="x" aria-label="x" />);
    const btn = container.querySelector("button");
    expect(btn?.className).toContain("!border-transparent");
  });

  it("passes axe accessibility check", async () => {
    const { container } = wrap(
      <ActionIcon icon="x" aria-label="close dialog" />,
    );
    expect(await axe(container)).toHaveNoViolations();
  });

  it('appearance="module": size-16, rounded-2xl, centered icon', () => {
    const { container } = wrap(
      <ActionIcon
        appearance="module"
        icon="image"
        variant="primary"
        aria-label="CMS"
      />,
    );
    const btn = container.querySelector("button");
    const svg = container.querySelector("svg");
    expect(btn?.className).toContain("size-16");
    expect(btn?.className).toContain("rounded-2xl");
    expect(btn?.className).toContain("inline-grid");
    expect(btn?.className).toContain("place-items-center");
    expect(svg?.getAttribute("class")).toContain("block");
    expect(svg?.getAttribute("class")).toContain("shrink-0");
  });
});
