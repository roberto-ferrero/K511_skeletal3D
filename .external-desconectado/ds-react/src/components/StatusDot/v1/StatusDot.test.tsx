import { describe, it, expect } from "vitest";
import { render } from "@testing-library/react";
import { axe } from "vitest-axe";
import { StatusDot, type StatusDotVariant } from "./StatusDot";

describe("StatusDot v1", () => {
  it("renders a decorative status indicator", () => {
    const { container } = render(<StatusDot variant="positive" />);
    const root = container.querySelector("[data-tmog-variant='positive']");
    expect(root).toBeTruthy();
    expect(root?.getAttribute("aria-hidden")).toBe("true");
  });

  it.each([
    ["primary", "bg-primary"],
    ["secondary", "bg-secondary"],
    ["danger", "bg-danger"],
    ["positive", "bg-positive"],
    ["accent", "bg-accent"],
    ["third", "bg-third"],
  ] as [StatusDotVariant, string][])(
    "%s variant applies %s",
    (variant, bgClass) => {
      const { container } = render(<StatusDot variant={variant} />);
      expect(
        container.querySelector("[data-tmog-variant]")?.className,
      ).toContain(bgClass);
    },
  );

  it("passes axe accessibility check", async () => {
    const { container } = render(<StatusDot variant="primary" />);
    expect(await axe(container)).toHaveNoViolations();
  });
});
