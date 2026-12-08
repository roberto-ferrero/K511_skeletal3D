import { describe, it, expect } from "vitest";
import { render, screen } from "@testing-library/react";
import { MantineProvider } from "@mantine/core";
import { axe } from "vitest-axe";
import { Badge, type BadgeVariant } from "./Badge";
import React from "react";

const wrap = (ui: React.ReactElement) =>
  render(<MantineProvider>{ui}</MantineProvider>);

describe("Badge v1", () => {
  it("renders children text", () => {
    wrap(<Badge>New</Badge>);
    expect(screen.getByText("New")).toBeTruthy();
  });

  it.each([
    ["default", "bg-white", "text-black"],
    ["primary", "bg-primary", "text-black"],
    ["secondary", "bg-secondary", "text-black"],
    ["danger", "bg-danger", "text-danger-fg"],
    ["positive", "bg-positive", "text-black"],
    ["accent", "bg-accent", "text-accent-fg"],
    ["third", "bg-third", "text-third-fg"],
  ] as [BadgeVariant, string, string][])(
    "%s variant applies %s and %s classes",
    (variant, bgClass, textClass) => {
      const { container } = wrap(<Badge variant={variant}>Label</Badge>);
      const root = container.querySelector(".mantine-Badge-root");
      expect(root?.className).toContain(bgClass);
      expect(root?.className).toContain(textClass);
    },
  );

  it("filled uses the outline type: mono and tracking-wide", () => {
    const { container } = wrap(<Badge>New</Badge>);
    const root = container.querySelector(".mantine-Badge-root");
    expect(root?.className).toContain("font-mono");
    expect(root?.className).toContain("tracking-wide");
    expect(root?.className).toContain("bg-white");
    expect(root?.className).not.toContain("font-sans");
  });

  it("sm size applies outline padding and text-2xs label", () => {
    const { container } = wrap(<Badge size="sm">Label</Badge>);
    const root = container.querySelector(".mantine-Badge-root");
    const label = container.querySelector(".mantine-Badge-label");
    expect(root?.className).toContain("px-1.5");
    expect(root?.className).toContain("py-0.5");
    expect(label?.className).toContain("text-2xs");
  });

  it("lg size applies outline padding and text-sm label", () => {
    const { container } = wrap(<Badge size="lg">Label</Badge>);
    const root = container.querySelector(".mantine-Badge-root");
    const label = container.querySelector(".mantine-Badge-label");
    expect(root?.className).toContain("px-2.5");
    expect(root?.className).toContain("py-1.5");
    expect(label?.className).toContain("text-sm");
  });

  it("icon renders a leading section", () => {
    const { container } = wrap(<Badge icon="check">Done</Badge>);
    expect(container.querySelector(".mantine-Badge-section")).toBeTruthy();
  });

  it("omitting icon renders no leading section", () => {
    const { container } = wrap(<Badge>Done</Badge>);
    expect(container.querySelector(".mantine-Badge-section")).toBeNull();
  });

  it("passes axe accessibility check", async () => {
    const { container } = wrap(<Badge>New</Badge>);
    expect(await axe(container)).toHaveNoViolations();
  });

  it("outline appearance is a bordered mono tag", () => {
    const { container } = wrap(
      <Badge appearance="outline" variant="positive">
        Publicado
      </Badge>,
    );
    const tag = container.querySelector("[data-appearance='outline']");
    expect(tag?.className).toContain("font-mono");
    expect(tag?.className).toContain("border-positive/35");
    expect(tag?.className).toContain("rounded");
    expect(tag?.className).not.toContain("rounded-full");
  });

  it("pill appearance is a rounded outline", () => {
    const { container } = wrap(
      <Badge appearance="pill" variant="positive" leading={<span>dot</span>}>
        ONLINE
      </Badge>,
    );
    const tag = container.querySelector("[data-appearance='pill']");
    expect(tag?.className).toContain("rounded-full");
    expect(tag?.textContent).toContain("ONLINE");
    expect(tag?.textContent).toContain("dot");
  });

  it("leading prop takes precedence over icon when both provided", () => {
    const { container } = wrap(
      <Badge leading={<span data-testid="custom-leading">★</span>} icon="check">
        Priority
      </Badge>,
    );
    expect(
      container.querySelector("[data-testid='custom-leading']"),
    ).toBeTruthy();
  });
});
