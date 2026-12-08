import { describe, it, expect } from "vitest";
import { render, screen } from "@testing-library/react";
import { axe } from "vitest-axe";
import { Navigation } from "./Navigation";
import { NavLink } from "../../NavLink";
import { RailItem } from "../../RailItem";
import React from "react";

const wrap = (ui: React.ReactElement) => render(ui);

describe("Navigation v1", () => {
  it("renders nav element", () => {
    const { container } = wrap(
      <Navigation>
        <li>Item</li>
      </Navigation>,
    );
    expect(container.querySelector("nav")).toBeTruthy();
  });

  it("renders a collapsed rail panel that expands on hover", () => {
    const { container } = wrap(
      <Navigation>
        <li>Item</li>
      </Navigation>,
    );
    const frame = container.firstElementChild;
    const nav = container.querySelector("nav");
    expect(frame?.className).toContain("w-16");
    expect(frame?.className).toContain("self-stretch");
    expect(nav?.className).toContain("w-16");
    expect(nav?.className).toContain("hover:w-60");
    expect(nav?.className).toContain("border-r");
    expect(nav?.className).toContain("border-foreground/5");
    expect(nav?.className).toContain("from-ground");
    expect(nav?.className).toContain("to-background");
    expect(nav?.className).toContain("py-4");
    expect(nav?.className).toContain("overflow-hidden");
  });

  it("renders ul element", () => {
    const { container } = wrap(
      <Navigation>
        <li>Item</li>
      </Navigation>,
    );
    expect(container.querySelector("ul")).toBeTruthy();
  });

  it("renders title when provided", () => {
    wrap(
      <Navigation title="Main Menu">
        <li>Item</li>
      </Navigation>,
    );
    expect(screen.getByText("Main Menu")).toBeTruthy();
  });

  it("hides the title until the rail is hovered", () => {
    wrap(
      <Navigation title="Main Menu">
        <li>Item</li>
      </Navigation>,
    );
    const wrapEl = screen.getByText("Main Menu").parentElement;
    expect(wrapEl?.className).toContain("opacity-0");
    expect(wrapEl?.className).toContain("group-hover/rail:opacity-100");
  });

  it("hides item labels in the collapsed rail and reveals them on hover", () => {
    const { container } = wrap(
      <Navigation>
        <li>
          <NavLink href="#" icon="image" displayType="inline">
            CMS Suite
          </NavLink>
        </li>
        <li>
          <RailItem icon="layers" label="ERP" />
        </li>
      </Navigation>,
    );
    const nav = container.querySelector("nav");
    expect(nav?.className).toContain("group/rail");
    expect(nav?.className).toContain("overflow-hidden");
    expect(nav?.className).toContain("[&_.label]:opacity-0");
    expect(nav?.className).toContain("[&_.label]:pointer-events-none");
    expect(nav?.className).toContain("group-hover/rail:[&_.label]:opacity-100");
    expect(nav?.className).toContain(
      "group-hover/rail:[&_.label]:pointer-events-auto",
    );

    const navLabel = screen.getByText("CMS Suite");
    expect(navLabel.className.split(/\s+/)).toContain("label");
    expect(navLabel.className.split(/\s+/)).not.toContain("opacity-0");

    const railLabel = container.querySelector(".rail-item > span:last-child");
    expect(railLabel?.className.split(/\s+/)).toContain("label");
    expect(railLabel?.className.split(/\s+/)).not.toContain("opacity-0");
    expect(railLabel?.className).not.toContain("group-hover/rail:opacity-100");

    expect(container.querySelectorAll("svg").length).toBe(2);
  });

  it("does not render an icon when titleIcon is omitted", () => {
    const { container } = wrap(
      <Navigation title="Main Menu">
        <li>Item</li>
      </Navigation>,
    );
    expect(container.querySelector("svg")).toBeNull();
    expect(screen.getByText("M")).toBeTruthy();
  });

  it("renders an icon when titleIcon is provided", () => {
    const { container } = wrap(
      <Navigation title="Main Menu" titleIcon="folder">
        <li>Item</li>
      </Navigation>,
    );
    expect(container.querySelector("svg")).toBeTruthy();
  });

  it("does not render title element when title is omitted", () => {
    wrap(
      <Navigation>
        <li>Item</li>
      </Navigation>,
    );
    expect(screen.queryByRole("heading")).toBeNull();
  });

  it("does not render decorative corner spans", () => {
    const { container } = wrap(
      <Navigation>
        <li>Item</li>
      </Navigation>,
    );
    expect(container.querySelectorAll("span[aria-hidden]").length).toBe(0);
  });

  it("renders children inside ul", () => {
    wrap(
      <Navigation>
        <li>Nav item</li>
      </Navigation>,
    );
    expect(screen.getByText("Nav item")).toBeTruthy();
  });

  it("lays out items as a vertical rail list", () => {
    const { container } = wrap(
      <Navigation>
        <li>Item</li>
      </Navigation>,
    );
    const list = container.querySelector("ul");
    expect(list?.className).toContain("flex-col");
    expect(list?.className).toContain("gap-0.5");
    expect(list?.className).toContain("px-2");
    expect(list?.className).toContain("shrink-0");
    expect(list?.className).not.toContain("overflow-y-auto");
  });

  it("passes axe accessibility check", async () => {
    const { container } = wrap(
      <Navigation title="Menu">
        <li>
          <a href="#">Home</a>
        </li>
      </Navigation>,
    );
    expect(await axe(container)).toHaveNoViolations();
  });
});
