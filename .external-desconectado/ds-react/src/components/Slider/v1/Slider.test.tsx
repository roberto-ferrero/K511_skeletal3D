import { describe, it, expect, vi } from "vitest";
import { fireEvent, render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { MantineProvider } from "@mantine/core";
import { axe } from "vitest-axe";
import { Slider, type SliderVariant } from "./Slider";
import React from "react";

const wrap = (ui: React.ReactElement) =>
  render(<MantineProvider>{ui}</MantineProvider>);

function mockTrackRect(element: HTMLElement, width = 100) {
  vi.spyOn(element, "getBoundingClientRect").mockReturnValue({
    x: 0,
    y: 0,
    top: 0,
    left: 0,
    right: width,
    bottom: 10,
    width,
    height: 10,
    toJSON: () => ({}),
  });
}

describe("Slider v1", () => {
  it("renders the Progress track and reflects the given value", () => {
    const { container } = wrap(<Slider value={42} onChange={() => {}} />);
    const thumb = screen.getByRole("slider");
    expect(thumb.getAttribute("aria-valuenow")).toBe("42");
    const fill = container.querySelector(
      ".mantine-Progress-section",
    ) as HTMLElement;
    expect(fill.style.width).toBe("42%");
    expect(fill.style.getPropertyValue("--progress-fill-width")).toBe("42%");
  });

  it("sets fill width from min/max the same way Progress clamps 0–100", () => {
    const atValue = wrap(
      <Slider value={78} min={0} max={100} onChange={() => {}} />,
    );
    const fillAtValue = atValue.container.querySelector(
      ".mantine-Progress-section",
    ) as HTMLElement;
    expect(fillAtValue.style.width).toBe("78%");
    atValue.unmount();

    const atMin = wrap(
      <Slider value={0} min={0} max={20} onChange={() => {}} />,
    );
    expect(
      (
        atMin.container.querySelector(
          ".mantine-Progress-section",
        ) as HTMLElement
      ).style.width,
    ).toBe("0%");
    atMin.unmount();

    const atMax = wrap(
      <Slider value={20} min={0} max={20} onChange={() => {}} />,
    );
    expect(
      (
        atMax.container.querySelector(
          ".mantine-Progress-section",
        ) as HTMLElement
      ).style.width,
    ).toBe("100%");
  });

  it("calls onChange with the incremented value on ArrowUp", async () => {
    const onChange = vi.fn();
    wrap(<Slider value={50} onChange={onChange} />);
    const thumb = screen.getByRole("slider");
    thumb.focus();
    await userEvent.keyboard("{ArrowUp}");
    expect(onChange).toHaveBeenCalledWith(51);
  });

  it("calls onChange with the decremented value on ArrowDown", async () => {
    const onChange = vi.fn();
    wrap(<Slider value={50} onChange={onChange} />);
    const thumb = screen.getByRole("slider");
    thumb.focus();
    await userEvent.keyboard("{ArrowDown}");
    expect(onChange).toHaveBeenCalledWith(49);
  });

  it("respects a custom step on keyboard interaction", async () => {
    const onChange = vi.fn();
    wrap(<Slider value={50} step={5} onChange={onChange} />);
    const thumb = screen.getByRole("slider");
    thumb.focus();
    await userEvent.keyboard("{ArrowUp}");
    expect(onChange).toHaveBeenCalledWith(55);
  });

  it("disabled prevents keyboard interaction", async () => {
    const onChange = vi.fn();
    wrap(<Slider value={50} disabled onChange={onChange} />);
    const thumb = screen.getByRole("slider");
    thumb.focus();
    await userEvent.keyboard("{ArrowUp}");
    expect(onChange).not.toHaveBeenCalled();
  });

  it("disabled adds pointer-events-none to the root", () => {
    const { container } = wrap(
      <Slider value={50} disabled onChange={() => {}} />,
    );
    const root = container.querySelector("[role='slider']");
    expect(root?.className).toContain("pointer-events-none");
    expect(root?.getAttribute("data-disabled")).toBe("true");
  });

  it("maps a click on the track to a value", () => {
    const onChange = vi.fn();
    wrap(<Slider value={0} min={0} max={100} onChange={onChange} />);
    const slider = screen.getByRole("slider");
    const track = slider.querySelector(":scope > div") as HTMLElement;
    mockTrackRect(track);
    fireEvent.pointerDown(slider, { clientX: 78, button: 0 });
    expect(onChange).toHaveBeenCalledWith(78);
  });

  it("renders all 3 variants without error", () => {
    const variants = ["default", "danger", "positive"] as const;
    for (const variant of variants) {
      const { container, unmount } = wrap(
        <Slider value={10} variant={variant} onChange={() => {}} />,
      );
      expect(container.querySelector("[role='slider']")).toBeTruthy();
      expect(container.querySelector(".mantine-Progress-root")).toBeTruthy();
      unmount();
    }
  });

  it.each([
    ["default", "[--progress-fill:var(--color-primary)]", "bg-primary/10"],
    ["danger", "[--progress-fill:var(--color-danger)]", "bg-danger/10"],
    ["positive", "[--progress-fill:var(--color-positive)]", "bg-positive/10"],
  ] as [SliderVariant, string, string][])(
    "%s variant uses the Progress fill token and track class",
    (variant, fillToken, trackClass) => {
      const { container } = wrap(
        <Slider value={10} variant={variant} onChange={() => {}} />,
      );
      const track = container.querySelector(".mantine-Progress-root");
      expect(track?.className).toContain(fillToken);
      expect(track?.className).toContain(trackClass);
      expect(track?.className).toContain("rounded-full");
    },
  );

  it("md size uses the Progress 4px track height class", () => {
    const { container } = wrap(<Slider value={10} onChange={() => {}} />);
    expect(
      container.querySelector(".mantine-Progress-root")?.className,
    ).toContain("h-1");
  });

  it("forwards min/max to the slider's aria attributes", () => {
    wrap(<Slider value={5} min={0} max={20} onChange={() => {}} />);
    const thumb = screen.getByRole("slider");
    expect(thumb.getAttribute("aria-valuemin")).toBe("0");
    expect(thumb.getAttribute("aria-valuemax")).toBe("20");
  });

  it("passes axe accessibility check", async () => {
    const { container } = wrap(
      <Slider value={50} thumbLabel="Volume" onChange={() => {}} />,
    );
    expect(await axe(container)).toHaveNoViolations();
  });
});
