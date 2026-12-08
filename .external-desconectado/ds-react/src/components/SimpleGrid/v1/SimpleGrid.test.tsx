import { describe, it, expect } from "vitest";
import { render } from "@testing-library/react";
import { axe } from "vitest-axe";
import { SimpleGrid } from "./SimpleGrid";

describe("SimpleGrid v1", () => {
  it("renders a div with grid class", () => {
    const { container } = render(
      <SimpleGrid>
        <div>item</div>
      </SimpleGrid>,
    );
    expect(container.querySelector("div")?.className).toContain("grid");
  });

  it("applies gap-x and gap-y from spacing", () => {
    const { container } = render(
      <SimpleGrid spacing="sm">
        <div>item</div>
      </SimpleGrid>,
    );
    const className = container.querySelector("div")?.className ?? "";
    expect(className).toContain("gap-x-sm");
    expect(className).toContain("gap-y-sm");
  });

  it("verticalSpacing overrides row gap", () => {
    const { container } = render(
      <SimpleGrid spacing="sm" verticalSpacing="lg">
        <div>item</div>
      </SimpleGrid>,
    );
    const className = container.querySelector("div")?.className ?? "";
    expect(className).toContain("gap-x-sm");
    expect(className).toContain("gap-y-lg");
  });

  it("applies responsive cols", () => {
    const { container } = render(
      <SimpleGrid cols={{ base: 1, md: 3 }}>
        <div>item</div>
      </SimpleGrid>,
    );
    const className = container.querySelector("div")?.className ?? "";
    expect(className).toContain("grid-cols-1");
    expect(className).toContain("md:grid-cols-3");
  });

  it("applies autoFill CSS variable and class", () => {
    const { container } = render(
      <SimpleGrid autoFill="200px">
        <div>item</div>
      </SimpleGrid>,
    );
    const el = container.querySelector("div") as HTMLElement;
    expect(el.style.getPropertyValue("--sgrid-min-width")).toBe("200px");
    expect(el.className).toContain("autoFill");
  });

  it("applies autoFit class", () => {
    const { container } = render(
      <SimpleGrid autoFit="150px">
        <div>item</div>
      </SimpleGrid>,
    );
    const el = container.querySelector("div") as HTMLElement;
    expect(el.style.getPropertyValue("--sgrid-min-width")).toBe("150px");
    expect(el.className).toContain("autoFit");
  });

  it("container query mode wraps in @container div", () => {
    const { container } = render(
      <SimpleGrid type="container">
        <div>item</div>
      </SimpleGrid>,
    );
    const outer = container.querySelector("div");
    expect(outer?.className).toContain("@container");
    const inner = outer?.querySelector("div");
    expect(inner?.className).toContain("grid");
  });

  it("passes axe accessibility check", async () => {
    const { container } = render(
      <SimpleGrid cols={3}>
        <div>A</div>
        <div>B</div>
        <div>C</div>
      </SimpleGrid>,
    );
    expect(await axe(container)).toHaveNoViolations();
  });
});
