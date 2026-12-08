import { describe, it, expect } from "vitest";
import { render, screen } from "@testing-library/react";
import { MantineProvider } from "@mantine/core";
import { axe } from "vitest-axe";
import { IconBox, type IconBoxVariant } from "./IconBox";
import React from "react";

const wrap = (ui: React.ReactElement) =>
  render(<MantineProvider>{ui}</MantineProvider>);

describe("IconBox v1", () => {
  it("renders the named icon (happy path)", () => {
    const { container } = wrap(<IconBox icon="image" aria-label="file type" />);
    expect(container.querySelector("svg")).toBeTruthy();
  });

  it("default type is square-ish with rounded-lg", () => {
    const { container } = wrap(<IconBox icon="image" />);
    const root = container.querySelector("[data-tmog-type='default']");
    expect(root?.className).toContain("rounded-lg");
    expect(root?.className).not.toContain("rounded-full");
  });

  it("round type is circular", () => {
    const { container } = wrap(<IconBox icon="user" type="round" />);
    const root = container.querySelector("[data-tmog-type='round']");
    expect(root?.className).toContain("rounded-full");
  });

  it.each([
    ["default", "bg-third/10", "border-third/30", "text-third"],
    ["primary", "bg-primary/10", "border-primary/30", "text-primary"],
    ["secondary", "bg-secondary/10", "border-secondary/30", "text-secondary"],
    ["danger", "bg-danger/10", "border-danger/30", "text-danger"],
    ["positive", "bg-positive/10", "border-positive/30", "text-positive"],
    ["accent", "bg-accent/10", "border-accent/30", "text-accent"],
    ["third", "bg-third/10", "border-third/30", "text-third"],
  ] as [IconBoxVariant, string, string, string][])(
    "%s default type applies tinted well classes",
    (variant, bgClass, borderClass, textClass) => {
      const { container } = wrap(<IconBox icon="image" variant={variant} />);
      const root = container.querySelector("[data-tmog-variant]");
      expect(root?.className).toContain(bgClass);
      expect(root?.className).toContain(borderClass);
      expect(root?.className).toContain(textClass);
    },
  );

  it("round secondary applies glow and 50% border, not the tinted well", () => {
    const { container } = wrap(
      <IconBox icon="user" type="round" variant="secondary" />,
    );
    const root = container.querySelector("[data-tmog-type='round']");
    expect(root?.className).toContain("border-secondary/50");
    expect(root?.className).toContain("shadow-glow-secondary");
    expect(root?.className).not.toContain("bg-secondary/10");
  });

  it("does not apply hover-to-secondary classes", () => {
    const { container } = wrap(<IconBox icon="image" />);
    const root = container.querySelector("[data-tmog-type]");
    expect(root?.className).not.toContain("hover:border-secondary");
    expect(root?.className).not.toContain("group-hover:border-secondary");
  });

  it.each([
    ["sm", "size-lg", "w-4 h-4"],
    ["md", "size-xl", "w-5 h-5"],
    ["lg", "size-10", "w-6 h-6"],
  ] as const)(
    "%s size uses %s well and %s icon",
    (size, wellClass, iconClass) => {
      const { container } = wrap(<IconBox icon="image" size={size} />);
      expect(
        container.querySelector(`[data-tmog-size='${size}']`)?.className,
      ).toContain(wellClass);
      expect(container.querySelector("svg")?.getAttribute("class")).toContain(
        iconClass,
      );
    },
  );

  it("is not a button (distinct from ActionIcon)", () => {
    wrap(<IconBox icon="image" aria-label="thumbnail" />);
    expect(screen.queryByRole("button")).toBeNull();
  });

  it("passes axe accessibility check", async () => {
    const { container } = wrap(<IconBox icon="image" aria-label="thumbnail" />);
    expect(await axe(container)).toHaveNoViolations();
  });
});
