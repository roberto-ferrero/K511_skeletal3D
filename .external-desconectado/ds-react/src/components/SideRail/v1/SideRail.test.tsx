import { describe, it, expect } from "vitest";
import { render, screen } from "@testing-library/react";
import { axe } from "vitest-axe";
import { SideRail } from "./SideRail";
import { RailItem } from "../../RailItem";

describe("SideRail v1", () => {
  it("renders brand, modules, and footer slots", () => {
    render(
      <SideRail
        brand={<div>Brand</div>}
        modulesLabel="MÓDULOS"
        modules={<RailItem icon="image" label="CMS Suite" />}
        footer={<div>Footer</div>}
      />,
    );
    expect(screen.getByText("Brand")).toBeTruthy();
    expect(screen.getByText("MÓDULOS")).toBeTruthy();
    expect(screen.getByText("CMS Suite")).toBeTruthy();
    expect(screen.getByText("Footer")).toBeTruthy();
  });

  it("renders as an in-flow aside so the rail has height", () => {
    const { container } = render(
      <SideRail modules={<RailItem icon="image" label="Assets" />} />,
    );
    const aside = container.querySelector("aside");
    expect(aside).toBeTruthy();
    const panel = aside?.firstElementChild as HTMLElement | null;
    expect(panel?.className.split(/\s+/)).not.toContain("absolute");
    expect(panel?.className.split(/\s+/)).not.toContain("outline");
  });

  it("passes axe accessibility check", async () => {
    const { container } = render(
      <SideRail modules={<RailItem icon="image" label="Assets" />} />,
    );
    expect(await axe(container)).toHaveNoViolations();
  });
});
