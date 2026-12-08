import { describe, it, expect } from "vitest";
import { render, screen } from "@testing-library/react";
import { axe } from "vitest-axe";
import { RailItem } from "./RailItem";

describe("RailItem v1", () => {
  it("renders label and description", () => {
    render(
      <RailItem
        icon="image"
        label="CMS Suite"
        description="Páginas y Contenido"
      />,
    );
    expect(screen.getByText("CMS Suite")).toBeTruthy();
    expect(screen.getByText("Páginas y Contenido")).toBeTruthy();
  });

  it("keeps the label visible without hover", () => {
    const { container } = render(<RailItem icon="image" label="Assets" />);
    const text = container.querySelector(".rail-item > span:last-child");
    expect(text?.className.split(/\s+/)).toContain("label");
    expect(text?.className.split(/\s+/)).not.toContain("opacity-0");
    expect(text?.className).not.toContain("group-hover/rail:opacity-100");
  });

  it("active state sets aria-current", () => {
    render(<RailItem icon="image" label="Assets" active />);
    expect(screen.getByRole("button").getAttribute("aria-current")).toBe(
      "page",
    );
  });

  it("passes axe accessibility check", async () => {
    const { container } = render(<RailItem icon="image" label="Analytics" />);
    expect(await axe(container)).toHaveNoViolations();
  });
});
