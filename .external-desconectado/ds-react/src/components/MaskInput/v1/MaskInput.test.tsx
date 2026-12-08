import { describe, it, expect } from "vitest";
import { render, screen } from "@testing-library/react";
import { MantineProvider } from "@mantine/core";
import { axe } from "vitest-axe";
import { MaskInput } from "./MaskInput";
import React from "react";

const wrap = (ui: React.ReactElement) =>
  render(<MantineProvider>{ui}</MantineProvider>);

describe("MaskInput v1", () => {
  it("renders with label", () => {
    wrap(<MaskInput label="Phone" mask="000-000-0000" />);
    expect(screen.getByText("Phone")).toBeTruthy();
  });

  it("input element is present", () => {
    const { container } = wrap(<MaskInput label="Phone" mask="000-000-0000" />);
    const input = container.querySelector("input");
    expect(input).toBeTruthy();
  });

  it("renders a filled masked value", () => {
    wrap(<MaskInput label="Phone" mask="000-000-0000" value="5551234567" />);
    expect((screen.getByRole("textbox") as HTMLInputElement).value).toBe(
      "555-123-4567",
    );
  });

  it("renders all 3 variants without error", () => {
    const variants = ["default", "danger", "positive"] as const;
    for (const variant of variants) {
      const { unmount } = wrap(
        <MaskInput label="Phone" mask="000-000-0000" variant={variant} />,
      );
      expect(screen.getByText("Phone")).toBeTruthy();
      unmount();
    }
  });

  it("default variant sets default activeVariant class on root", () => {
    const { container } = wrap(<MaskInput label="Phone" mask="000-000-0000" />);
    const root = container.querySelector(".mantine-InputBase-root");
    expect(root?.className).toContain("default");
  });

  it("danger variant sets danger activeVariant class on root", () => {
    const { container } = wrap(
      <MaskInput label="Phone" mask="000-000-0000" variant="danger" />,
    );
    const root = container.querySelector(".mantine-InputBase-root");
    expect(root?.className).toContain("danger");
  });

  it("error renders error message and sets danger activeVariant class on root", () => {
    const { container } = wrap(
      <MaskInput label="Phone" mask="000-000-0000" error="Invalid phone" />,
    );
    expect(screen.getByText("Invalid phone")).toBeTruthy();
    const root = container.querySelector(".mantine-InputBase-root");
    expect(root?.className).toContain("danger");
  });

  it("error wrapper uses danger border and glow", () => {
    const { container } = wrap(
      <MaskInput label="Phone" mask="000-000-0000" error="Invalid phone" />,
    );
    const wrapper = container.querySelector(".mantine-InputBase-wrapper");
    expect(wrapper?.className).toContain("border-danger/75");
    expect(wrapper?.className).toContain("shadow-glow-danger");
  });

  it("default wrapper matches Input chrome without secondary hover", () => {
    const { container } = wrap(<MaskInput label="Phone" mask="000-000-0000" />);
    const wrapper = container.querySelector(".mantine-InputBase-wrapper");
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
      <MaskInput label="Phone" mask="000-000-0000" variant="positive" />,
    );
    const wrapper = container.querySelector(".mantine-InputBase-wrapper");
    expect(wrapper?.className).toContain("border-positive/70");
  });

  it("label is uppercase tracking-widest without italic", () => {
    const { container } = wrap(<MaskInput label="Phone" mask="000-000-0000" />);
    const label = container.querySelector(".mantine-InputBase-label");
    expect(label?.className).toContain("uppercase");
    expect(label?.className).toContain("tracking-widest");
    expect(label?.className).toContain("font-sans");
    expect(label?.className).toContain("text-sm");
    expect(label?.className).not.toContain("italic");
  });

  it("input uses font-sans text-sm and non-italic placeholder", () => {
    const { container } = wrap(<MaskInput label="Phone" mask="000-000-0000" />);
    const input = container.querySelector(".mantine-InputBase-input");
    expect(input?.className).toContain("font-sans");
    expect(input?.className).toContain("text-sm");
    expect(input?.className).toContain("text-foreground");
    expect(input?.className).toContain("not-italic");
    expect(input?.className).toContain("placeholder:not-italic");
    expect(input?.className).toContain("outline-0");
    expect(input?.className).not.toContain("outline ");
    expect(input?.className.split(/\s+/)).not.toContain("outline");
  });

  it("description and error slots are not italic", () => {
    const { container } = wrap(
      <MaskInput
        label="Phone"
        mask="000-000-0000"
        description="Hint"
        error="Invalid phone"
      />,
    );
    const description = container.querySelector(
      ".mantine-InputBase-description",
    );
    const error = container.querySelector(".mantine-InputBase-error");
    expect(description?.className).toContain("text-foreground/70");
    expect(description?.className).not.toContain("italic");
    expect(error?.className).toContain("text-danger");
    expect(error?.className).not.toContain("italic");
  });

  it("md size uses Input padding and type scale", () => {
    const { container } = wrap(<MaskInput label="Phone" mask="000-000-0000" />);
    const wrapper = container.querySelector(".mantine-InputBase-wrapper");
    const input = container.querySelector(".mantine-InputBase-input");
    expect(wrapper?.className).toContain("px-sm");
    expect(wrapper?.className).toContain("py-xs");
    expect(input?.className).toContain("text-sm");
    expect(input?.className).toContain("leading-xl");
  });

  it("wrapper has data-[disabled]:opacity-30 class when disabled", () => {
    const { container } = wrap(
      <MaskInput label="Phone" mask="000-000-0000" disabled />,
    );
    const wrapper = container.querySelector(".mantine-InputBase-wrapper");
    expect(wrapper?.className).toContain("data-[disabled]:opacity-30");
  });

  it("root has pointer-events-none class when disabled", () => {
    const { container } = wrap(
      <MaskInput label="Phone" mask="000-000-0000" disabled />,
    );
    const root = container.querySelector(".mantine-InputBase-root");
    expect(root?.className).toContain("pointer-events-none");
  });

  it("renders left section when icon prop is provided", () => {
    const { container } = wrap(
      <MaskInput label="Phone" mask="000-000-0000" icon="phone" />,
    );
    expect(container.querySelector(".mantine-InputBase-section")).toBeTruthy();
  });

  it("icon has w-5 h-5 classes at default (md) size", () => {
    const { container } = wrap(
      <MaskInput label="Phone" mask="000-000-0000" icon="phone" />,
    );
    const icon = container.querySelector(".mantine-InputBase-section svg");
    expect(icon?.getAttribute("class")).toContain("w-5");
    expect(icon?.getAttribute("class")).toContain("h-5");
  });

  it("xs size sets text-sm and leading-md on the input", () => {
    const { container } = wrap(
      <MaskInput label="Phone" mask="000-000-0000" size="xs" />,
    );
    const input = container.querySelector(".mantine-InputBase-input");
    expect(input?.className).toContain("text-sm");
    expect(input?.className).toContain("leading-md");
  });

  it("xs size sets text-xs on the label", () => {
    const { container } = wrap(
      <MaskInput label="Phone" mask="000-000-0000" size="xs" />,
    );
    const label = container.querySelector(".mantine-InputBase-label");
    expect(label?.className).toContain("text-xs");
  });

  it("xs size sets px-xs and py-xxs on the wrapper", () => {
    const { container } = wrap(
      <MaskInput label="Phone" mask="000-000-0000" size="xs" />,
    );
    const wrapper = container.querySelector(".mantine-InputBase-wrapper");
    expect(wrapper?.className).toContain("px-xs");
    expect(wrapper?.className).toContain("py-xxs");
  });

  it("xs size sets w-4 h-4 on the icon", () => {
    const { container } = wrap(
      <MaskInput label="Phone" mask="000-000-0000" size="xs" icon="phone" />,
    );
    const icon = container.querySelector(".mantine-InputBase-section svg");
    expect(icon?.getAttribute("class")).toContain("w-4");
    expect(icon?.getAttribute("class")).toContain("h-4");
  });

  it("passes axe accessibility check", async () => {
    const { container } = wrap(<MaskInput label="Phone" mask="000-000-0000" />);
    expect(await axe(container)).toHaveNoViolations();
  });
});
