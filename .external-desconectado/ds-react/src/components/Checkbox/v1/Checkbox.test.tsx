import { describe, it, expect, vi } from "vitest";
import { render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { MantineProvider } from "@mantine/core";
import { axe } from "vitest-axe";
import { Checkbox } from "./Checkbox";
import styles from "./Checkbox.module.css";
import React from "react";

const wrap = (ui: React.ReactElement) =>
  render(<MantineProvider>{ui}</MantineProvider>);

describe("Checkbox v1", () => {
  it("renders with label", () => {
    wrap(<Checkbox label="Accept terms" />);
    expect(screen.getByText("Accept terms")).toBeTruthy();
  });

  it("renders in checked state with defaultChecked", () => {
    wrap(<Checkbox label="Accept terms" defaultChecked />);
    expect((screen.getByRole("checkbox") as HTMLInputElement).checked).toBe(
      true,
    );
  });

  it("renders indeterminate state", () => {
    wrap(<Checkbox label="Partial" indeterminate />);
    expect(
      (screen.getByRole("checkbox") as HTMLInputElement).indeterminate,
    ).toBe(true);
  });

  it("renders all 3 variants without error", () => {
    const variants = ["default", "danger", "positive"] as const;
    for (const variant of variants) {
      const { unmount } = wrap(<Checkbox label={variant} variant={variant} />);
      expect(screen.getByText(variant)).toBeTruthy();
      unmount();
    }
  });

  it("sm size sets --checkbox-size on the root", () => {
    const { container } = wrap(<Checkbox label="Small" size="sm" />);
    const root = container.querySelector(
      ".mantine-Checkbox-root",
    ) as HTMLElement;
    expect(root.style.getPropertyValue("--checkbox-size")).toBe("1rem");
  });

  it("md size sets --checkbox-size on the root", () => {
    const { container } = wrap(<Checkbox label="Medium" />);
    const root = container.querySelector(
      ".mantine-Checkbox-root",
    ) as HTMLElement;
    expect(root.style.getPropertyValue("--checkbox-size")).toBe("1.25rem");
  });

  it("falls back to md for a size outside the union", () => {
    const { container } = wrap(<Checkbox label="Xs" size={"xs" as never} />);
    const root = container.querySelector(
      ".mantine-Checkbox-root",
    ) as HTMLElement;
    expect(root.style.getPropertyValue("--checkbox-size")).toBe("1.25rem");
  });

  it("caller style overrides do not drop the box size", () => {
    const { container } = wrap(
      <Checkbox label="Styled" size="sm" style={{ marginTop: 4 }} />,
    );
    const root = container.querySelector(
      ".mantine-Checkbox-root",
    ) as HTMLElement;
    expect(root.style.getPropertyValue("--checkbox-size")).toBe("1rem");
    expect(root.style.marginTop).toBe("4px");
  });

  it("inner element has CSS module inner class for glow", () => {
    const { container } = wrap(<Checkbox label="Default" />);
    const inner = container.querySelector(".mantine-Checkbox-inner");
    expect(inner?.className).toContain(styles.inner);
  });

  it("icon has CSS module icon class for checkmark glow", () => {
    const { container } = wrap(<Checkbox label="Icon" defaultChecked />);
    const icon = container.querySelector(".mantine-Checkbox-icon");
    expect(icon?.getAttribute("class")).toContain(styles.icon);
  });

  it("root has variant class for CSS module scoping", () => {
    const { container } = wrap(<Checkbox label="Default" />);
    const root = container.querySelector(".mantine-Checkbox-root");
    expect(root?.className).toContain("default");
  });

  it("default inner uses holographic primary border, not hover-to-secondary", () => {
    const { container } = wrap(<Checkbox label="Default" />);
    const inner = container.querySelector(".mantine-Checkbox-inner");
    expect(inner?.className).toContain("border-primary/15");
    expect(inner?.className).not.toContain("secondary-light");
  });

  it("label uses mono type matching Figma, not italic", () => {
    const { container } = wrap(<Checkbox label="Label" />);
    const label = container.querySelector(".mantine-Checkbox-label");
    expect(label?.className).toContain("font-mono");
    expect(label?.className).toContain("text-2xs");
    expect(label?.className).toContain("uppercase");
    expect(label?.className).toContain("tracking-ultra");
    expect(label?.className).toContain("text-foreground/70");
    expect(label?.className).toContain("not-italic");
  });

  it("danger variant: root has danger class", () => {
    const { container } = wrap(<Checkbox label="Error" variant="danger" />);
    const root = container.querySelector(".mantine-Checkbox-root");
    expect(root?.className).toContain("danger");
  });

  it("error prop: root has danger class via activeVariant", () => {
    const { container } = wrap(<Checkbox label="Error" error="Required." />);
    const root = container.querySelector(".mantine-Checkbox-root");
    expect(root?.className).toContain("danger");
  });

  it("disabled inner has group-has-[:disabled]:opacity-30", () => {
    const { container } = wrap(<Checkbox label="Disabled" disabled />);
    const inner = container.querySelector(".mantine-Checkbox-inner");
    expect(inner?.className).toContain("group-has-[:disabled]:opacity-30");
  });

  it("disabled root has pointer-events-none class", () => {
    const { container } = wrap(<Checkbox label="Disabled" disabled />);
    const root = container.querySelector(".mantine-Checkbox-root");
    expect(root?.className).toContain("pointer-events-none");
  });

  it("required appends asterisk to label", () => {
    const { container } = wrap(<Checkbox label="Terms" required />);
    const label = container.querySelector(".mantine-Checkbox-label");
    expect(label?.textContent).toContain("*");
  });

  it("error renders", () => {
    wrap(<Checkbox label="Accept terms" error="You must accept the terms." />);
    expect(screen.getByText("You must accept the terms.")).toBeTruthy();
  });

  it("disabled prevents interaction", async () => {
    const onChange = vi.fn();
    wrap(<Checkbox label="Accept terms" disabled onChange={onChange} />);
    const checkbox = screen.getByRole("checkbox");
    await userEvent.click(checkbox);
    expect(onChange).not.toHaveBeenCalled();
  });

  it("inputPosition=right: inner has !order-2, labelWrapper has !order-1", () => {
    const { container } = wrap(
      <Checkbox label="Right" inputPosition="right" />,
    );
    const inner = container.querySelector(".mantine-Checkbox-inner");
    const labelWrapper = container.querySelector(
      ".mantine-Checkbox-labelWrapper",
    );
    expect(inner?.className).toContain("!order-2");
    expect(labelWrapper?.className).toContain("!order-1");
  });

  it("inputPosition=left (default): inner and labelWrapper have no order classes", () => {
    const { container } = wrap(<Checkbox label="Left" />);
    const inner = container.querySelector(".mantine-Checkbox-inner");
    const labelWrapper = container.querySelector(
      ".mantine-Checkbox-labelWrapper",
    );
    expect(inner?.className).not.toContain("!order-");
    expect(labelWrapper?.className).not.toContain("!order-");
  });

  it("renders icon beside label when icon prop is provided", () => {
    const { container } = wrap(<Checkbox label="With icon" icon="star" />);
    const label = container.querySelector(".mantine-Checkbox-label");
    expect(label?.firstElementChild).toBeTruthy();
    expect(within(container).getByText("With icon")).toBeTruthy();
  });

  it("checkboxType default applies background token on the box", () => {
    const { container } = wrap(
      <Checkbox label="Filled" checkboxType="default" />,
    );
    const inner = container.querySelector(".mantine-Checkbox-inner");
    expect(inner?.className).toContain("bg-background");
  });

  it("passes axe accessibility check", async () => {
    const { container } = wrap(<Checkbox label="Accept terms" />);
    expect(await axe(container)).toHaveNoViolations();
  });
});
