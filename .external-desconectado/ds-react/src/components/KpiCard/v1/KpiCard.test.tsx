import { describe, it, expect } from "vitest";
import { render, screen } from "@testing-library/react";
import { axe } from "vitest-axe";
import { KpiCard } from "./KpiCard";

describe("KpiCard v1", () => {
  it("renders label, value, and hint", () => {
    render(
      <KpiCard
        label="Proyectos"
        value={6}
        hint="2 publicados"
        icon="folder"
        variant="primary"
      />,
    );
    expect(screen.getByText("Proyectos")).toBeTruthy();
    expect(screen.getByText("6")).toBeTruthy();
    expect(screen.getByText("2 publicados")).toBeTruthy();
  });

  it("renders an icon when provided", () => {
    const { container } = render(
      <KpiCard label="Assets" value={8} icon="box" variant="accent" />,
    );
    expect(container.querySelector(".tmog-icon")).toBeTruthy();
  });

  it("passes axe accessibility check", async () => {
    const { container } = render(
      <KpiCard label="Vistas hoy" value="1.2k" hint="+18% vs ayer" />,
    );
    expect(await axe(container)).toHaveNoViolations();
  });
});
