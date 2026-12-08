import { describe, it, expect, vi } from "vitest";
import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { MantineProvider } from "@mantine/core";
import { axe } from "vitest-axe";
import { Radio, RadioGroup } from "./Radio";
import styles from "./Radio.module.css";
import React from "react";

const wrap = (ui: React.ReactElement) =>
  render(<MantineProvider>{ui}</MantineProvider>);

describe("Radio v1", () => {
  it("renders with label", () => {
    wrap(<Radio label="Option A" />);
    expect(screen.getByText("Option A")).toBeTruthy();
  });

  it("input has type radio", () => {
    wrap(<Radio label="Option A" />);
    expect((screen.getByRole("radio") as HTMLInputElement).type).toBe("radio");
  });

  it("renders in checked state with defaultChecked", () => {
    wrap(<Radio label="Option A" defaultChecked />);
    expect((screen.getByRole("radio") as HTMLInputElement).checked).toBe(true);
  });

  it("unchecked circle uses Checkbox holographic chrome, not pending-card glass", () => {
    const { container } = wrap(<Radio label="Option A" />);
    const inner = container.querySelector(".mantine-Radio-inner");
    expect(inner?.className).toContain("rounded-full");
    expect(inner?.className).toContain("border-primary/15");
    expect(inner?.className).not.toContain("border-white/30");
    expect(inner?.className).not.toContain("bg-black/40");
    expect(inner?.className).not.toContain("backdrop-blur-sm");
    expect(inner?.className).not.toContain("outline");
    expect(inner?.className).not.toContain("hover:bg-primary");
    expect(inner?.className).not.toContain("hover:border-secondary-light");
    expect(inner?.className).not.toContain("secondary-light");
  });

  it("checked circle uses the Checkbox wash, not a solid accent fill", () => {
    const { container } = wrap(<Radio label="Option A" defaultChecked />);
    const inner = container.querySelector(".mantine-Radio-inner");
    expect(inner?.className).toContain("has-[:checked]:bg-primary/10");
    expect(inner?.className).toContain("has-[:checked]:border-primary");
    expect(inner?.className).not.toContain("group-has-[:checked]:bg-primary");
  });

  it("danger checked wash uses danger, not primary", () => {
    const { container } = wrap(
      <Radio label="Danger" variant="danger" defaultChecked />,
    );
    const inner = container.querySelector(".mantine-Radio-inner");
    expect(inner?.className).toContain("has-[:checked]:bg-danger/10");
    expect(inner?.className).toContain("has-[:checked]:border-danger");
    expect(inner?.className).not.toContain("has-[:checked]:bg-primary/10");
  });

  it("inner and icon use CSS module classes for glow", () => {
    const { container } = wrap(<Radio label="Option A" defaultChecked />);
    const inner = container.querySelector(".mantine-Radio-inner");
    const icon = container.querySelector(".mantine-Radio-icon");
    expect(inner?.className).toContain(styles.inner);
    expect(icon?.getAttribute("class")).toContain(styles.icon);
  });

  it("strips Mantine focus ring via unstyled", () => {
    const { container } = wrap(<Radio label="Option A" />);
    const radio = screen.getByRole("radio");
    expect(radio.className).not.toContain("mantine-focus-auto");
    expect(radio.className).not.toContain("mantine-focus-always");
    const root = container.querySelector(".mantine-Radio-root");
    expect(root?.className).not.toContain("mantine-focus-auto");
  });

  it("radio input has no Tailwind outline class", () => {
    wrap(<Radio label="Option A" />);
    const radio = screen.getByRole("radio");
    expect(radio.className.split(/\s+/)).not.toContain("outline");
    expect(radio.className.split(/\s+/)).not.toContain("outline-none");
  });

  it("label uses mono type matching Checkbox, not italic or orange hover", () => {
    const { container } = wrap(<Radio label="Label" />);
    const label = container.querySelector(".mantine-Radio-label");
    expect(label?.className).toContain("font-mono");
    expect(label?.className).toContain("not-italic");
    expect(label?.className.split(/\s+/)).not.toContain("italic");
    expect(label?.className).not.toContain("secondary-light");
  });

  it("renders all 3 variants without error", () => {
    const variants = ["default", "danger", "positive"] as const;
    for (const variant of variants) {
      const { unmount } = wrap(<Radio label={variant} variant={variant} />);
      expect(screen.getByText(variant)).toBeTruthy();
      unmount();
    }
  });

  it("root has variant class for CSS module scoping", () => {
    const { container } = wrap(<Radio label="Default" />);
    const root = container.querySelector(".mantine-Radio-root");
    expect(root?.className).toContain("default");
  });

  it("danger variant: root has danger class", () => {
    const { container } = wrap(<Radio label="Danger" variant="danger" />);
    const root = container.querySelector(".mantine-Radio-root");
    expect(root?.className).toContain("danger");
  });

  it("error prop: root has danger class via activeVariant", () => {
    const { container } = wrap(<Radio label="Radio" error="Required." />);
    const root = container.querySelector(".mantine-Radio-root");
    expect(root?.className).toContain("danger");
  });

  it("sm size sets --radio-size on the root and text-xs on the label", () => {
    const { container } = wrap(<Radio label="Small" size="sm" />);
    const root = container.querySelector(".mantine-Radio-root") as HTMLElement;
    const label = container.querySelector(".mantine-Radio-label");
    expect(root.style.getPropertyValue("--radio-size")).toBe("1rem");
    expect(label?.className).toContain("text-xs");
  });

  it("md size sets --radio-size on the root", () => {
    const { container } = wrap(<Radio label="Medium" />);
    const root = container.querySelector(".mantine-Radio-root") as HTMLElement;
    expect(root.style.getPropertyValue("--radio-size")).toBe("1.25rem");
  });

  it("falls back to md for a size outside the union", () => {
    const { container } = wrap(<Radio label="Xs" size={"xs" as never} />);
    const root = container.querySelector(".mantine-Radio-root") as HTMLElement;
    expect(root.style.getPropertyValue("--radio-size")).toBe("1.25rem");
  });

  it("inputPosition=right: inner has !order-2, labelWrapper has !order-1", () => {
    const { container } = wrap(<Radio label="Right" inputPosition="right" />);
    const inner = container.querySelector(".mantine-Radio-inner");
    const labelWrapper = container.querySelector(".mantine-Radio-labelWrapper");
    expect(inner?.className).toContain("!order-2");
    expect(labelWrapper?.className).toContain("!order-1");
  });

  it("error renders error message", () => {
    wrap(<Radio label="Radio" error="This field is required" />);
    expect(screen.getByText("This field is required")).toBeTruthy();
  });

  it("disabled prevents interaction", async () => {
    const onChange = vi.fn();
    wrap(<Radio label="Option A" disabled onChange={onChange} />);
    const radio = screen.getByRole("radio");
    await userEvent.click(radio);
    expect(onChange).not.toHaveBeenCalled();
  });

  it("inner has group-has-[:disabled]:opacity-30 for disabled styling", () => {
    const { container } = wrap(<Radio label="Disabled" disabled />);
    const inner = container.querySelector(".mantine-Radio-inner");
    expect(inner?.className).toContain("group-has-[:disabled]:opacity-30");
  });

  it("root has pointer-events-none when disabled", () => {
    const { container } = wrap(<Radio label="Disabled" disabled />);
    const root = container.querySelector(".mantine-Radio-root");
    expect(root?.className).toContain("pointer-events-none");
  });

  it("renders icon beside label when icon prop is provided", () => {
    wrap(<Radio label="With icon" icon="star" />);
    expect(screen.getByText("With icon")).toBeTruthy();
  });

  it("RadioGroup keeps a single selected value", async () => {
    const user = userEvent.setup();
    wrap(
      <RadioGroup name="framework" defaultValue="react">
        <Radio value="react" label="React" />
        <Radio value="vue" label="Vue" />
      </RadioGroup>,
    );
    const react = screen.getByRole("radio", { name: "React" });
    const vue = screen.getByRole("radio", { name: "Vue" });
    expect(react).toHaveProperty("checked", true);
    expect(vue).toHaveProperty("checked", false);
    await user.click(vue);
    expect(react).toHaveProperty("checked", false);
    expect(vue).toHaveProperty("checked", true);
    expect(react).toHaveProperty("name", "framework");
    expect(vue).toHaveProperty("name", "framework");
  });

  it("keyboard space selects a focused radio in a group", async () => {
    const user = userEvent.setup();
    wrap(
      <RadioGroup name="choice">
        <Radio value="a" label="Alpha" />
        <Radio value="b" label="Beta" />
      </RadioGroup>,
    );
    const beta = screen.getByRole("radio", { name: "Beta" });
    beta.focus();
    await user.keyboard(" ");
    expect(beta).toHaveProperty("checked", true);
  });

  it("passes axe accessibility check", async () => {
    const { container } = wrap(<Radio label="Option A" />);
    expect(await axe(container)).toHaveNoViolations();
  });
});
