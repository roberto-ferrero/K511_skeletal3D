import { describe, it, expect } from "vitest";
import { render, screen } from "@testing-library/react";
import { MantineProvider } from "@mantine/core";
import { axe } from "vitest-axe";
import { Input } from "./Input";
import React from "react";

const wrap = (ui: React.ReactElement) =>
  render(<MantineProvider>{ui}</MantineProvider>);

describe("Input v1", () => {
  it("renders with label", () => {
    wrap(<Input label="Email" />);
    expect(screen.getByText("Email")).toBeTruthy();
  });

  it("renders description text", () => {
    wrap(<Input label="Email" description="We'll never share your email." />);
    expect(screen.getByText("We'll never share your email.")).toBeTruthy();
  });

  it("placeholder appears on the input element", () => {
    wrap(<Input label="Email" placeholder="you@example.com" />);
    expect(screen.getByPlaceholderText("you@example.com")).toBeTruthy();
  });

  it("error string renders in the error slot", () => {
    wrap(<Input label="Email" error="This field is required." />);
    expect(screen.getByText("This field is required.")).toBeTruthy();
  });

  it("disabled makes the input element disabled", () => {
    wrap(<Input label="Email" disabled />);
    expect((screen.getByRole("textbox") as HTMLInputElement).disabled).toBe(
      true,
    );
  });

  it("wrapper has data-[disabled]:opacity-30 class when disabled", () => {
    const { container } = wrap(<Input label="Email" disabled />);
    const wrapper = container.querySelector(".mantine-TextInput-wrapper");
    expect(wrapper?.className).toContain("data-[disabled]:opacity-30");
  });

  it("wrapper does not have data-[disabled]:pointer-events-none class", () => {
    const { container } = wrap(<Input label="Email" disabled />);
    const wrapper = container.querySelector(".mantine-TextInput-wrapper");
    expect(wrapper?.className).not.toContain(
      "data-[disabled]:pointer-events-none",
    );
  });

  it("root has pointer-events-none class when disabled", () => {
    const { container } = wrap(<Input label="Email" disabled />);
    const root = container.querySelector(".mantine-TextInput-root");
    expect(root?.className).toContain("pointer-events-none");
  });

  it("error state sets danger activeVariant class on root", () => {
    const { container } = wrap(<Input label="Email" error="Required" />);
    const root = container.querySelector(".mantine-TextInput-root");
    expect(root?.className).toContain("danger");
  });

  it("error wrapper uses danger border and glow", () => {
    const { container } = wrap(<Input label="Email" error="Required" />);
    const wrapper = container.querySelector(".mantine-TextInput-wrapper");
    expect(wrapper?.className).toContain("border-danger/75");
    expect(wrapper?.className).toContain("shadow-glow-danger");
  });

  it("default wrapper uses primary border without secondary hover", () => {
    const { container } = wrap(<Input label="Email" />);
    const wrapper = container.querySelector(".mantine-TextInput-wrapper");
    expect(wrapper?.className).toContain("border-primary/30");
    expect(wrapper?.className).not.toContain("group-hover:border-secondary");
    expect(wrapper?.className).not.toContain("hover:border-secondary");
  });

  it("description slot uses muted primary color without italic", () => {
    const { container } = wrap(<Input label="Email" description="Hint text" />);
    const description = container.querySelector(
      ".mantine-TextInput-description",
    );
    expect(description?.className).toContain("text-foreground/70");
    expect(description?.className).not.toContain("italic");
  });

  it("error slot uses danger color without italic", () => {
    const { container } = wrap(<Input label="Email" error="Required" />);
    const error = container.querySelector(".mantine-TextInput-error");
    expect(error?.className).toContain("text-danger");
    expect(error?.className).not.toContain("italic");
  });

  it("label is uppercase tracking-widest without italic", () => {
    const { container } = wrap(<Input label="Email" />);
    const label = container.querySelector(".mantine-TextInput-label");
    expect(label?.className).toContain("uppercase");
    expect(label?.className).toContain("tracking-widest");
    expect(label?.className).toContain("font-sans");
    expect(label?.className).toContain("text-sm");
    expect(label?.className).not.toContain("italic");
  });

  it("input uses font-sans text-sm and non-italic placeholder", () => {
    const { container } = wrap(<Input label="Email" />);
    const input = container.querySelector(".mantine-TextInput-input");
    expect(input?.className).toContain("font-sans");
    expect(input?.className).toContain("text-sm");
    expect(input?.className).toContain("not-italic");
    expect(input?.className).toContain("placeholder:not-italic");
  });

  it("required marks the input as required", () => {
    wrap(<Input label="Email" required />);
    expect((screen.getByRole("textbox") as HTMLInputElement).required).toBe(
      true,
    );
  });

  it("renders left section when icon prop is provided", () => {
    const { container } = wrap(<Input label="Email" icon="search" />);
    expect(container.querySelector(".mantine-TextInput-section")).toBeTruthy();
  });

  it("icon has w-5 h-5 classes at default (md) size", () => {
    const { container } = wrap(<Input label="Email" icon="search" />);
    const icon = container.querySelector(".mantine-TextInput-section svg");
    expect(icon?.getAttribute("class")).toContain("w-5");
    expect(icon?.getAttribute("class")).toContain("h-5");
  });

  it("xs size sets text-sm and leading-md on the input", () => {
    const { container } = wrap(<Input label="Email" size="xs" />);
    const input = container.querySelector(".mantine-TextInput-input");
    expect(input?.className).toContain("text-sm");
    expect(input?.className).toContain("leading-md");
  });

  it("xs size sets text-xs on the label", () => {
    const { container } = wrap(<Input label="Email" size="xs" />);
    const label = container.querySelector(".mantine-TextInput-label");
    expect(label?.className).toContain("text-xs");
  });

  it("xs size sets px-xs and py-xxs on the wrapper", () => {
    const { container } = wrap(<Input label="Email" size="xs" />);
    const wrapper = container.querySelector(".mantine-TextInput-wrapper");
    expect(wrapper?.className).toContain("px-xs");
    expect(wrapper?.className).toContain("py-xxs");
  });

  it("xs size sets w-4 h-4 on the icon", () => {
    const { container } = wrap(<Input label="Email" size="xs" icon="search" />);
    const icon = container.querySelector(".mantine-TextInput-section svg");
    expect(icon?.getAttribute("class")).toContain("w-4");
    expect(icon?.getAttribute("class")).toContain("h-4");
  });

  it("passes axe accessibility check", async () => {
    const { container } = wrap(<Input label="Email" />);
    expect(await axe(container)).toHaveNoViolations();
  });
});
