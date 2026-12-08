import { describe, it, expect, vi } from "vitest";
import { render, screen, fireEvent } from "@testing-library/react";
import { MantineProvider } from "@mantine/core";
import { axe } from "vitest-axe";
import { NumberInput } from "./NumberInput";
import React from "react";

const wrap = (ui: React.ReactElement) =>
  render(<MantineProvider>{ui}</MantineProvider>);

describe("NumberInput v1", () => {
  it("renders with label", () => {
    wrap(<NumberInput label="Quantity" />);
    expect(screen.getByText("Quantity")).toBeTruthy();
  });

  it("input element is present", () => {
    const { container } = wrap(<NumberInput label="Quantity" />);
    const input = container.querySelector("input");
    expect(input).toBeTruthy();
  });

  it("renders a filled numeric value", () => {
    wrap(<NumberInput label="Quantity" defaultValue={42} />);
    expect((screen.getByRole("textbox") as HTMLInputElement).value).toBe("42");
  });

  it("control buttons are visible by default", () => {
    const { container } = wrap(<NumberInput label="Quantity" />);
    expect(
      container.querySelector(".mantine-NumberInput-controls"),
    ).toBeTruthy();
  });

  it("hideControls={true} hides the control buttons", () => {
    const { container } = wrap(<NumberInput label="Quantity" hideControls />);
    expect(
      container.querySelector(".mantine-NumberInput-controls"),
    ).toBeFalsy();
  });

  it("stepper controls sit in the field without orange hover chrome", () => {
    const { container } = wrap(<NumberInput label="Quantity" />);
    const controls = container.querySelector(".mantine-NumberInput-controls");
    const control = container.querySelector(".mantine-NumberInput-control");
    expect(controls?.className).toContain("bg-transparent");
    expect(control?.className).toContain("text-primary");
    expect(control?.className).not.toContain("text-primary/40");
    expect(control?.className).toContain("hover:text-foreground");
    expect(control?.className).toContain("hover:bg-primary/15");
    expect(control?.className).toContain("outline-0");
    expect(control?.className).not.toContain("group-hover:text-secondary");
    expect(control?.className).not.toContain("hover:text-secondary");
    expect(control?.className.split(/\s+/)).not.toContain("outline");
  });

  it("control buttons and chevron svgs have non-zero size classes", () => {
    const { container } = wrap(<NumberInput label="Quantity" />);
    const section = container.querySelector(".mantine-NumberInput-section");
    const control = container.querySelector(".mantine-NumberInput-control");
    const svg = control?.querySelector("svg");
    expect(section?.className).toContain("!min-w-4");
    expect(control?.className).toContain("!w-4");
    expect(control?.className).toContain("!h-4");
    expect(control?.className).toContain("!min-w-4");
    expect(control?.className).toContain("!min-h-4");
    expect(control?.className).toContain("[&_svg]:!w-4");
    expect(control?.className).toContain("[&_svg]:!h-4");
    expect(svg).toBeTruthy();
  });

  it("renders all 3 variants without error", () => {
    const variants = ["default", "danger", "positive"] as const;
    for (const variant of variants) {
      const { unmount } = wrap(
        <NumberInput label="Quantity" variant={variant} />,
      );
      expect(screen.getByText("Quantity")).toBeTruthy();
      unmount();
    }
  });

  it("default variant sets default activeVariant class on root", () => {
    const { container } = wrap(<NumberInput label="Quantity" />);
    const root = container.querySelector(".mantine-NumberInput-root");
    expect(root?.className).toContain("default");
  });

  it("danger variant sets danger activeVariant class on root", () => {
    const { container } = wrap(
      <NumberInput label="Quantity" variant="danger" />,
    );
    const root = container.querySelector(".mantine-NumberInput-root");
    expect(root?.className).toContain("danger");
  });

  it("positive variant sets positive activeVariant class on root", () => {
    const { container } = wrap(
      <NumberInput label="Quantity" variant="positive" />,
    );
    const root = container.querySelector(".mantine-NumberInput-root");
    expect(root?.className).toContain("positive");
  });

  it("error renders error message and sets danger activeVariant class on root", () => {
    const { container } = wrap(
      <NumberInput label="Quantity" error="Required" />,
    );
    expect(screen.getByText("Required")).toBeTruthy();
    const root = container.querySelector(".mantine-NumberInput-root");
    expect(root?.className).toContain("danger");
  });

  it("error wrapper uses danger border and glow", () => {
    const { container } = wrap(
      <NumberInput label="Quantity" error="Required" />,
    );
    const wrapper = container.querySelector(".mantine-NumberInput-wrapper");
    expect(wrapper?.className).toContain("border-danger/75");
    expect(wrapper?.className).toContain("shadow-glow-danger");
  });

  it("default wrapper matches Input chrome without secondary hover", () => {
    const { container } = wrap(<NumberInput label="Quantity" />);
    const wrapper = container.querySelector(".mantine-NumberInput-wrapper");
    expect(wrapper?.className).toContain("rounded-lg");
    expect(wrapper?.className).toContain("bg-ground/80");
    expect(wrapper?.className).toContain("backdrop-blur-[10px]");
    expect(wrapper?.className).toContain("border-primary/30");
    expect(wrapper?.className).toContain("data-[disabled]:opacity-30");
    expect(wrapper?.className).not.toContain("group-hover:border-secondary");
    expect(wrapper?.className).not.toContain("hover:border-secondary");
    expect(wrapper?.className).not.toContain("rounded-md");
    expect(wrapper?.className).not.toContain("bg-input");
    expect(wrapper?.className).not.toContain("border-2");
  });

  it("positive wrapper uses positive border", () => {
    const { container } = wrap(
      <NumberInput label="Quantity" variant="positive" />,
    );
    const wrapper = container.querySelector(".mantine-NumberInput-wrapper");
    expect(wrapper?.className).toContain("border-positive/70");
  });

  it("label is uppercase tracking-widest without italic", () => {
    const { container } = wrap(<NumberInput label="Quantity" />);
    const label = container.querySelector(".mantine-NumberInput-label");
    expect(label?.className).toContain("uppercase");
    expect(label?.className).toContain("tracking-widest");
    expect(label?.className).toContain("font-sans");
    expect(label?.className).toContain("text-sm");
    expect(label?.className).not.toContain("italic");
  });

  it("input uses font-sans text-sm and non-italic placeholder", () => {
    const { container } = wrap(<NumberInput label="Quantity" />);
    const input = container.querySelector(".mantine-NumberInput-input");
    expect(input?.className).toContain("font-sans");
    expect(input?.className).toContain("text-sm");
    expect(input?.className).toContain("text-foreground");
    expect(input?.className).toContain("not-italic");
    expect(input?.className).toContain("placeholder:not-italic");
    expect(input?.className).toContain("outline-0");
    expect(input?.className.split(/\s+/)).not.toContain("outline");
  });

  it("description and error slots are not italic", () => {
    const { container } = wrap(
      <NumberInput label="Quantity" description="Hint" error="Required" />,
    );
    const description = container.querySelector(
      ".mantine-NumberInput-description",
    );
    const error = container.querySelector(".mantine-NumberInput-error");
    expect(description?.className).toContain("text-foreground/70");
    expect(description?.className).not.toContain("italic");
    expect(error?.className).toContain("text-danger");
    expect(error?.className).not.toContain("italic");
  });

  it("md size uses Input padding and type scale", () => {
    const { container } = wrap(<NumberInput label="Quantity" />);
    const wrapper = container.querySelector(".mantine-NumberInput-wrapper");
    const input = container.querySelector(".mantine-NumberInput-input");
    expect(wrapper?.className).toContain("px-sm");
    expect(wrapper?.className).toContain("py-xs");
    expect(input?.className).toContain("text-sm");
    expect(input?.className).toContain("leading-xl");
  });

  it("wrapper has data-[disabled]:opacity-30 class when disabled", () => {
    const { container } = wrap(<NumberInput label="Quantity" disabled />);
    const wrapper = container.querySelector(".mantine-NumberInput-wrapper");
    expect(wrapper?.className).toContain("data-[disabled]:opacity-30");
  });

  it("root has pointer-events-none class when disabled", () => {
    const { container } = wrap(<NumberInput label="Quantity" disabled />);
    const root = container.querySelector(".mantine-NumberInput-root");
    expect(root?.className).toContain("pointer-events-none");
  });

  it("renders left section when icon prop is provided", () => {
    const { container } = wrap(<NumberInput label="Quantity" icon="search" />);
    expect(
      container.querySelector(".mantine-NumberInput-section"),
    ).toBeTruthy();
  });

  it("icon has w-5 h-5 classes at default (md) size", () => {
    const { container } = wrap(<NumberInput label="Quantity" icon="search" />);
    const icon = container.querySelector(".mantine-NumberInput-section svg");
    expect(icon?.getAttribute("class")).toContain("w-5");
    expect(icon?.getAttribute("class")).toContain("h-5");
  });

  it("xs size sets text-sm and leading-md on the input", () => {
    const { container } = wrap(<NumberInput label="Quantity" size="xs" />);
    const input = container.querySelector(".mantine-NumberInput-input");
    expect(input?.className).toContain("text-sm");
    expect(input?.className).toContain("leading-md");
  });

  it("xs size sets text-xs on the label", () => {
    const { container } = wrap(<NumberInput label="Quantity" size="xs" />);
    const label = container.querySelector(".mantine-NumberInput-label");
    expect(label?.className).toContain("text-xs");
  });

  it("xs size sets px-xs and py-xxs on the wrapper", () => {
    const { container } = wrap(<NumberInput label="Quantity" size="xs" />);
    const wrapper = container.querySelector(".mantine-NumberInput-wrapper");
    expect(wrapper?.className).toContain("px-xs");
    expect(wrapper?.className).toContain("py-xxs");
  });

  it("xs size sets w-4 h-4 on the icon", () => {
    const { container } = wrap(
      <NumberInput label="Quantity" size="xs" icon="search" />,
    );
    const icon = container.querySelector(".mantine-NumberInput-section svg");
    expect(icon?.getAttribute("class")).toContain("w-4");
    expect(icon?.getAttribute("class")).toContain("h-4");
  });

  it("passes axe accessibility check", async () => {
    const { container } = wrap(<NumberInput label="Quantity" />);
    expect(await axe(container)).toHaveNoViolations();
  });
});

describe("NumberInput v1 — clear affordance", () => {
  it("renders no clear button while untouched", () => {
    wrap(<NumberInput label="Padding" onReset={() => {}} />);
    expect(screen.queryByRole("button", { name: "Clear" })).toBeNull();
  });

  it("renders no clear button when touched but no onReset is given", () => {
    wrap(<NumberInput label="Padding" isTouched />);
    expect(screen.queryByRole("button", { name: "Clear" })).toBeNull();
  });

  it("renders a clear button once touched, calling onReset on click", () => {
    const onReset = vi.fn();
    wrap(<NumberInput label="Padding" isTouched onReset={onReset} />);
    fireEvent.click(screen.getByRole("button", { name: "Clear" }));
    expect(onReset).toHaveBeenCalledTimes(1);
  });

  it("uses a consumer-provided clearLabel for the accessible name", () => {
    wrap(
      <NumberInput
        label="Padding"
        isTouched
        onReset={() => {}}
        clearLabel="Limpiar"
      />,
    );
    expect(screen.getByRole("button", { name: "Limpiar" })).toBeTruthy();
  });

  it("keeps a consumer rightSection alongside the clear button", () => {
    wrap(
      <NumberInput
        label="Padding"
        isTouched
        onReset={() => {}}
        rightSection={<span>px</span>}
      />,
    );
    expect(screen.getByRole("button", { name: "Clear" })).toBeTruthy();
    expect(screen.getByText("px")).toBeTruthy();
  });

  it("leaves a consumer rightSection untouched while not clearable", () => {
    wrap(<NumberInput label="Padding" rightSection={<span>px</span>} />);
    expect(screen.getByText("px")).toBeTruthy();
    expect(screen.queryByRole("button", { name: "Clear" })).toBeNull();
  });

  it("passes axe accessibility check with the clear button visible", async () => {
    const { container } = wrap(
      <NumberInput
        label="Padding"
        isTouched
        onReset={() => {}}
        rightSection={<span>px</span>}
      />,
    );
    expect(await axe(container)).toHaveNoViolations();
  });
});
