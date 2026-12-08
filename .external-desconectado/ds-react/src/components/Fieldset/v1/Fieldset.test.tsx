import { describe, it, expect } from "vitest";
import { render, fireEvent } from "@testing-library/react";
import { MantineProvider } from "@mantine/core";
import { axe } from "vitest-axe";
import { Fieldset } from "./Fieldset";
import React from "react";

const wrap = (ui: React.ReactElement) =>
  render(<MantineProvider>{ui}</MantineProvider>);

describe("Fieldset v1", () => {
  it("renders a fieldset element", () => {
    const { container } = wrap(
      <Fieldset legend="Section">
        <div>content</div>
      </Fieldset>,
    );
    expect(container.querySelector("fieldset")).toBeTruthy();
  });

  it("renders a legend element with the legend prop text", () => {
    const { getByText } = wrap(
      <Fieldset legend="My Section">
        <div>content</div>
      </Fieldset>,
    );
    expect(getByText("My Section")).toBeTruthy();
  });

  it("applies default variant legend color class", () => {
    const { container } = wrap(
      <Fieldset legend="Section">
        <div>content</div>
      </Fieldset>,
    );
    const legend = container.querySelector("legend");
    expect(legend?.className).toContain("text-foreground");
  });

  it("applies danger variant legend color class", () => {
    const { container } = wrap(
      <Fieldset legend="Section" variant="danger">
        <div>content</div>
      </Fieldset>,
    );
    const legend = container.querySelector("legend");
    expect(legend?.className).toContain("text-danger");
  });

  it("applies positive variant legend color class", () => {
    const { container } = wrap(
      <Fieldset legend="Section" variant="positive">
        <div>content</div>
      </Fieldset>,
    );
    const legend = container.querySelector("legend");
    expect(legend?.className).toContain("text-positive");
  });

  it("renders children content", () => {
    const { getByText } = wrap(
      <Fieldset legend="Section">
        <div>form content</div>
      </Fieldset>,
    );
    expect(getByText("form content")).toBeTruthy();
  });

  it("renders icon in legend when icon and legend are provided", () => {
    const { container } = wrap(
      <Fieldset legend="Section" icon="star">
        <div>content</div>
      </Fieldset>,
    );
    const legend = container.querySelector("legend");
    expect(legend?.firstElementChild).toBeTruthy();
  });

  it("renders legend without icon wrapper when icon is not provided", () => {
    const { getByText } = wrap(
      <Fieldset legend="Section">
        <div>content</div>
      </Fieldset>,
    );
    expect(getByText("Section")).toBeTruthy();
  });

  it("applies sr-only to the legend when hideLegend is true", () => {
    const { container, getByText } = wrap(
      <Fieldset legend="Section" hideLegend>
        <div>content</div>
      </Fieldset>,
    );
    const legend = container.querySelector("legend");
    expect(legend?.className).toContain("sr-only");
    expect(getByText("Section")).toBeTruthy();
  });

  it("does not apply sr-only to the legend by default", () => {
    const { container } = wrap(
      <Fieldset legend="Section">
        <div>content</div>
      </Fieldset>,
    );
    const legend = container.querySelector("legend");
    expect(legend?.className).not.toContain("sr-only");
  });

  it("is opened by default when collapsible", () => {
    const { getByText } = wrap(
      <Fieldset legend="Section" collapsible>
        <div>content</div>
      </Fieldset>,
    );
    expect(getByText("content")).toBeTruthy();
  });

  it("starts closed when collapsible with defaultOpened false", () => {
    const { getByRole } = wrap(
      <Fieldset legend="Section" collapsible defaultOpened={false}>
        <div>content</div>
      </Fieldset>,
    );
    expect(
      getByRole("button", { name: /Section/ }).getAttribute("aria-expanded"),
    ).toBe("false");
  });

  it("toggles body visibility when the legend chevron is clicked", () => {
    const { getByRole } = wrap(
      <Fieldset legend="Section" collapsible defaultOpened={false}>
        <div>content</div>
      </Fieldset>,
    );
    const toggle = getByRole("button", { name: /Section/ });
    expect(toggle.getAttribute("aria-expanded")).toBe("false");
    fireEvent.click(toggle);
    expect(toggle.getAttribute("aria-expanded")).toBe("true");
    fireEvent.click(toggle);
    expect(toggle.getAttribute("aria-expanded")).toBe("false");
  });

  it("does not render a toggle button when not collapsible", () => {
    const { queryByRole } = wrap(
      <Fieldset legend="Section">
        <div>content</div>
      </Fieldset>,
    );
    expect(queryByRole("button")).toBeNull();
  });

  it("passes axe accessibility check", async () => {
    const { container } = wrap(
      <Fieldset legend="Section">
        <label htmlFor="name">Name</label>
        <input id="name" type="text" />
      </Fieldset>,
    );
    expect(await axe(container)).toHaveNoViolations();
  });
});
