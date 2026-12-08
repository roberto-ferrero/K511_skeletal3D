import { describe, it, expect } from "vitest";
import { render, screen } from "@testing-library/react";
import { MantineProvider } from "@mantine/core";
import { axe } from "vitest-axe";
import { NavLink } from "./NavLink";
import React from "react";

const wrap = (ui: React.ReactElement) =>
  render(<MantineProvider>{ui}</MantineProvider>);

describe("NavLink v1", () => {
  it("renders as <a> by default", () => {
    const { container } = wrap(<NavLink href="#">Home</NavLink>);
    expect(container.querySelector("a")).toBeTruthy();
  });

  it("renders as the passed 'as' component", () => {
    const Custom = (props: React.HTMLAttributes<HTMLButtonElement>) => (
      <button {...props} />
    );
    const { container } = wrap(<NavLink as={Custom}>Home</NavLink>);
    expect(container.querySelector("button")).toBeTruthy();
  });

  it("renders children label", () => {
    wrap(<NavLink href="#">Dashboard</NavLink>);
    expect(screen.getByText("Dashboard")).toBeTruthy();
  });

  it("idle: uses transparent border, muted text, and foreground hover wash", () => {
    const { container } = wrap(<NavLink href="#">Home</NavLink>);
    const root = container.querySelector("a");
    expect(root?.className).toContain("border-transparent");
    expect(root?.className).toContain("text-foreground/60");
    expect(root?.className).toContain("hover:bg-foreground/5");
    expect(root?.className).toContain("hover:text-foreground");
    expect(root?.className).toContain("rounded-lg");
    expect(root?.className).toContain("px-2.5");
    expect(root?.className).toContain("py-2");
  });

  it("active: uses primary gradient, cyan-50 border, and glow; no corner spans", () => {
    const { container } = wrap(
      <NavLink href="#" active>
        Home
      </NavLink>,
    );
    const root = container.querySelector("a");
    expect(root?.className).toContain("from-primary/15");
    expect(root?.className).toContain("to-primary/5");
    expect(root?.className).toContain("border-primary/50");
    expect(root?.className).toContain("bg-gradient-to-r");
    expect(container.querySelectorAll("span[aria-hidden]").length).toBe(0);
  });

  it("active=true: sets data-active and aria-current", () => {
    const { container } = wrap(
      <NavLink href="#" active>
        Home
      </NavLink>,
    );
    const root = container.querySelector("a");
    expect(root?.hasAttribute("data-active")).toBe(true);
    expect(root?.getAttribute("aria-current")).toBe("page");
  });

  it("active=false: does not set data-active attribute", () => {
    const { container } = wrap(<NavLink href="#">Home</NavLink>);
    expect(container.querySelector("[data-active]")).toBeNull();
  });

  it("displayType=default: does not set data-active when inactive", () => {
    const { container } = wrap(
      <NavLink href="#" displayType="default">
        Home
      </NavLink>,
    );
    expect(container.querySelector("[data-active]")).toBeNull();
  });

  it("displayType=inline: uses inicio rail-item padding and gap", () => {
    const { container } = wrap(
      <NavLink href="#" displayType="inline">
        Home
      </NavLink>,
    );
    const root = container.querySelector("a");
    expect(root?.className).toContain("px-1.5");
    expect(root?.className).toContain("py-2");
    expect(root?.className).toContain("gap-3");
    expect(container.querySelector("span")).toBeTruthy();
  });

  it("displayType=inline with icon: uses a size-8 icon well", () => {
    const { container } = wrap(
      <NavLink href="#" displayType="inline" icon="image">
        Home
      </NavLink>,
    );
    const well = container.querySelector("a > span");
    expect(well?.className).toContain("size-8");
    expect(well?.className).toContain("grid");
    expect(well?.querySelector("svg")).toBeTruthy();
  });

  it("disabled: sets aria-disabled attribute", () => {
    const { container } = wrap(
      <NavLink href="#" disabled>
        Home
      </NavLink>,
    );
    expect(container.querySelector("[aria-disabled]")).toBeTruthy();
  });

  it("disabled: sets data-disabled attribute", () => {
    const { container } = wrap(
      <NavLink href="#" disabled>
        Home
      </NavLink>,
    );
    expect(container.querySelector("[data-disabled]")).toBeTruthy();
  });

  it("disabled: root has disabled:pointer-events-none class", () => {
    const { container } = wrap(
      <NavLink href="#" disabled>
        Home
      </NavLink>,
    );
    const root = container.querySelector("a");
    expect(root?.className).toContain("disabled:pointer-events-none");
  });

  it("disabled: root has data-[disabled]:opacity-30 class", () => {
    const { container } = wrap(
      <NavLink href="#" disabled>
        Home
      </NavLink>,
    );
    const root = container.querySelector("a");
    expect(root?.className).toContain("data-[disabled]:opacity-30");
  });

  it("not disabled: no aria-disabled or data-disabled attributes", () => {
    const { container } = wrap(<NavLink href="#">Home</NavLink>);
    expect(container.querySelector("[aria-disabled]")).toBeNull();
    expect(container.querySelector("[data-disabled]")).toBeNull();
  });

  it("as=button with disabled: button receives native disabled attribute", () => {
    const { container } = wrap(
      <NavLink as="button" disabled>
        Home
      </NavLink>,
    );
    const btn = container.querySelector("button");
    expect((btn as HTMLButtonElement).disabled).toBe(true);
  });

  it("passes axe accessibility check", async () => {
    const { container } = wrap(<NavLink href="/home">Home</NavLink>);
    expect(await axe(container)).toHaveNoViolations();
  });
});
