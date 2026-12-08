import { describe, it, expect } from "vitest";
import { render, screen } from "@testing-library/react";
import { MantineProvider } from "@mantine/core";
import { axe } from "vitest-axe";
import { Code } from "./Code";
import React from "react";

const wrap = (ui: React.ReactElement) =>
  render(<MantineProvider>{ui}</MantineProvider>);

describe("Code v1", () => {
  it("renders its children", () => {
    wrap(<Code>npm run build</Code>);
    expect(screen.getByText("npm run build")).toBeTruthy();
  });

  it("renders inline as a <code> element by default", () => {
    const { container } = wrap(<Code>token_abc</Code>);
    const el = container.querySelector("code");
    expect(el?.tagName).toBe("CODE");
    expect(el?.className).toContain("px-xs");
  });

  it("renders a <pre> and block styling when block is set", () => {
    const { container } = wrap(<Code block>{"{\n  a: 1\n}"}</Code>);
    const el = container.querySelector("pre");
    expect(el?.tagName).toBe("PRE");
    expect(el?.className).toContain("overflow-x-auto");
    expect(el?.className).toContain("whitespace-pre");
  });

  it("block <pre> has tabIndex={0} for keyboard-accessible scrolling", () => {
    const { container } = wrap(<Code block>long content</Code>);
    const el = container.querySelector("pre");
    expect(el?.getAttribute("tabindex")).toBe("0");
  });

  it("applies the monospace and surface classes to the root", () => {
    const { container } = wrap(<Code>x</Code>);
    const el = container.querySelector("code");
    expect(el?.className).toContain("font-mono");
    expect(el?.className).toContain("bg-ghost");
  });

  it("forwards a custom className", () => {
    const { container } = wrap(<Code className="w-40">x</Code>);
    const el = container.querySelector("code");
    expect(el?.className).toContain("w-40");
  });

  it("does not delegate to MantineCode — renders native <code> and <pre>", () => {
    const { container: inlineContainer } = wrap(<Code>snippet</Code>);
    const { container: blockContainer } = wrap(<Code block>block</Code>);
    expect(inlineContainer.querySelector(".mantine-Code-root")).toBeNull();
    expect(blockContainer.querySelector(".mantine-Code-root")).toBeNull();
  });

  it("long JSON payload renders without overflow in block mode", () => {
    const payload = JSON.stringify(
      {
        id: "prj_01H8XZ",
        endpoints: Array.from(
          { length: 20 },
          (_, i) => `/api/v1/resource/${i}`,
        ),
      },
      null,
      2,
    );
    const { container } = wrap(
      <div style={{ maxWidth: 280 }}>
        <Code block>{payload}</Code>
      </div>,
    );
    const el = container.querySelector("pre");
    expect(el?.className).toContain("overflow-x-auto");
  });

  it("passes axe accessibility check", async () => {
    const { container } = wrap(<Code>token_abc</Code>);
    expect(await axe(container)).toHaveNoViolations();
  });
});
