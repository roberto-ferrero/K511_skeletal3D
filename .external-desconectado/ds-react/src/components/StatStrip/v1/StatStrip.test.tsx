import { describe, it, expect } from "vitest";
import { render, screen } from "@testing-library/react";
import { axe } from "vitest-axe";
import { StatStrip } from "./StatStrip";

describe("StatStrip v1", () => {
  it("renders values and labels", () => {
    render(
      <StatStrip
        items={[
          { value: "6", label: "Proyectos", variant: "primary" },
          { value: "1.2k", label: "Vistas hoy", variant: "positive" },
        ]}
      />,
    );
    expect(screen.getByText("6")).toBeTruthy();
    expect(screen.getByText("Proyectos")).toBeTruthy();
    expect(screen.getByText("1.2k")).toBeTruthy();
  });

  it("passes axe accessibility check", async () => {
    const { container } = render(
      <StatStrip
        items={[{ value: "2", label: "Publicados", variant: "third" }]}
      />,
    );
    expect(await axe(container)).toHaveNoViolations();
  });
});
