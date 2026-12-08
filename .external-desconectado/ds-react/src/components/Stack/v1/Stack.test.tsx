import { describe, it, expect } from "vitest";
import { render } from "@testing-library/react";
import { axe } from "vitest-axe";
import { Stack } from "./Stack";

describe("Stack v1", () => {
  it("renders a div with flex flex-col", () => {
    const { container } = render(
      <Stack>
        <div>item</div>
      </Stack>,
    );
    const el = container.querySelector("div");
    expect(el?.className).toContain("flex");
    expect(el?.className).toContain("flex-col");
  });

  it("applies default gap-md", () => {
    const { container } = render(
      <Stack>
        <div>item</div>
      </Stack>,
    );
    expect(container.querySelector("div")?.className).toContain("gap-md");
  });

  it("applies gap-lg when gap='lg'", () => {
    const { container } = render(
      <Stack gap="lg">
        <div>item</div>
      </Stack>,
    );
    expect(container.querySelector("div")?.className).toContain("gap-lg");
  });

  it("applies gap-0 when gap='none'", () => {
    const { container } = render(
      <Stack gap="none">
        <div>item</div>
      </Stack>,
    );
    expect(container.querySelector("div")?.className).toContain("gap-0");
  });

  it("applies items-center when align='center'", () => {
    const { container } = render(
      <Stack align="center">
        <div>item</div>
      </Stack>,
    );
    expect(container.querySelector("div")?.className).toContain("items-center");
  });

  it("applies justify-between when justify='between'", () => {
    const { container } = render(
      <Stack justify="between">
        <div>item</div>
      </Stack>,
    );
    expect(container.querySelector("div")?.className).toContain(
      "justify-between",
    );
  });

  it("applies responsive gap classes", () => {
    const { container } = render(
      <Stack gap={{ base: "sm", md: "lg" }}>
        <div>item</div>
      </Stack>,
    );
    const className = container.querySelector("div")?.className ?? "";
    expect(className).toContain("gap-sm");
    expect(className).toContain("md:gap-lg");
  });

  it("passes axe accessibility check", async () => {
    const { container } = render(
      <Stack>
        <div>item</div>
      </Stack>,
    );
    expect(await axe(container)).toHaveNoViolations();
  });
});
