import { describe, it, expect, vi } from "vitest";
import { render, screen, fireEvent } from "@testing-library/react";
import { MantineProvider } from "@mantine/core";
import React from "react";
import { InputWithChildren } from "./InputWithChildren";

const wrap = (ui: React.ReactElement) =>
  render(<MantineProvider>{ui}</MantineProvider>);

type FieldProps = {
  label?: string;
  hideLabel?: boolean;
  value?: unknown;
};

function Field({ label }: FieldProps) {
  return <input aria-label={label} readOnly />;
}

const toggle = (label: string) =>
  screen.getByRole("button", { name: `Toggle ${label}` });

describe("InputWithChildren v1 — base behavior", () => {
  it("renders the label and parentInput, keeping children collapsed by default", () => {
    wrap(
      <InputWithChildren
        label="Padding"
        parentInput={<Field hideLabel />}
        children={<Field label="Top" />}
      />,
    );
    const label = screen.getByText("Padding");
    expect(label.className).toContain("uppercase");
    expect(label.className).toContain("tracking-widest");
    expect(label.className).toContain("font-normal");
    expect(label.className).toContain("text-sm");
    expect(label.className).toContain(
      "group-hover/toggle:text-secondary-light",
    );
    expect(label.className).not.toContain("font-bold");
    expect(label.className).not.toContain("italic");
    expect(
      screen
        .getByRole("button", { name: "Toggle Padding" })
        .getAttribute("aria-expanded"),
    ).toBe("false");
  });

  it("expands and collapses via the toggle click", () => {
    wrap(
      <InputWithChildren
        label="Padding"
        parentInput={<Field hideLabel />}
        children={<Field label="Top" />}
      />,
    );
    const button = toggle("Padding");
    fireEvent.click(button);
    expect(button.getAttribute("aria-expanded")).toBe("true");
    fireEvent.click(button);
    expect(button.getAttribute("aria-expanded")).toBe("false");
  });

  it("starts expanded when the consumer computed defaultExpanded", () => {
    wrap(
      <InputWithChildren
        label="Padding"
        defaultExpanded
        parentInput={<Field hideLabel />}
        children={<Field label="Top" />}
      />,
    );
    expect(toggle("Padding").getAttribute("aria-expanded")).toBe("true");
  });
});

describe("InputWithChildren v1 — onExpandedChange lifecycle", () => {
  it("does not fire on mount, for either initial state", () => {
    const onExpandedChange = vi.fn();
    const { unmount } = wrap(
      <InputWithChildren
        label="Padding"
        parentInput={<Field hideLabel />}
        children={<Field label="Top" />}
        onExpandedChange={onExpandedChange}
      />,
    );
    expect(onExpandedChange).not.toHaveBeenCalled();
    unmount();

    wrap(
      <InputWithChildren
        label="Padding"
        defaultExpanded
        parentInput={<Field hideLabel />}
        children={<Field label="Top" />}
        onExpandedChange={onExpandedChange}
      />,
    );
    expect(onExpandedChange).not.toHaveBeenCalled();
  });

  it("reports both the open and the close transition", () => {
    const onExpandedChange = vi.fn();
    wrap(
      <InputWithChildren
        label="Padding"
        parentInput={<Field hideLabel />}
        children={<Field label="Top" />}
        onExpandedChange={onExpandedChange}
      />,
    );
    const button = toggle("Padding");

    fireEvent.click(button);
    expect(onExpandedChange).toHaveBeenNthCalledWith(1, true);

    fireEvent.click(button);
    expect(onExpandedChange).toHaveBeenNthCalledWith(2, false);
    expect(onExpandedChange).toHaveBeenCalledTimes(2);
  });

  it("fires exactly once per keyboard toggle (Enter and Space)", () => {
    const onExpandedChange = vi.fn();
    wrap(
      <InputWithChildren
        label="Padding"
        parentInput={<Field hideLabel />}
        children={<Field label="Top" />}
        onExpandedChange={onExpandedChange}
      />,
    );
    const button = toggle("Padding");

    fireEvent.keyDown(button, { key: "Enter" });
    fireEvent.keyDown(button, { key: " " });
    expect(onExpandedChange.mock.calls).toEqual([[true], [false]]);
  });

  it("starts from the consumer-provided defaultExpanded when toggling", () => {
    const onExpandedChange = vi.fn();
    wrap(
      <InputWithChildren
        label="Padding"
        defaultExpanded
        parentInput={<Field hideLabel />}
        children={<Field label="Top" />}
        onExpandedChange={onExpandedChange}
      />,
    );
    fireEvent.click(toggle("Padding"));
    expect(onExpandedChange).toHaveBeenCalledWith(false);
  });

  it("does not crash when onExpandedChange is omitted entirely", () => {
    wrap(
      <InputWithChildren
        label="Padding"
        parentInput={<Field hideLabel />}
        children={<Field label="Top" />}
      />,
    );
    const button = toggle("Padding");
    expect(() => {
      fireEvent.click(button);
      fireEvent.click(button);
    }).not.toThrow();
  });
});
