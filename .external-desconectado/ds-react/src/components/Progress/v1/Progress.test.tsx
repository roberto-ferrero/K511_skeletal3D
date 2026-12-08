import { describe, it, expect } from "vitest";
import { render, screen } from "@testing-library/react";
import { MantineProvider } from "@mantine/core";
import { axe } from "vitest-axe";
import { Progress, type ProgressVariant } from "./Progress";
import React from "react";

const wrap = (ui: React.ReactElement) =>
  render(<MantineProvider>{ui}</MantineProvider>);

describe("Progress v1", () => {
  it("renders the Figma label and percent for a determinate value", () => {
    wrap(<Progress label="Data Load" value={78} />);
    expect(screen.getByText("Data Load")).toBeTruthy();
    expect(screen.getByText("78%")).toBeTruthy();
    expect(screen.getByRole("progressbar").getAttribute("aria-valuenow")).toBe(
      "78",
    );
  });

  it("sets fill width to the clamped value", () => {
    const atValue = wrap(<Progress value={78} />);
    const fillAtValue = atValue.container.querySelector(
      ".mantine-Progress-section",
    ) as HTMLElement;
    expect(fillAtValue.style.width).toBe("78%");
    expect(fillAtValue.style.getPropertyValue("--progress-fill-width")).toBe(
      "78%",
    );
    atValue.unmount();

    const atZero = wrap(<Progress value={-12} />);
    const fillAtZero = atZero.container.querySelector(
      ".mantine-Progress-section",
    ) as HTMLElement;
    expect(fillAtZero.style.width).toBe("0%");
    expect(fillAtZero.style.getPropertyValue("--progress-fill-width")).toBe(
      "0%",
    );
    expect(
      atZero.container
        .querySelector('[role="progressbar"]')
        ?.getAttribute("aria-valuenow"),
    ).toBe("0");
    atZero.unmount();

    const atMax = wrap(<Progress value={140} />);
    const fillAtMax = atMax.container.querySelector(
      ".mantine-Progress-section",
    ) as HTMLElement;
    expect(fillAtMax.style.width).toBe("100%");
    expect(fillAtMax.style.getPropertyValue("--progress-fill-width")).toBe(
      "100%",
    );
  });

  it("clamps values outside 0–100", () => {
    wrap(<Progress value={140} />);
    expect(screen.getByRole("progressbar").getAttribute("aria-valuenow")).toBe(
      "100",
    );
    expect(screen.getByText("100%")).toBeTruthy();
  });

  it("indeterminate omits aria-valuenow, marks busy, and hides the percent", () => {
    wrap(<Progress label="Sync" indeterminate />);
    const bar = screen.getByRole("progressbar");
    expect(bar.getAttribute("aria-valuenow")).toBeNull();
    expect(bar.getAttribute("aria-busy")).toBe("true");
    expect(screen.queryByText("0%")).toBeNull();
    expect(screen.getByText("Sync")).toBeTruthy();
  });

  it("renders a custom valueLabel instead of the percent", () => {
    wrap(<Progress value={12} valueLabel="queued" />);
    expect(screen.getByText("queued")).toBeTruthy();
    expect(screen.queryByText("12%")).toBeNull();
  });

  it("hides the value when valueLabel is null", () => {
    wrap(<Progress label="Data Load" value={78} valueLabel={null} />);
    expect(screen.getByText("Data Load")).toBeTruthy();
    expect(screen.queryByText("78%")).toBeNull();
  });

  it.each([
    ["default", "[--progress-fill:var(--color-primary)]", "bg-primary/10"],
    ["primary", "[--progress-fill:var(--color-primary)]", "bg-primary/10"],
    [
      "secondary",
      "[--progress-fill:var(--color-secondary)]",
      "bg-secondary/10",
    ],
    ["danger", "[--progress-fill:var(--color-danger)]", "bg-danger/10"],
    ["positive", "[--progress-fill:var(--color-positive)]", "bg-positive/10"],
    ["accent", "[--progress-fill:var(--color-accent)]", "bg-accent/10"],
  ] as [ProgressVariant, string, string][])(
    "%s variant applies fill token and track class",
    (variant, fillToken, trackClass) => {
      const { container } = wrap(<Progress variant={variant} value={50} />);
      const root = container.querySelector("[data-tmog-variant]");
      const track = container.querySelector(".mantine-Progress-root");
      expect(root?.className).toContain(fillToken);
      expect(track?.className).toContain(trackClass);
    },
  );

  it("md size uses the 4px Figma track height class", () => {
    const { container } = wrap(<Progress value={50} />);
    const track = container.querySelector(".mantine-Progress-root");
    expect(track?.className).toContain("h-1");
    expect(
      container
        .querySelector("[data-tmog-size]")
        ?.getAttribute("data-tmog-size"),
    ).toBe("md");
  });

  it("sm and lg size classes apply", () => {
    const sm = wrap(<Progress size="sm" value={50} />);
    expect(
      sm.container.querySelector(".mantine-Progress-root")?.className,
    ).toContain("h-0.5");
    sm.unmount();
    const lg = wrap(<Progress size="lg" value={50} />);
    expect(
      lg.container.querySelector(".mantine-Progress-root")?.className,
    ).toContain("h-1.5");
  });

  it("sets data-tmog-variant on the wrapper", () => {
    const { container } = wrap(<Progress variant="danger" value={20} />);
    expect(
      container
        .querySelector("[data-tmog-variant]")
        ?.getAttribute("data-tmog-variant"),
    ).toBe("danger");
  });

  it("hides the percent when showValue is false", () => {
    wrap(<Progress value={78} showValue={false} />);
    expect(screen.queryByText("78%")).toBeNull();
    expect(screen.getByRole("progressbar")).toBeTruthy();
  });

  it("interactive is a slider and hides the percent unless showValue is set", () => {
    const hidden = wrap(<Progress interactive value={40} />);
    expect(hidden.getByRole("slider").getAttribute("aria-valuenow")).toBe("40");
    expect(hidden.queryByText("40%")).toBeNull();
    hidden.unmount();

    wrap(<Progress interactive value={40} showValue />);
    expect(screen.getByText("40%")).toBeTruthy();
  });

  it("renders the bar without a header when no label is provided and value is hidden", () => {
    wrap(<Progress value={40} valueLabel={null} />);
    expect(screen.queryByText("40%")).toBeNull();
    expect(screen.getByRole("progressbar")).toBeTruthy();
  });

  it("passes axe accessibility check", async () => {
    const { container } = wrap(<Progress label="Data Load" value={78} />);
    expect(await axe(container)).toHaveNoViolations();
  });

  it("passes axe accessibility check when indeterminate", async () => {
    const { container } = wrap(<Progress label="Loading" indeterminate />);
    expect(await axe(container)).toHaveNoViolations();
  });
});
