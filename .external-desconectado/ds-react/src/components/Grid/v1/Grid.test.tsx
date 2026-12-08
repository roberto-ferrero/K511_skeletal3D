import { describe, it, expect } from "vitest";
import { render } from "@testing-library/react";
import { axe } from "vitest-axe";
import { Grid, GridCol } from "./Grid";

describe("Grid v1", () => {
  it("renders a div with grid class", () => {
    const { container } = render(
      <Grid>
        <div>item</div>
      </Grid>,
    );
    expect(container.querySelector("div")?.className).toContain("grid");
  });

  it("applies grid-cols-12 by default", () => {
    const { container } = render(
      <Grid>
        <div>item</div>
      </Grid>,
    );
    expect(container.querySelector("div")?.className).toContain("grid-cols-12");
  });

  it("applies grid-cols-3 when cols=3", () => {
    const { container } = render(
      <Grid cols={3}>
        <div>item</div>
      </Grid>,
    );
    expect(container.querySelector("div")?.className).toContain("grid-cols-3");
  });

  it("applies responsive cols", () => {
    const { container } = render(
      <Grid cols={{ base: 1, md: 3 }}>
        <div>item</div>
      </Grid>,
    );
    const className = container.querySelector("div")?.className ?? "";
    expect(className).toContain("grid-cols-1");
    expect(className).toContain("md:grid-cols-3");
  });

  it("applies default gap-md", () => {
    const { container } = render(
      <Grid>
        <div>item</div>
      </Grid>,
    );
    expect(container.querySelector("div")?.className).toContain("gap-md");
  });

  it("applies gap-y-lg when rowGap='lg'", () => {
    const { container } = render(
      <Grid rowGap="lg">
        <div>item</div>
      </Grid>,
    );
    expect(container.querySelector("div")?.className).toContain("gap-y-lg");
  });

  it("applies gap-x-sm when colGap='sm'", () => {
    const { container } = render(
      <Grid colGap="sm">
        <div>item</div>
      </Grid>,
    );
    expect(container.querySelector("div")?.className).toContain("gap-x-sm");
  });

  it("applies justify-center when justify='center'", () => {
    const { container } = render(
      <Grid justify="center">
        <div>item</div>
      </Grid>,
    );
    expect(container.querySelector("div")?.className).toContain(
      "justify-center",
    );
  });

  it("applies items-end when align='end'", () => {
    const { container } = render(
      <Grid align="end">
        <div>item</div>
      </Grid>,
    );
    expect(container.querySelector("div")?.className).toContain("items-end");
  });

  it("applies auto-cols-fr when grow=true", () => {
    const { container } = render(
      <Grid grow>
        <div>item</div>
      </Grid>,
    );
    expect(container.querySelector("div")?.className).toContain("auto-cols-fr");
  });

  it("wraps in @container div when containerQuery=true", () => {
    const { container } = render(
      <Grid containerQuery>
        <div>item</div>
      </Grid>,
    );
    const outer = container.querySelector("div");
    expect(outer?.className).toContain("@container");
    const inner = outer?.querySelector("div");
    expect(inner?.className).toContain("grid-cols-");
  });

  describe("GridCol", () => {
    it("applies col-span-6 when span=6", () => {
      const { container } = render(
        <Grid>
          <GridCol span={6}>
            <div>item</div>
          </GridCol>
        </Grid>,
      );
      const cols = container.querySelectorAll("div");
      expect(cols[1]?.className).toContain("col-span-6");
    });

    it("applies col-span-full when span='full'", () => {
      const { container } = render(
        <Grid>
          <GridCol span="full">
            <div>item</div>
          </GridCol>
        </Grid>,
      );
      const cols = container.querySelectorAll("div");
      expect(cols[1]?.className).toContain("col-span-full");
    });

    it("applies col-auto when span='auto'", () => {
      const { container } = render(
        <Grid>
          <GridCol span="auto">
            <div>item</div>
          </GridCol>
        </Grid>,
      );
      const cols = container.querySelectorAll("div");
      expect(cols[1]?.className).toContain("col-auto");
    });

    it("applies responsive span classes", () => {
      const { container } = render(
        <Grid>
          <GridCol span={{ base: 12, md: 6 }}>
            <div>item</div>
          </GridCol>
        </Grid>,
      );
      const cols = container.querySelectorAll("div");
      const className = cols[1]?.className ?? "";
      expect(className).toContain("col-span-12");
      expect(className).toContain("md:col-span-6");
    });

    it("applies col-start-3 when offset=2", () => {
      const { container } = render(
        <Grid>
          <GridCol offset={2}>
            <div>item</div>
          </GridCol>
        </Grid>,
      );
      const cols = container.querySelectorAll("div");
      expect(cols[1]?.className).toContain("col-start-3");
    });

    it("applies order-3 when order=3", () => {
      const { container } = render(
        <Grid>
          <GridCol order={3}>
            <div>item</div>
          </GridCol>
        </Grid>,
      );
      const cols = container.querySelectorAll("div");
      expect(cols[1]?.className).toContain("order-3");
    });

    it("applies self-center when align='center'", () => {
      const { container } = render(
        <Grid>
          <GridCol align="center">
            <div>item</div>
          </GridCol>
        </Grid>,
      );
      const cols = container.querySelectorAll("div");
      expect(cols[1]?.className).toContain("self-center");
    });

    it("applies responsive offset classes", () => {
      const { container } = render(
        <Grid>
          <GridCol offset={{ base: 0, md: 2 }}>
            <div>item</div>
          </GridCol>
        </Grid>,
      );
      const cols = container.querySelectorAll("div");
      const className = cols[1]?.className ?? "";
      expect(className).toContain("col-start-1");
      expect(className).toContain("md:col-start-3");
    });
  });

  it("passes axe accessibility check", async () => {
    const { container } = render(
      <Grid>
        <GridCol span={6}>
          <div>item</div>
        </GridCol>
      </Grid>,
    );
    expect(await axe(container)).toHaveNoViolations();
  });
});
