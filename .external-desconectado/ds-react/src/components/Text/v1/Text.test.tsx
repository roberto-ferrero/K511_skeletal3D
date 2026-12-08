import { describe, it, expect } from "vitest";
import { render, screen } from "@testing-library/react";
import { MantineProvider } from "@mantine/core";
import { axe } from "vitest-axe";
import { Text } from "./Text";
import React from "react";

const wrap = (ui: React.ReactElement) =>
  render(<MantineProvider>{ui}</MantineProvider>);

describe("Text v1", () => {
  it("renders children", () => {
    wrap(<Text>Hello world</Text>);
    expect(screen.getByText("Hello world")).toBeTruthy();
  });

  it("default size md applies text-md class", () => {
    wrap(<Text>Default</Text>);
    expect(screen.getByText("Default").classList.contains("text-md")).toBe(
      true,
    );
  });

  it("default weight normal applies font-normal class", () => {
    wrap(<Text>Default</Text>);
    expect(screen.getByText("Default").classList.contains("font-normal")).toBe(
      true,
    );
  });

  it("size sm applies text-sm class", () => {
    wrap(<Text size="sm">Small</Text>);
    expect(screen.getByText("Small").classList.contains("text-sm")).toBe(true);
  });

  it("size md applies text-md class", () => {
    wrap(<Text size="md">Medium</Text>);
    expect(screen.getByText("Medium").classList.contains("text-md")).toBe(true);
  });

  it("size lg applies text-lg class", () => {
    wrap(<Text size="lg">Large</Text>);
    expect(screen.getByText("Large").classList.contains("text-lg")).toBe(true);
  });

  it("weight normal applies font-normal class", () => {
    wrap(<Text weight="normal">Normal</Text>);
    expect(screen.getByText("Normal").classList.contains("font-normal")).toBe(
      true,
    );
  });

  it("weight medium applies font-medium class", () => {
    wrap(<Text weight="medium">Medium</Text>);
    expect(screen.getByText("Medium").classList.contains("font-medium")).toBe(
      true,
    );
  });

  it("weight bold applies font-bold class", () => {
    wrap(<Text weight="bold">Bold</Text>);
    expect(screen.getByText("Bold").classList.contains("font-bold")).toBe(true);
  });

  it("weight extrabold applies font-extrabold class", () => {
    wrap(<Text weight="extrabold">Extrabold</Text>);
    expect(
      screen.getByText("Extrabold").classList.contains("font-extrabold"),
    ).toBe(true);
  });

  it("custom className is merged without dropping default classes", () => {
    wrap(<Text className="custom-class">Merged</Text>);
    const el = screen.getByText("Merged");
    expect(el.classList.contains("custom-class")).toBe(true);
    expect(el.classList.contains("font-sans")).toBe(true);
    expect(el.classList.contains("text-foreground")).toBe(true);
  });

  it("component='span' renders as a span element", () => {
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    wrap(<Text {...({ component: "span" } as any)}>Span text</Text>);
    const el = screen.getByText("Span text");
    expect(el.tagName.toLowerCase()).toBe("span");
  });

  it("passes axe accessibility check", async () => {
    const { container } = wrap(<Text>Accessible text</Text>);
    expect(await axe(container)).toHaveNoViolations();
  });
});
