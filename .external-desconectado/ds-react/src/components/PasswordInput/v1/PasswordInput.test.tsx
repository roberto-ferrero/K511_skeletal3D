import { describe, it, expect } from "vitest";
import { render, screen, fireEvent } from "@testing-library/react";
import { MantineProvider } from "@mantine/core";
import { axe } from "vitest-axe";
import { PasswordInput } from "./PasswordInput";
import React from "react";

const wrap = (ui: React.ReactElement) =>
  render(<MantineProvider>{ui}</MantineProvider>);

describe("PasswordInput v1", () => {
  it("renders with label", () => {
    wrap(<PasswordInput label="Password" />);
    expect(screen.getByText("Password")).toBeTruthy();
  });

  it("input has type password", () => {
    const { container } = wrap(<PasswordInput label="Password" />);
    const input = container.querySelector("input[type='password']");
    expect(input).toBeTruthy();
  });

  it("keeps a filled value masked as type password", () => {
    const { container } = wrap(
      <PasswordInput label="Password" defaultValue="secretpassword" />,
    );
    const input = container.querySelector(
      "input[type='password']",
    ) as HTMLInputElement | null;
    expect(input).toBeTruthy();
    expect(input?.value).toBe("secretpassword");
  });

  it("visibility toggle button is present", () => {
    const { container } = wrap(<PasswordInput label="Password" />);
    const toggle = container.querySelector(
      ".mantine-PasswordInput-visibilityToggle",
    );
    expect(toggle).toBeTruthy();
    expect(toggle?.querySelector("svg.tmog-icon")).toBeTruthy();
  });

  it("visibility toggle uses primary accent without secondary hover", () => {
    const { container } = wrap(<PasswordInput label="Password" />);
    const toggle = container.querySelector(
      ".mantine-PasswordInput-visibilityToggle",
    );
    expect(toggle?.className).toContain("text-primary");
    expect(toggle?.className).toContain("hover:bg-primary/15");
    expect(toggle?.className).toContain("outline-0");
    expect(toggle?.className).not.toContain("secondary");
    expect(toggle?.className.split(/\s+/)).not.toContain("outline");
  });

  it("centers a 20px visibility icon in its section slot", () => {
    const { container } = wrap(<PasswordInput label="Password" />);
    const section = container.querySelector(".mantine-PasswordInput-section");
    const toggle = container.querySelector(
      ".mantine-PasswordInput-visibilityToggle",
    );
    const svg = toggle?.querySelector("svg");
    expect(section?.className).toContain("inline-flex");
    expect(section?.className).toContain("items-center");
    expect(section?.className).toContain("justify-center");
    expect(section?.className).toContain("leading-[0]");
    expect(section?.className).toContain("!min-w-5");
    expect(toggle?.className).toContain("inline-flex");
    expect(toggle?.className).toContain("items-center");
    expect(toggle?.className).toContain("justify-center");
    expect(toggle?.className).toContain("leading-[0]");
    expect(toggle?.className).toContain("!w-5");
    expect(toggle?.className).toContain("!h-5");
    expect(svg?.getAttribute("class")).toContain("w-5");
    expect(svg?.getAttribute("class")).toContain("h-5");
    expect(svg?.getAttribute("class")).toContain("block");
    expect(svg?.getAttribute("style") ?? "").not.toContain("--psi-icon-size");
    expect(svg?.getAttribute("class") ?? "").not.toContain("outline");
  });

  it("renders a 20px eye icon instead of Mantine's unsized toggle svg", () => {
    const { container } = wrap(<PasswordInput label="Password" />);
    const svg = container.querySelector(
      ".mantine-PasswordInput-visibilityToggle svg",
    );
    expect(svg?.classList.contains("tmog-icon")).toBe(true);
    expect(svg?.getAttribute("class")).toContain("w-5");
    expect(svg?.getAttribute("class")).toContain("h-5");
    expect(svg?.getAttribute("class")).toContain("block");
    expect(svg?.getAttribute("style") ?? "").not.toContain("--psi-icon-size");
  });

  it("switches to type text after the toggle is pressed", () => {
    const { container } = wrap(
      <PasswordInput label="Password" defaultValue="secretpassword" />,
    );
    const toggle = container.querySelector(
      ".mantine-PasswordInput-visibilityToggle",
    );
    expect(toggle).toBeTruthy();
    fireEvent.mouseDown(toggle as Element);
    expect(container.querySelector("input")?.getAttribute("type")).toBe("text");
  });

  it("renders all 3 variants without error", () => {
    const variants = ["default", "danger", "positive"] as const;
    for (const variant of variants) {
      const { unmount } = wrap(
        <PasswordInput label="Password" variant={variant} />,
      );
      expect(screen.getByText("Password")).toBeTruthy();
      unmount();
    }
  });

  it("default variant sets default activeVariant class on root", () => {
    const { container } = wrap(<PasswordInput label="Password" />);
    const root = container.querySelector(".mantine-PasswordInput-root");
    expect(root?.className).toContain("default");
  });

  it("danger variant sets danger activeVariant class on root", () => {
    const { container } = wrap(
      <PasswordInput label="Password" variant="danger" />,
    );
    const root = container.querySelector(".mantine-PasswordInput-root");
    expect(root?.className).toContain("danger");
  });

  it("error renders error message and sets danger activeVariant class on root", () => {
    const { container } = wrap(
      <PasswordInput label="Password" error="Required" />,
    );
    expect(screen.getByText("Required")).toBeTruthy();
    const root = container.querySelector(".mantine-PasswordInput-root");
    expect(root?.className).toContain("danger");
  });

  it("error wrapper uses danger border and glow", () => {
    const { container } = wrap(
      <PasswordInput label="Password" error="Required" />,
    );
    const wrapper = container.querySelector(".mantine-PasswordInput-wrapper");
    expect(wrapper?.className).toContain("border-danger/75");
    expect(wrapper?.className).toContain("shadow-glow-danger");
  });

  it("default wrapper matches Input chrome without secondary hover", () => {
    const { container } = wrap(<PasswordInput label="Password" />);
    const wrapper = container.querySelector(".mantine-PasswordInput-wrapper");
    expect(wrapper?.className).toContain("rounded-lg");
    expect(wrapper?.className).toContain("bg-ground/80");
    expect(wrapper?.className).toContain("backdrop-blur-[10px]");
    expect(wrapper?.className).toContain("border-primary/30");
    expect(wrapper?.className).toContain("data-[disabled]:opacity-30");
    expect(wrapper?.className).not.toContain("group-hover:border-secondary");
    expect(wrapper?.className).not.toContain("hover:border-secondary");
    expect(wrapper?.className).not.toContain("rounded-md");
    expect(wrapper?.className).not.toContain("bg-input");
  });

  it("positive wrapper uses positive border", () => {
    const { container } = wrap(
      <PasswordInput label="Password" variant="positive" />,
    );
    const wrapper = container.querySelector(".mantine-PasswordInput-wrapper");
    expect(wrapper?.className).toContain("border-positive/70");
  });

  it("label is uppercase tracking-widest without italic", () => {
    const { container } = wrap(<PasswordInput label="Password" />);
    const label = container.querySelector(".mantine-PasswordInput-label");
    expect(label?.className).toContain("uppercase");
    expect(label?.className).toContain("tracking-widest");
    expect(label?.className).toContain("font-sans");
    expect(label?.className).toContain("text-sm");
    expect(label?.className).not.toContain("italic");
  });

  it("inner input uses font-sans text-sm and non-italic placeholder", () => {
    const { container } = wrap(<PasswordInput label="Password" />);
    const innerInput = container.querySelector(
      ".mantine-PasswordInput-innerInput",
    );
    expect(innerInput?.className).toContain("w-full");
    expect(innerInput?.className).toContain("font-sans");
    expect(innerInput?.className).toContain("text-sm");
    expect(innerInput?.className).toContain("text-foreground");
    expect(innerInput?.className).toContain("not-italic");
    expect(innerInput?.className).toContain("placeholder:not-italic");
    expect(innerInput?.className).toContain("outline-0");
    expect(innerInput?.className).not.toContain("outline ");
    expect(innerInput?.className.split(/\s+/)).not.toContain("outline");
  });

  it("description and error slots are not italic", () => {
    const { container } = wrap(
      <PasswordInput label="Password" description="Hint" error="Required" />,
    );
    const description = container.querySelector(
      ".mantine-PasswordInput-description",
    );
    const error = container.querySelector(".mantine-PasswordInput-error");
    expect(description?.className).toContain("text-foreground/70");
    expect(description?.className).not.toContain("italic");
    expect(error?.className).toContain("text-danger");
    expect(error?.className).not.toContain("italic");
  });

  it("md size uses Input padding and type scale", () => {
    const { container } = wrap(<PasswordInput label="Password" />);
    const wrapper = container.querySelector(".mantine-PasswordInput-wrapper");
    const innerInput = container.querySelector(
      ".mantine-PasswordInput-innerInput",
    );
    expect(wrapper?.className).toContain("px-sm");
    expect(wrapper?.className).toContain("py-xs");
    expect(innerInput?.className).toContain("text-sm");
    expect(innerInput?.className).toContain("leading-xl");
  });

  it("wrapper has data-[disabled]:opacity-30 class when disabled", () => {
    const { container } = wrap(<PasswordInput label="Password" disabled />);
    const wrapper = container.querySelector(".mantine-PasswordInput-wrapper");
    expect(wrapper?.className).toContain("data-[disabled]:opacity-30");
  });

  it("root has pointer-events-none class when disabled", () => {
    const { container } = wrap(<PasswordInput label="Password" disabled />);
    const root = container.querySelector(".mantine-PasswordInput-root");
    expect(root?.className).toContain("pointer-events-none");
  });

  it("renders left section when icon prop is provided", () => {
    const { container } = wrap(<PasswordInput label="Password" icon="lock" />);
    expect(
      container.querySelector(".mantine-PasswordInput-section"),
    ).toBeTruthy();
  });

  it("icon has w-5 h-5 classes at default (md) size", () => {
    const { container } = wrap(<PasswordInput label="Password" icon="lock" />);
    const icon = container.querySelector(".mantine-PasswordInput-section svg");
    expect(icon?.getAttribute("class")).toContain("w-5");
    expect(icon?.getAttribute("class")).toContain("h-5");
  });

  it("xs size sets text-sm and leading-md on the innerInput", () => {
    const { container } = wrap(<PasswordInput label="Password" size="xs" />);
    const innerInput = container.querySelector(
      ".mantine-PasswordInput-innerInput",
    );
    expect(innerInput?.className).toContain("text-sm");
    expect(innerInput?.className).toContain("leading-md");
  });

  it("xs size sets text-xs on the label", () => {
    const { container } = wrap(<PasswordInput label="Password" size="xs" />);
    const label = container.querySelector(".mantine-PasswordInput-label");
    expect(label?.className).toContain("text-xs");
  });

  it("xs size sets px-xs and py-xxs on the wrapper", () => {
    const { container } = wrap(<PasswordInput label="Password" size="xs" />);
    const wrapper = container.querySelector(".mantine-PasswordInput-wrapper");
    expect(wrapper?.className).toContain("px-xs");
    expect(wrapper?.className).toContain("py-xxs");
  });

  it("xs size sets w-4 h-4 on the icon", () => {
    const { container } = wrap(
      <PasswordInput label="Password" size="xs" icon="lock" />,
    );
    const icon = container.querySelector(".mantine-PasswordInput-section svg");
    expect(icon?.getAttribute("class")).toContain("w-4");
    expect(icon?.getAttribute("class")).toContain("h-4");
  });

  it("passes axe accessibility check", async () => {
    const { container } = wrap(<PasswordInput label="Password" />);
    expect(await axe(container)).toHaveNoViolations();
  });
});
