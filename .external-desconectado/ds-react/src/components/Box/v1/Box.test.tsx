import { describe, it, expect } from "vitest";
import { render } from "@testing-library/react";
import { axe } from "vitest-axe";
import { Box } from "./Box";

describe("Box v1", () => {
  it("renders a div by default", () => {
    const { container } = render(<Box>content</Box>);
    expect(container.querySelector("div")).toBeTruthy();
  });

  it("renders a section when as='section'", () => {
    const { container } = render(<Box as="section">content</Box>);
    expect(container.querySelector("section")).toBeTruthy();
    expect(container.firstElementChild?.tagName).toBe("SECTION");
  });

  it("applies variant border class when variant='default'", () => {
    const { container } = render(<Box variant="default">content</Box>);
    expect(container.firstElementChild?.firstElementChild?.className).toContain(
      "border-foreground/20",
    );
  });

  it("applies primary variant border class", () => {
    const { container } = render(<Box variant="primary">content</Box>);
    expect(container.firstElementChild?.firstElementChild?.className).toContain(
      "border-primary/20",
    );
  });

  it("applies secondary variant border class", () => {
    const { container } = render(<Box variant="secondary">content</Box>);
    expect(container.firstElementChild?.firstElementChild?.className).toContain(
      "border-secondary/20",
    );
  });

  it("applies danger variant border class", () => {
    const { container } = render(<Box variant="danger">content</Box>);
    expect(container.firstElementChild?.firstElementChild?.className).toContain(
      "border-danger/20",
    );
  });

  it("applies positive variant border class", () => {
    const { container } = render(<Box variant="positive">content</Box>);
    expect(container.firstElementChild?.firstElementChild?.className).toContain(
      "border-positive/20",
    );
  });

  it("applies accent variant border class", () => {
    const { container } = render(<Box variant="accent">content</Box>);
    expect(container.firstElementChild?.firstElementChild?.className).toContain(
      "border-accent/20",
    );
  });

  it("applies no border class when variant is omitted", () => {
    const { container } = render(<Box>content</Box>);
    const className =
      container.firstElementChild?.firstElementChild?.className ?? "";
    expect(className).not.toContain("border");
  });

  it("applies padding class when padding='md'", () => {
    const { container } = render(<Box padding="md">content</Box>);
    expect(container.firstElementChild?.firstElementChild?.className).toContain(
      "p-md",
    );
  });

  it("passes axe accessibility check", async () => {
    const { container } = render(
      <Box variant="default" padding="md">
        <p>content</p>
      </Box>,
    );
    expect(await axe(container)).toHaveNoViolations();
  });
});
