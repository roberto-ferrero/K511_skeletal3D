import { describe, it, expect } from "vitest";
import { render, screen } from "@testing-library/react";
import { MantineProvider } from "@mantine/core";
import { axe } from "vitest-axe";
import {
  BaseLayout,
  BaseLayoutHeader,
  BaseLayoutToolbar,
  BaseLayoutLeftBar,
  BaseLayoutRightBar,
} from "./BaseLayout";
import React from "react";

const wrap = (ui: React.ReactElement) =>
  render(<MantineProvider>{ui}</MantineProvider>);

describe("BaseLayout v1", () => {
  it("renders children inside main", () => {
    wrap(<BaseLayout>Page content</BaseLayout>);
    expect(screen.getByText("Page content")).toBeTruthy();
    expect(screen.getByRole("main")).toBeTruthy();
  });

  it("renders toolbar when BaseLayoutToolbar is provided", () => {
    wrap(
      <BaseLayout>
        <BaseLayoutToolbar>Toolbar content</BaseLayoutToolbar>
        Content
      </BaseLayout>,
    );
    expect(screen.getByText("Toolbar content")).toBeTruthy();
  });

  it("does not render toolbar div when BaseLayoutToolbar is omitted", () => {
    const { container } = wrap(<BaseLayout>Content</BaseLayout>);
    const divs = container.querySelectorAll("div[style*='topbar']");
    expect(divs.length).toBe(0);
  });

  it("renders left sidebar when BaseLayoutLeftBar is provided", () => {
    wrap(
      <BaseLayout>
        <BaseLayoutLeftBar>Left content</BaseLayoutLeftBar>
        Content
      </BaseLayout>,
    );
    const asides = document.querySelectorAll("aside");
    expect(asides.length).toBe(1);
    expect(screen.getByText("Left content")).toBeTruthy();
    expect(asides[0].getAttribute("aria-label")).toBe("Left sidebar");
  });

  it("renders right sidebar when BaseLayoutRightBar is provided", () => {
    wrap(
      <BaseLayout>
        <BaseLayoutRightBar>Right content</BaseLayoutRightBar>
        Content
      </BaseLayout>,
    );
    const asides = document.querySelectorAll("aside");
    expect(asides.length).toBe(1);
    expect(screen.getByText("Right content")).toBeTruthy();
    expect(asides[0].getAttribute("aria-label")).toBe("Right sidebar");
  });

  it("renders both sidebars when both are provided", () => {
    wrap(
      <BaseLayout>
        <BaseLayoutLeftBar>Left</BaseLayoutLeftBar>
        <BaseLayoutRightBar>Right</BaseLayoutRightBar>
        Content
      </BaseLayout>,
    );
    const asides = document.querySelectorAll("aside");
    expect(asides.length).toBe(2);
  });

  it("renders no aside elements when no sidebars are provided", () => {
    wrap(<BaseLayout>Content</BaseLayout>);
    expect(document.querySelectorAll("aside").length).toBe(0);
  });

  it("renders slots in the correct grid area regardless of JSX order", () => {
    const { container } = wrap(
      <BaseLayout>
        <BaseLayoutRightBar>Right</BaseLayoutRightBar>
        <BaseLayoutHeader>Header</BaseLayoutHeader>
        Content
        <BaseLayoutLeftBar>Left</BaseLayoutLeftBar>
      </BaseLayout>,
    );
    const header = container.querySelector('[style*="grid-area: header"]');
    const asides = document.querySelectorAll("aside");
    expect(header?.textContent).toBe("Header");
    expect(asides[0].getAttribute("aria-label")).toBe("Left sidebar");
    expect(asides[0].textContent).toBe("Left");
    expect(asides[1].getAttribute("aria-label")).toBe("Right sidebar");
    expect(asides[1].textContent).toBe("Right");
    expect(screen.getByRole("main").textContent).toBe("Content");
  });

  it("passes axe accessibility check with all slots filled", async () => {
    const { container } = wrap(
      <BaseLayout>
        <BaseLayoutToolbar>Toolbar</BaseLayoutToolbar>
        <BaseLayoutLeftBar>
          <nav>
            <ul>
              <li>Item</li>
            </ul>
          </nav>
        </BaseLayoutLeftBar>
        <BaseLayoutRightBar>Properties</BaseLayoutRightBar>
        <h1>Main content</h1>
      </BaseLayout>,
    );
    expect(await axe(container)).toHaveNoViolations();
  });
});
