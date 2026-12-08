import { describe, it, expect } from "vitest";
import { render, screen } from "@testing-library/react";
import { axe } from "vitest-axe";
import { FieldLabel } from "./FieldLabel";

describe("FieldLabel v1", () => {
  it("renders children", () => {
    render(<FieldLabel>Tamaño</FieldLabel>);
    expect(screen.getByText("Tamaño")).toBeTruthy();
  });

  it("applies mono uppercase tracking classes", () => {
    const { container } = render(<FieldLabel>Opacidad</FieldLabel>);
    const el = container.querySelector("p");
    expect(el?.className).toContain("font-mono");
    expect(el?.className).toContain("uppercase");
    expect(el?.className).toContain("tracking-ultra");
    expect(el?.className).toContain("text-foreground/70");
  });

  it("can render as a label element", () => {
    const { container } = render(
      <FieldLabel as="label" htmlFor="w">
        Width
      </FieldLabel>,
    );
    expect(container.querySelector("label")?.getAttribute("for")).toBe("w");
  });

  it("passes axe accessibility check", async () => {
    const { container } = render(<FieldLabel>Tamaño</FieldLabel>);
    expect(await axe(container)).toHaveNoViolations();
  });
});
