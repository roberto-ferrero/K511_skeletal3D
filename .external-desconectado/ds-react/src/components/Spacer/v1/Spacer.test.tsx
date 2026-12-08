import { describe, it, expect } from "vitest";
import { render } from "@testing-library/react";
import { axe } from "vitest-axe";
import { Spacer } from "./Spacer";

describe("Spacer v1", () => {
  it("renders as an hr element", () => {
    const { container } = render(<Spacer />);
    expect(container.querySelector("hr")).toBeTruthy();
  });

  it("applies default variant class", () => {
    const { container } = render(<Spacer />);
    expect(container.querySelector("hr")?.className).toContain(
      "border-input-fg/50",
    );
  });

  it("applies default spacing class", () => {
    const { container } = render(<Spacer />);
    expect(container.querySelector("hr")?.className).toContain("my-md");
  });

  it("applies danger variant class", () => {
    const { container } = render(<Spacer variant="danger" />);
    expect(container.querySelector("hr")?.className).toContain(
      "border-danger-light/50",
    );
  });

  it("applies positive variant class", () => {
    const { container } = render(<Spacer variant="positive" />);
    expect(container.querySelector("hr")?.className).toContain(
      "border-positive-light/50",
    );
  });

  it("applies primary variant class", () => {
    const { container } = render(<Spacer variant="primary" />);
    expect(container.querySelector("hr")?.className).toContain(
      "border-primary-light/50",
    );
  });

  it("applies secondary variant class", () => {
    const { container } = render(<Spacer variant="secondary" />);
    expect(container.querySelector("hr")?.className).toContain(
      "border-secondary-light/50",
    );
  });

  it("applies accent variant class", () => {
    const { container } = render(<Spacer variant="accent" />);
    expect(container.querySelector("hr")?.className).toContain(
      "border-accent-light/50",
    );
  });

  it("applies custom spacing", () => {
    const { container } = render(<Spacer spacing="xl" />);
    expect(container.querySelector("hr")?.className).toContain("my-xl");
  });

  it("passes axe accessibility check", async () => {
    const { container } = render(<Spacer />);
    expect(await axe(container)).toHaveNoViolations();
  });
});
