import { describe, it, expect } from "vitest";
import { render, screen } from "@testing-library/react";
import { axe } from "vitest-axe";
import { SectionLabel } from "./SectionLabel";

describe("SectionLabel v1", () => {
  it("renders children", () => {
    render(<SectionLabel>Continuar</SectionLabel>);
    expect(screen.getByText("Continuar")).toBeTruthy();
  });

  it("passes axe accessibility check", async () => {
    const { container } = render(<SectionLabel>Pendiente</SectionLabel>);
    expect(await axe(container)).toHaveNoViolations();
  });
});
