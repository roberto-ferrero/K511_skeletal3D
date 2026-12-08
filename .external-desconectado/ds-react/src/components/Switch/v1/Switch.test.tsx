import { describe, it, expect, vi } from "vitest";
import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { MantineProvider } from "@mantine/core";
import { axe } from "vitest-axe";
import { Switch } from "./Switch";
import styles from "./Switch.module.css";
import React from "react";

const wrap = (ui: React.ReactElement) =>
  render(<MantineProvider>{ui}</MantineProvider>);

describe("Switch v1", () => {
  it("renders with label", () => {
    wrap(<Switch label="Enable notifications" />);
    expect(screen.getByText("Enable notifications")).toBeTruthy();
  });

  it("renders in checked state with defaultChecked", () => {
    wrap(<Switch label="Enable notifications" defaultChecked />);
    expect((screen.getByRole("switch") as HTMLInputElement).checked).toBe(true);
  });

  it("renders all 3 variants without error", () => {
    const variants = ["default", "danger", "positive"] as const;
    for (const variant of variants) {
      const { unmount } = wrap(<Switch label={variant} variant={variant} />);
      expect(screen.getByText(variant)).toBeTruthy();
      unmount();
    }
  });

  it("checked track uses the Figma cyan fill", () => {
    const { container } = wrap(<Switch label="Default" defaultChecked />);
    const track = container.querySelector(".mantine-Switch-track");
    expect(track?.className).toContain("group-has-[:checked]:bg-primary/15");
    expect(track?.className).toContain(
      "group-has-[:checked]:border-primary/90",
    );
    expect(track?.className).not.toContain("group-hover:bg-secondary");
  });

  it("root has variant class for CSS module scoping", () => {
    const { container } = wrap(<Switch label="Default" />);
    const root = container.querySelector(".mantine-Switch-root");
    expect(root?.className).toContain("default");
  });

  it("danger variant: root has danger class", () => {
    const { container } = wrap(<Switch label="Danger" variant="danger" />);
    const root = container.querySelector(".mantine-Switch-root");
    expect(root?.className).toContain("danger");
  });

  it("error prop: root has danger class via activeVariant", () => {
    const { container } = wrap(
      <Switch label="Switch" error="This field is required" />,
    );
    const root = container.querySelector(".mantine-Switch-root");
    expect(root?.className).toContain("danger");
  });

  it("label uses the mono form style", () => {
    const { container } = wrap(<Switch label="Label" />);
    const label = container.querySelector(".mantine-Switch-label");
    expect(label?.className).toContain("font-mono");
    expect(label?.className).toContain("not-italic");
  });

  it("md track is the 44px Figma pill and sm uses the compact track", () => {
    const md = wrap(<Switch label="Medium" />);
    expect(
      md.container.querySelector(".mantine-Switch-track")?.className,
    ).toContain(styles.track);
    md.unmount();
    const sm = wrap(<Switch label="Small" size="sm" />);
    expect(
      sm.container.querySelector(".mantine-Switch-track")?.className,
    ).toContain(styles.trackSm);
  });

  it("inputPosition=right: track has order-2, labelWrapper has order-1", () => {
    const { container } = wrap(<Switch label="Right" inputPosition="right" />);
    const track = container.querySelector(".mantine-Switch-track");
    const labelWrapper = container.querySelector(
      ".mantine-Switch-labelWrapper",
    );
    expect(track?.className).toContain("order-2");
    expect(labelWrapper?.className).toContain("order-1");
  });

  it("error renders error message", () => {
    wrap(<Switch label="Switch" error="This field is required" />);
    expect(screen.getByText("This field is required")).toBeTruthy();
  });

  it("disabled prevents interaction", async () => {
    const onChange = vi.fn();
    wrap(<Switch label="Enable notifications" disabled onChange={onChange} />);
    const switchInput = screen.getByRole("switch");
    await userEvent.click(switchInput);
    expect(onChange).not.toHaveBeenCalled();
  });

  it("body has group-has-[:disabled]:opacity-30 for disabled styling", () => {
    const { container } = wrap(<Switch label="Disabled" disabled />);
    const body = container.querySelector(".mantine-Switch-body");
    expect(body?.className).toContain("group-has-[:disabled]:opacity-30");
  });

  it("root has pointer-events-none when disabled", () => {
    const { container } = wrap(<Switch label="Disabled" disabled />);
    const root = container.querySelector(".mantine-Switch-root");
    expect(root?.className).toContain("pointer-events-none");
  });

  it("renders thumb with icon when icon prop is provided", () => {
    const { container } = wrap(<Switch label="With Icon" icon="check" />);
    const thumb = container.querySelector(".mantine-Switch-thumb");
    expect(thumb?.children.length).toBeGreaterThan(0);
  });

  it("passes axe accessibility check", async () => {
    const { container } = wrap(<Switch label="Enable notifications" />);
    expect(await axe(container)).toHaveNoViolations();
  });
});
