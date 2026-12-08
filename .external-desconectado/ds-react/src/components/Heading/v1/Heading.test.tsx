import { describe, it, expect } from "vitest";
import { render, screen } from "@testing-library/react";
import { MantineProvider } from "@mantine/core";
import { axe } from "vitest-axe";
import { Heading } from "./Heading";
import React from "react";

const wrap = (ui: React.ReactElement) =>
  render(<MantineProvider>{ui}</MantineProvider>);

describe("Heading v1", () => {
  it("renders as h1 by default", () => {
    wrap(<Heading>Page Title</Heading>);
    expect(screen.getByRole("heading", { level: 1 })).toBeTruthy();
  });

  it("renders as h2 when order=2", () => {
    wrap(<Heading order={2}>Section</Heading>);
    expect(screen.getByRole("heading", { level: 2 })).toBeTruthy();
  });

  it("renders as h3 when order=3", () => {
    wrap(<Heading order={3}>Subsection</Heading>);
    expect(screen.getByRole("heading", { level: 3 })).toBeTruthy();
  });

  it("renders as h4 when order=4", () => {
    wrap(<Heading order={4}>Title</Heading>);
    expect(screen.getByRole("heading", { level: 4 })).toBeTruthy();
  });

  it("renders as h5 when order=5", () => {
    wrap(<Heading order={5}>Title</Heading>);
    expect(screen.getByRole("heading", { level: 5 })).toBeTruthy();
  });

  it("renders as h6 when order=6", () => {
    wrap(<Heading order={6}>Title</Heading>);
    expect(screen.getByRole("heading", { level: 6 })).toBeTruthy();
  });

  it("applies xl size class by default for h1 (from orders map)", () => {
    wrap(<Heading>Title</Heading>);
    const el = screen.getByRole("heading", { level: 1 });
    expect(el.className).toContain("text-xl");
    expect(el.className).toContain("leading-xl");
  });

  it("applies sm size class override", () => {
    wrap(<Heading size="sm">Title</Heading>);
    const el = screen.getByRole("heading", { level: 1 });
    expect(el.className).toContain("text-sm");
    expect(el.className).toContain("leading-md");
  });

  it("applies xxl size class override", () => {
    wrap(<Heading size="xxl">Title</Heading>);
    const el = screen.getByRole("heading", { level: 1 });
    expect(el.className).toContain("text-xxl");
    expect(el.className).toContain("leading-xl");
  });

  it("applies 2xl size class override", () => {
    wrap(<Heading size="2xl">Title</Heading>);
    const el = screen.getByRole("heading", { level: 1 });
    expect(el.className).toContain("text-2xl");
    expect(el.className).toContain("leading-xl");
  });

  it("applies 3xl size class override", () => {
    wrap(<Heading size="3xl">Title</Heading>);
    const el = screen.getByRole("heading", { level: 1 });
    expect(el.className).toContain("text-3xl");
    expect(el.className).toContain("leading-xl");
  });

  it("applies glow class matching variant when glow=true", () => {
    wrap(
      <Heading variant="primary" glow>
        Title
      </Heading>,
    );
    const el = screen.getByRole("heading", { level: 1 });
    expect(el.className).toContain("text-shadow-glow-primary");
  });

  it("does not apply a glow class for default variant even when glow=true", () => {
    wrap(
      <Heading variant="default" glow>
        Title
      </Heading>,
    );
    const el = screen.getByRole("heading", { level: 1 });
    expect(el.className).not.toContain("text-shadow-glow");
  });

  it("does not apply a glow class when glow is omitted", () => {
    wrap(<Heading variant="primary">Title</Heading>);
    const el = screen.getByRole("heading", { level: 1 });
    expect(el.className).not.toContain("text-shadow-glow");
  });

  it("applies default variant (text-foreground)", () => {
    wrap(<Heading>Title</Heading>);
    const el = screen.getByRole("heading", { level: 1 });
    expect(el.className).toContain("text-foreground");
  });

  it("applies primary variant", () => {
    wrap(<Heading variant="primary">Title</Heading>);
    const el = screen.getByRole("heading", { level: 1 });
    expect(el.className).toContain("text-primary");
  });

  it("applies danger variant", () => {
    wrap(<Heading variant="danger">Title</Heading>);
    const el = screen.getByRole("heading", { level: 1 });
    expect(el.className).toContain("text-danger");
  });

  it("custom className merges without dropping default classes", () => {
    wrap(<Heading className="custom-class">Title</Heading>);
    const el = screen.getByRole("heading", { level: 1 });
    expect(el.className).toContain("font-sans");
    expect(el.className).toContain("custom-class");
  });

  it("renders icon to the left of heading text when icon prop is provided", () => {
    const { container } = wrap(<Heading icon="star">With Icon</Heading>);
    expect(container.querySelector("span.inline-flex")).toBeTruthy();
    expect(screen.getByText("With Icon")).toBeTruthy();
  });

  it("renders without icon when icon prop is not provided", () => {
    const { container } = wrap(<Heading>No Icon</Heading>);
    expect(container.querySelector("span.inline-flex")).toBeFalsy();
  });

  it("passes axe accessibility check", async () => {
    const { container } = wrap(<Heading>Page Title</Heading>);
    expect(await axe(container)).toHaveNoViolations();
  });
});
