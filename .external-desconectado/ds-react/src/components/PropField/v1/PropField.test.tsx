import { describe, it, expect } from "vitest";
import { render, screen } from "@testing-library/react";
import { axe } from "vitest-axe";
import { PropField } from "./PropField";

describe("PropField v1", () => {
  it("renders a labeled compact field", () => {
    render(<PropField label="Tamaño" prefix="W" placeholder="—" />);
    expect(screen.getByLabelText("Tamaño")).toBeTruthy();
    expect(screen.getByText("W")).toBeTruthy();
  });

  it("renders a leading icon when provided", () => {
    const { container } = render(
      <PropField label="Rotación" icon="rotate-ccw" defaultValue="0°" />,
    );
    expect(container.querySelector(".tmog-icon")).toBeTruthy();
  });

  it("right-aligns the value when align=end", () => {
    const { container } = render(
      <PropField label="X" prefix="X" align="end" />,
    );
    expect(container.querySelector("input")?.className).toContain("text-right");
  });

  it("disables the input and marks the wrapper", () => {
    const { container } = render(<PropField label="H" prefix="H" disabled />);
    expect((screen.getByLabelText("H") as HTMLInputElement).disabled).toBe(
      true,
    );
    expect(container.querySelector("[data-disabled='true']")).toBeTruthy();
  });

  it("passes axe accessibility check", async () => {
    const { container } = render(
      <PropField label="Opacidad" defaultValue="100%" />,
    );
    expect(await axe(container)).toHaveNoViolations();
  });
});
