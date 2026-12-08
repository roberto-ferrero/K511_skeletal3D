import { describe, it, expect } from "vitest";
import { render } from "@testing-library/react";
import { axe } from "vitest-axe";
import { Group } from "./Group";

describe("Group v1", () => {
  it("renders a div with flex flex-row", () => {
    const { container } = render(
      <Group>
        <div>item</div>
      </Group>,
    );
    const el = container.querySelector("div");
    expect(el?.className).toContain("flex");
    expect(el?.className).toContain("flex-row");
  });

  it("applies default gap-md", () => {
    const { container } = render(
      <Group>
        <div>item</div>
      </Group>,
    );
    expect(container.querySelector("div")?.className).toContain("gap-md");
  });

  it("applies flex-nowrap by default", () => {
    const { container } = render(
      <Group>
        <div>item</div>
      </Group>,
    );
    expect(container.querySelector("div")?.className).toContain("flex-nowrap");
  });

  it("applies flex-wrap when wrap={true}", () => {
    const { container } = render(
      <Group wrap={true}>
        <div>item</div>
      </Group>,
    );
    expect(container.querySelector("div")?.className).toContain("flex-wrap");
  });

  it("applies gap-0 when gap='none'", () => {
    const { container } = render(
      <Group gap="none">
        <div>item</div>
      </Group>,
    );
    expect(container.querySelector("div")?.className).toContain("gap-0");
  });

  it("applies responsive gap classes", () => {
    const { container } = render(
      <Group gap={{ base: "sm", md: "lg" }}>
        <div>item</div>
      </Group>,
    );
    const className = container.querySelector("div")?.className ?? "";
    expect(className).toContain("gap-sm");
    expect(className).toContain("md:gap-lg");
  });

  it("applies items-start when align='start'", () => {
    const { container } = render(
      <Group align="start">
        <div>item</div>
      </Group>,
    );
    expect(container.querySelector("div")?.className).toContain("items-start");
  });

  it("applies justify-between when justify='between'", () => {
    const { container } = render(
      <Group justify="between">
        <div>item</div>
      </Group>,
    );
    expect(container.querySelector("div")?.className).toContain(
      "justify-between",
    );
  });

  it("passes axe accessibility check", async () => {
    const { container } = render(
      <Group>
        <div>item</div>
      </Group>,
    );
    expect(await axe(container)).toHaveNoViolations();
  });
});
