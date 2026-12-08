import { describe, it, expect } from "vitest";
import { render, screen } from "@testing-library/react";
import { MantineProvider } from "@mantine/core";
import { axe } from "vitest-axe";
import {
  Toolbar,
  ToolbarButton,
  ToolbarDivider,
  ToolbarGroup,
  ToolbarLabel,
  ToolbarValue,
} from "./Toolbar";
import React from "react";

const wrap = (ui: React.ReactElement) =>
  render(<MantineProvider>{ui}</MantineProvider>);

describe("Toolbar v1", () => {
  it("renders children", () => {
    wrap(
      <Toolbar>
        <button>Action</button>
      </Toolbar>,
    );
    expect(screen.getByText("Action")).toBeTruthy();
  });

  it("applies horizontal flex direction by default", () => {
    const { container } = wrap(
      <Toolbar>
        <button>A</button>
      </Toolbar>,
    );
    const root = container.querySelector('[role="toolbar"]') as HTMLElement;
    expect(root.className).toContain("flex-row");
  });

  it("applies vertical flex direction when orientation is vertical", () => {
    const { container } = wrap(
      <Toolbar orientation="vertical">
        <button>A</button>
      </Toolbar>,
    );
    const root = container.querySelector('[role="toolbar"]') as HTMLElement;
    expect(root.className).toContain("flex-col");
  });

  it("forwards className to root element", () => {
    const { container } = wrap(
      <Toolbar className="custom-class">
        <button>A</button>
      </Toolbar>,
    );
    const root = container.querySelector('[role="toolbar"]') as HTMLElement;
    expect(root.className).toContain("custom-class");
  });

  it("marks the active tool and renders the canvas label", () => {
    wrap(
      <Toolbar>
        <ToolbarGroup>
          <ToolbarButton icon="mouse-pointer-2" active aria-label="Select" />
          <ToolbarDivider />
        </ToolbarGroup>
        <ToolbarLabel>Lienzo</ToolbarLabel>
        <ToolbarValue>100%</ToolbarValue>
      </Toolbar>,
    );
    const active = screen.getByRole("button", { name: "Select" });
    expect(active.getAttribute("data-active")).toBe("true");
    expect(active.getAttribute("aria-current")).toBe("true");
    expect(active.className).toContain("size-8");
    expect(active.className).toContain("rounded-lg");
    expect(active.className).toContain("hover:bg-primary/10");
    expect(screen.getByText("Lienzo").className).toContain("italic");
    expect(screen.getByRole("button", { name: "100%" })).toBeTruthy();
  });

  it("passes axe accessibility check", async () => {
    const { container } = wrap(
      <Toolbar>
        <button aria-label="Bold">B</button>
        <button aria-label="Italic">I</button>
      </Toolbar>,
    );
    expect(await axe(container)).toHaveNoViolations();
  });

  it("floating appearance is the centered canvas toolbar", () => {
    const { container } = wrap(
      <Toolbar appearance="floating">
        <ToolbarGroup>
          <ToolbarButton icon="type" active aria-label="Text" />
          <ToolbarButton icon="square" aria-label="Rectangle" />
        </ToolbarGroup>
        <ToolbarDivider />
        <ToolbarButton icon="eye" aria-label="Preview" />
      </Toolbar>,
    );
    const root = container.querySelector('[role="toolbar"]') as HTMLElement;
    expect(root.getAttribute("data-appearance")).toBe("floating");
    expect(root.className).toContain("w-fit");
    expect(root.className).toContain("self-center");
    expect(root.className).toContain("rounded-xl");
    expect(root.className).toContain("px-1.5");
    expect(root.className).toContain("py-1.5");
    expect(root.className).toContain("gap-xxs");
    expect(root.className).not.toContain("border-b");
    expect(
      screen.getByRole("button", { name: "Text" }).getAttribute("data-active"),
    ).toBe("true");
  });
});
