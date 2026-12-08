import { describe, it, expect, vi } from "vitest";
import { render, screen, fireEvent } from "@testing-library/react";
import { MantineProvider } from "@mantine/core";
import { axe } from "vitest-axe";
import { Stepper, StepperStep } from "./Stepper";
import React from "react";

const wrap = (ui: React.ReactElement) =>
  render(<MantineProvider>{ui}</MantineProvider>);

function TestStepper({
  active = 1,
  variant,
  size,
  orientation,
  onStepClick,
  withDescriptions,
  withIcons,
}: {
  active?: number;
  variant?:
    | "default"
    | "primary"
    | "secondary"
    | "danger"
    | "positive"
    | "accent";
  size?: "sm" | "md" | "lg";
  orientation?: "horizontal" | "vertical";
  onStepClick?: (index: number) => void;
  withDescriptions?: boolean;
  withIcons?: boolean;
}) {
  return (
    <Stepper
      active={active}
      variant={variant}
      size={size}
      orientation={orientation}
      onStepClick={onStepClick}
    >
      <StepperStep
        label="Step One"
        description={withDescriptions ? "Completado" : undefined}
        icon={withIcons ? "check" : undefined}
      >
        Content One
      </StepperStep>
      <StepperStep
        label="Step Two"
        description={withDescriptions ? "75%" : undefined}
        icon={withIcons ? "box" : undefined}
      >
        Content Two
      </StepperStep>
      <StepperStep label="Step Three" icon={withIcons ? "truck" : undefined}>
        Content Three
      </StepperStep>
    </Stepper>
  );
}

describe("Stepper v1", () => {
  it("renders all step labels", () => {
    wrap(<TestStepper />);
    expect(screen.getByText("Step One")).toBeTruthy();
    expect(screen.getByText("Step Two")).toBeTruthy();
    expect(screen.getByText("Step Three")).toBeTruthy();
  });

  it("renders the active step's content", () => {
    wrap(<TestStepper active={1} />);
    expect(screen.getByText("Content Two")).toBeTruthy();
  });

  it("marks the active step with data-progress", () => {
    const { container } = wrap(<TestStepper active={1} />);
    const steps = container.querySelectorAll(".mantine-Stepper-step");
    expect(steps[1].getAttribute("data-progress")).toBe("true");
    expect(steps[0].hasAttribute("data-progress")).toBe(false);
    expect(steps[2].hasAttribute("data-progress")).toBe(false);
  });

  it("marks steps before the active one with data-completed", () => {
    const { container } = wrap(<TestStepper active={2} />);
    const steps = container.querySelectorAll(".mantine-Stepper-step");
    expect(steps[0].getAttribute("data-completed")).toBe("true");
    expect(steps[1].getAttribute("data-completed")).toBe("true");
    expect(steps[2].hasAttribute("data-completed")).toBe(false);
  });

  it("renders with active=0 (no completed steps) without throwing", () => {
    const { container } = wrap(<TestStepper active={0} />);
    const steps = container.querySelectorAll(".mantine-Stepper-step");
    expect(steps[0].getAttribute("data-progress")).toBe("true");
    expect(steps[1].hasAttribute("data-completed")).toBe(false);
  });

  it("renders with active at the last index (no upcoming steps) without throwing", () => {
    const { container } = wrap(<TestStepper active={2} />);
    const steps = container.querySelectorAll(".mantine-Stepper-step");
    expect(steps[2].getAttribute("data-progress")).toBe("true");
  });

  it("does not render step index numbers in the marker", () => {
    const { container } = wrap(<TestStepper active={1} />);
    const icon = container.querySelector(".mantine-Stepper-stepIcon");
    expect(icon?.textContent?.trim()).toBe("");
  });

  it("renders descriptions when provided", () => {
    wrap(<TestStepper withDescriptions />);
    expect(screen.getByText("Completado")).toBeTruthy();
    expect(screen.getByText("75%")).toBeTruthy();
  });

  it("renders lucide icons by name instead of numbers", () => {
    const { container } = wrap(<TestStepper withIcons />);
    expect(container.querySelectorAll(".tmog-icon").length).toBeGreaterThan(0);
  });

  it("applies vertical step layout when orientation is vertical", () => {
    const { container } = wrap(<TestStepper orientation="vertical" />);
    const steps = container.querySelector(".mantine-Stepper-steps");
    expect(steps?.className).toContain("flex-col");
  });

  it("applies horizontal step layout by default", () => {
    const { container } = wrap(<TestStepper />);
    const steps = container.querySelector(".mantine-Stepper-steps");
    expect(steps?.className).toContain("flex-row");
  });

  it("calls onStepClick with the clicked step's index", () => {
    const onStepClick = vi.fn();
    wrap(<TestStepper active={0} onStepClick={onStepClick} />);
    fireEvent.click(screen.getByText("Step Two"));
    expect(onStepClick).toHaveBeenCalledWith(1);
  });

  it("renders without error when onStepClick is omitted", () => {
    expect(() => wrap(<TestStepper active={0} />)).not.toThrow();
  });

  it("renders all variants without error", () => {
    const variants = [
      "default",
      "primary",
      "secondary",
      "danger",
      "positive",
      "accent",
    ] as const;
    for (const variant of variants) {
      const { unmount } = wrap(<TestStepper variant={variant} />);
      expect(screen.getByText("Step One")).toBeTruthy();
      unmount();
    }
  });

  it("renders all sizes without error", () => {
    const sizes = ["sm", "md", "lg"] as const;
    for (const size of sizes) {
      const { unmount } = wrap(<TestStepper size={size} />);
      expect(screen.getByText("Step One")).toBeTruthy();
      unmount();
    }
  });

  it("primary variant applies border-primary on the progress step icon", () => {
    const { container } = wrap(<TestStepper active={1} variant="primary" />);
    const icons = container.querySelectorAll(".mantine-Stepper-stepIcon");
    expect(icons[1]?.className).toContain("data-[progress]:border-primary");
  });

  it("completed step icon uses positive fill regardless of variant", () => {
    const { container } = wrap(<TestStepper active={1} variant="accent" />);
    const icons = container.querySelectorAll(".mantine-Stepper-stepIcon");
    expect(icons[0]?.className).toContain("data-[completed]:bg-positive-light");
  });

  it("active connector uses positive fill", () => {
    const { container } = wrap(<TestStepper active={1} />);
    const separator = container.querySelector(".mantine-Stepper-separator");
    expect(separator?.className).toContain("data-[active]:bg-positive-light");
  });

  it("passes axe accessibility check", async () => {
    const { container } = wrap(<TestStepper withDescriptions />);
    expect(await axe(container)).toHaveNoViolations();
  });
});
