import { describe, it, expect } from "vitest";
import { render, screen } from "@testing-library/react";
import { MantineProvider } from "@mantine/core";
import { axe } from "vitest-axe";
import { Link } from "./Link";
import React from "react";

const wrap = (ui: React.ReactElement) =>
  render(<MantineProvider>{ui}</MantineProvider>);

describe("Link v1", () => {
  it("renders href", () => {
    const { container } = wrap(<Link href="https://example.com">Visit</Link>);
    expect(container.querySelector("a")?.getAttribute("href")).toBe(
      "https://example.com",
    );
  });

  it("renders children", () => {
    wrap(<Link href="#">Click me</Link>);
    expect(screen.getByText("Click me")).toBeTruthy();
  });

  it("renders icon when icon prop is provided", () => {
    const { container } = wrap(
      <Link href="#" icon="search">
        Search
      </Link>,
    );
    expect(container.querySelector("a svg")).toBeTruthy();
  });

  it("defaults to the VER TODO text-link treatment", () => {
    const { container } = wrap(<Link href="#">Link</Link>);
    const className = container.querySelector("a")?.className ?? "";
    expect(className).toContain("font-mono");
    expect(className).toContain("uppercase");
    expect(className).toContain("tracking-widest");
    expect(className).toContain("text-2xs");
    expect(className).toContain("text-third");
    expect(className).toContain("hover:text-third-light");
    expect(className).toContain("no-underline");
    expect(className).toContain("hover:no-underline");
    expect(className).toContain("transition-colors");
    expect(className).not.toContain("hover:underline");
    expect(className).not.toContain("text-shadow-glow");
    expect(className).not.toContain("shadow-glow");
  });

  it("strips Mantine focus ring via unstyled", () => {
    const { container } = wrap(<Link href="#">Link</Link>);
    const className = container.querySelector("a")?.className ?? "";
    expect(className).not.toContain("mantine-focus-auto");
    expect(className).not.toContain("mantine-focus-always");
  });

  it("applies variant color class", () => {
    const { container } = wrap(
      <Link href="#" variant="danger">
        Link
      </Link>,
    );
    expect(container.querySelector("a")?.className).toContain("text-danger");
  });

  it("applies size class", () => {
    const { container } = wrap(
      <Link href="#" size="lg">
        Link
      </Link>,
    );
    expect(container.querySelector("a")?.className).toContain("text-sm");
  });

  it("applies weight class", () => {
    const { container } = wrap(
      <Link href="#" weight="bold">
        Link
      </Link>,
    );
    expect(container.querySelector("a")?.className).toContain("font-bold");
  });

  it("passes axe accessibility check", async () => {
    const { container } = wrap(
      <Link href="https://example.com">Visit site</Link>,
    );
    expect(await axe(container)).toHaveNoViolations();
  });
});
