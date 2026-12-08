import { describe, it, expect } from "vitest";
import { render } from "@testing-library/react";
import { axe } from "vitest-axe";
import { PageThumb } from "./PageThumb";

describe("PageThumb v1", () => {
  it("renders a dotted panel with aspect ratio", () => {
    const { container } = render(<PageThumb variant="secondary" />);
    const root = container.firstElementChild;
    expect(root?.className).toContain("aspect-[4/3]");
    expect(root?.getAttribute("data-tmog-variant")).toBe("secondary");
  });

  it("passes axe accessibility check", async () => {
    const { container } = render(<PageThumb />);
    expect(await axe(container)).toHaveNoViolations();
  });
});
