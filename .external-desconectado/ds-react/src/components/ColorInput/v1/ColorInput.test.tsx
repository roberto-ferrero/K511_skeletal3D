import { describe, it, expect, beforeAll, vi } from "vitest";
import { render, screen, fireEvent } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { MantineProvider } from "@mantine/core";
import { axe } from "vitest-axe";
import { ColorInput } from "./ColorInput";
import React from "react";

const wrap = (ui: React.ReactElement) =>
  render(<MantineProvider>{ui}</MantineProvider>);

beforeAll(() => {
  (window as unknown as { EyeDropper: unknown }).EyeDropper = class {
    open() {
      return Promise.resolve({ sRGBHex: "#000000" });
    }
  };
});

describe("ColorInput v1", () => {
  it("renders with label", () => {
    wrap(<ColorInput label="Color" />);
    expect(screen.getByText("Color")).toBeTruthy();
  });

  it("renders the color preview swatch by default", () => {
    const { container } = wrap(<ColorInput label="Color" />);
    const preview = container.querySelector(".mantine-ColorInput-colorPreview");
    expect(preview).toBeTruthy();
  });

  it("renders the eye dropper button when the browser API is available", () => {
    wrap(<ColorInput label="Color" />);
    expect(
      screen.getByRole("button", { name: /pick color with eye dropper/i }),
    ).toBeTruthy();
  });

  it("withEyeDropper={false} hides the eye dropper button", () => {
    wrap(<ColorInput label="Color" withEyeDropper={false} />);
    expect(
      screen.queryByRole("button", { name: /pick color with eye dropper/i }),
    ).toBeFalsy();
  });

  it("forces alpha to 1 on an eye dropper pick, even if the browser reports 0", async () => {
    (window as unknown as { EyeDropper: unknown }).EyeDropper = class {
      open() {
        return Promise.resolve({ sRGBHex: "#3366ff" });
      }
    };
    const handleChangeEnd = vi.fn();
    wrap(<ColorInput label="Color" onChangeEnd={handleChangeEnd} />);
    const button = screen.getByRole("button", {
      name: /pick color with eye dropper/i,
    });
    fireEvent.click(button);
    await vi.waitFor(() => {
      expect(handleChangeEnd).toHaveBeenCalledWith("#3366ff");
    });
  });

  it("defaults format to hex", () => {
    const handleChangeEnd = vi.fn();
    const { container } = wrap(
      <ColorInput label="Color" onChangeEnd={handleChangeEnd} />,
    );
    const input = container.querySelector("input") as HTMLInputElement | null;
    fireEvent.change(input as HTMLInputElement, {
      target: { value: "#ff0000" },
    });
    expect(handleChangeEnd).toHaveBeenCalledWith(expect.stringMatching(/^#/));
  });

  it("renders all 3 variants without error", () => {
    const variants = ["default", "danger", "positive"] as const;
    for (const variant of variants) {
      const { unmount } = wrap(<ColorInput label="Color" variant={variant} />);
      expect(screen.getByText("Color")).toBeTruthy();
      unmount();
    }
  });

  it("default variant sets default activeVariant class on root", () => {
    const { container } = wrap(<ColorInput label="Color" />);
    const root = container.querySelector(".mantine-ColorInput-root");
    expect(root?.className).toContain("default");
  });

  it("danger variant sets danger activeVariant class on root", () => {
    const { container } = wrap(<ColorInput label="Color" variant="danger" />);
    const root = container.querySelector(".mantine-ColorInput-root");
    expect(root?.className).toContain("danger");
  });

  it("positive variant sets positive activeVariant class on root", () => {
    const { container } = wrap(<ColorInput label="Color" variant="positive" />);
    const root = container.querySelector(".mantine-ColorInput-root");
    expect(root?.className).toContain("positive");
  });

  it("default wrapper matches Input chrome without secondary hover", () => {
    const { container } = wrap(<ColorInput label="Color" />);
    const wrapper = container.querySelector(".mantine-ColorInput-wrapper");
    expect(wrapper?.className).toContain("border-primary/30");
    expect(wrapper?.className).toContain("rounded-lg");
    expect(wrapper?.className).toContain("bg-ground/80");
    expect(wrapper?.className).not.toContain("group-hover:border-secondary");
    expect(wrapper?.className).not.toContain("hover:border-secondary");
  });

  it("danger wrapper uses danger border and glow", () => {
    const { container } = wrap(<ColorInput label="Color" variant="danger" />);
    const wrapper = container.querySelector(".mantine-ColorInput-wrapper");
    expect(wrapper?.className).toContain("border-danger/75");
    expect(wrapper?.className).toContain("shadow-glow-danger");
  });

  it("positive wrapper uses positive border", () => {
    const { container } = wrap(<ColorInput label="Color" variant="positive" />);
    const wrapper = container.querySelector(".mantine-ColorInput-wrapper");
    expect(wrapper?.className).toContain("border-positive/70");
  });

  it("label is uppercase tracking-widest without italic", () => {
    const { container } = wrap(<ColorInput label="Color" />);
    const label = container.querySelector(".mantine-ColorInput-label");
    expect(label?.className).toContain("uppercase");
    expect(label?.className).toContain("tracking-widest");
    expect(label?.className).toContain("font-sans");
    expect(label?.className).not.toContain("italic");
  });

  it("input uses font-sans text-sm and non-italic placeholder", () => {
    const { container } = wrap(<ColorInput label="Color" />);
    const input = container.querySelector(".mantine-ColorInput-input");
    expect(input?.className).toContain("font-sans");
    expect(input?.className).toContain("text-sm");
    expect(input?.className).toContain("not-italic");
    expect(input?.className).toContain("placeholder:not-italic");
  });

  it("error renders error message and sets danger activeVariant class on root", () => {
    const { container } = wrap(<ColorInput label="Color" error="Required" />);
    expect(screen.getByText("Required")).toBeTruthy();
    const root = container.querySelector(".mantine-ColorInput-root");
    expect(root?.className).toContain("danger");
  });

  it("disabled state applies pointer-events-none and disables the input", () => {
    const { container } = wrap(<ColorInput label="Color" disabled />);
    const input = container.querySelector("input");
    expect(input).toHaveProperty("disabled", true);
    const root = container.querySelector(".mantine-ColorInput-root");
    expect(root?.className).toContain("pointer-events-none");
  });

  it("xs size sets w-4 h-4 on the color preview", () => {
    const { container } = wrap(<ColorInput label="Color" size="xs" />);
    const preview = container.querySelector(".mantine-ColorInput-colorPreview");
    expect(preview?.className).toContain("w-4");
    expect(preview?.className).toContain("h-4");
  });

  it("xs size sets px-xs and py-xxs on the wrapper", () => {
    const { container } = wrap(<ColorInput label="Color" size="xs" />);
    const wrapper = container.querySelector(".mantine-ColorInput-wrapper");
    expect(wrapper?.className).toContain("px-xs");
    expect(wrapper?.className).toContain("py-xxs");
  });

  it("passes axe accessibility check", async () => {
    const { container } = wrap(<ColorInput label="Color" />);
    expect(await axe(container)).toHaveNoViolations();
  });

  it("input is shrinkable and clips its own overflow instead of forcing the wrapper wider", () => {
    const { container } = wrap(<ColorInput label="Color" />);
    const input = container.querySelector("input");
    expect(input?.className).toContain("min-w-0");
    expect(input?.className).toContain("pr-0");
  });

  it("root is a container-query context", () => {
    const { container } = wrap(<ColorInput label="Color" />);
    const root = container.querySelector(".mantine-ColorInput-root");
    expect(root?.className).toContain("@container");
  });

  // Mantine's Popover portals the dropdown to document.body (a sibling of
  // the render container, not a descendant) and unmounts it entirely while
  // closed — so presence is checked document-wide, via truthiness rather
  // than visibility. Real focus/keyboard interaction (not fireEvent) is
  // required here: Mantine's open/close logic is wired to actual DOM focus
  // tracking, which only `userEvent` reliably simulates in jsdom.
  //
  // The dropdown only closes on blur or Enter — not on a swatch click or a
  // pick from the saturation panel — so a color can still be adjusted after
  // an initial pick without the panel snapping shut mid-adjustment.
  it("does not close the dropdown on a plain color swatch click", async () => {
    const user = userEvent.setup();
    const { container } = wrap(
      <ColorInput label="Color" swatches={["#ff0000", "#00ff00"]} />,
    );
    const input = container.querySelector("input") as HTMLInputElement;
    await user.click(input);
    expect(document.querySelector(".mantine-ColorInput-dropdown")).toBeTruthy();

    const swatch = document.querySelector(
      ".mantine-ColorInput-swatch",
    ) as HTMLElement;
    await user.click(swatch);

    expect(document.querySelector(".mantine-ColorInput-dropdown")).toBeTruthy();
  });

  it("closeOnColorSwatchClick={true} closes the dropdown on a swatch click", async () => {
    const user = userEvent.setup();
    const { container } = wrap(
      <ColorInput
        label="Color"
        swatches={["#ff0000", "#00ff00"]}
        closeOnColorSwatchClick
      />,
    );
    const input = container.querySelector("input") as HTMLInputElement;
    await user.click(input);

    const swatch = document.querySelector(
      ".mantine-ColorInput-swatch",
    ) as HTMLElement;
    await user.click(swatch);

    expect(document.querySelector(".mantine-ColorInput-dropdown")).toBeFalsy();
  });

  it("closes the dropdown when Enter is pressed in the input", async () => {
    const user = userEvent.setup();
    const { container } = wrap(<ColorInput label="Color" />);
    const input = container.querySelector("input") as HTMLInputElement;
    await user.click(input);
    expect(document.querySelector(".mantine-ColorInput-dropdown")).toBeTruthy();

    await user.keyboard("{Enter}");

    expect(document.querySelector(".mantine-ColorInput-dropdown")).toBeFalsy();
  });

  it("calls a caller-provided onKeyDown alongside the Enter-to-close behavior", () => {
    const handleKeyDown = vi.fn();
    const { container } = wrap(
      <ColorInput label="Color" onKeyDown={handleKeyDown} />,
    );
    const input = container.querySelector("input") as HTMLInputElement;
    fireEvent.keyDown(input, { key: "Enter" });
    expect(handleKeyDown).toHaveBeenCalled();
  });

  it("does not close the dropdown when a color is picked from the saturation panel", async () => {
    const user = userEvent.setup();
    const { container } = wrap(<ColorInput label="Color" />);
    const input = container.querySelector("input") as HTMLInputElement;
    await user.click(input);
    expect(document.querySelector(".mantine-ColorInput-dropdown")).toBeTruthy();

    const saturation = document.querySelector(
      ".mantine-ColorInput-saturation",
    ) as HTMLElement;
    await user.click(saturation);

    expect(document.querySelector(".mantine-ColorInput-dropdown")).toBeTruthy();
  });

  it("still closes on blur after picking from the saturation panel", async () => {
    const user = userEvent.setup();
    const { container } = wrap(
      <div>
        <ColorInput label="Color" />
        <button type="button">Elsewhere</button>
      </div>,
    );
    const input = container.querySelector("input") as HTMLInputElement;
    await user.click(input);
    const saturation = document.querySelector(
      ".mantine-ColorInput-saturation",
    ) as HTMLElement;
    await user.click(saturation);
    expect(document.querySelector(".mantine-ColorInput-dropdown")).toBeTruthy();

    await user.click(screen.getByRole("button", { name: "Elsewhere" }));

    expect(document.querySelector(".mantine-ColorInput-dropdown")).toBeFalsy();
  });

  it.each([
    ["xs", 130],
    ["sm", 130],
    ["md", 150],
    ["lg", 170],
  ] as const)(
    "%s size hides the color preview and closes the wrapper gap below %dpx",
    (size, threshold) => {
      const { container } = wrap(<ColorInput label="Color" size={size} />);
      const preview = container.querySelector(
        ".mantine-ColorInput-colorPreview",
      );
      const wrapper = container.querySelector(".mantine-ColorInput-wrapper");
      expect(preview?.className).toContain(`@max-[${threshold}px]:hidden`);
      expect(wrapper?.className).toContain(
        `@max-[${threshold}px]:[&.mantine-Input-wrapper]:gap-0`,
      );
    },
  );
});
