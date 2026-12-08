import { describe, it, expect, vi, beforeAll } from "vitest";
import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { MantineProvider } from "@mantine/core";
import { axe } from "vitest-axe";
import { Select } from "./Select";
import {
  fieldMainAxis,
  FIELD_MENU_GAP,
} from "../../shared/fieldAlignedComboboxProps";
import React from "react";

beforeAll(() => {
  (
    globalThis as typeof globalThis & { ResizeObserver: unknown }
  ).ResizeObserver = class ResizeObserver {
    observe = vi.fn();
    unobserve = vi.fn();
    disconnect = vi.fn();
  };
});

const wrap = (ui: React.ReactElement) =>
  render(<MantineProvider>{ui}</MantineProvider>);

const options = ["Argentina", "Brazil", "Chile"];

const stubRect = (el: HTMLElement, rect: Pick<DOMRect, "left" | "width">) => {
  el.getBoundingClientRect = () =>
    ({
      x: rect.left,
      y: 0,
      top: 0,
      bottom: 0,
      right: rect.left + rect.width,
      height: 0,
      left: rect.left,
      width: rect.width,
      toJSON() {
        return {};
      },
    }) as DOMRect;
  return el.getBoundingClientRect();
};

describe("Select v1", () => {
  it("renders with label", () => {
    wrap(<Select label="Country" data={options} />);
    expect(screen.getByText("Country")).toBeTruthy();
  });

  it("renders with data array without error", () => {
    wrap(<Select label="Country" data={options} />);
    expect(screen.getByRole("textbox")).toBeTruthy();
  });

  it("selecting an option fires onChange", async () => {
    const onChange = vi.fn();
    wrap(<Select label="Country" data={options} onChange={onChange} />);
    await userEvent.click(screen.getByRole("textbox"));
    await userEvent.click(screen.getByText("Brazil"));
    expect(onChange).toHaveBeenCalledWith("Brazil", expect.anything());
  });

  it("default variant sets default activeVariant class on root", () => {
    const { container } = wrap(<Select label="Country" data={options} />);
    const root = container.querySelector(".mantine-Select-root");
    expect(root?.className).toContain("default");
  });

  it("danger variant sets danger activeVariant class on root", () => {
    const { container } = wrap(
      <Select label="Country" data={options} variant="danger" />,
    );
    const root = container.querySelector(".mantine-Select-root");
    expect(root?.className).toContain("danger");
  });

  it("positive variant sets positive activeVariant class on root", () => {
    const { container } = wrap(
      <Select label="Country" data={options} variant="positive" />,
    );
    const root = container.querySelector(".mantine-Select-root");
    expect(root?.className).toContain("positive");
  });

  it("error renders error message and sets danger activeVariant class on root", () => {
    const { container } = wrap(
      <Select label="Country" data={options} error="Required field." />,
    );
    expect(screen.getByText("Required field.")).toBeTruthy();
    const root = container.querySelector(".mantine-Select-root");
    expect(root?.className).toContain("danger");
  });

  it("disabled prevents interaction", () => {
    wrap(<Select label="Country" data={options} disabled />);
    expect((screen.getByRole("textbox") as HTMLInputElement).disabled).toBe(
      true,
    );
  });

  it("disabled root has pointer-events-none class", () => {
    const { container } = wrap(
      <Select label="Country" data={options} disabled />,
    );
    const root = container.querySelector(".mantine-Select-root");
    expect(root?.className).toContain("pointer-events-none");
  });

  it("disabled wrapper has data-[disabled]:opacity-30", () => {
    const { container } = wrap(
      <Select label="Country" data={options} disabled />,
    );
    const wrapper = container.querySelector(".mantine-Select-wrapper");
    expect(wrapper?.className).toContain("data-[disabled]:opacity-30");
  });

  it("default wrapper matches Input chrome without secondary hover", () => {
    const { container } = wrap(<Select label="Country" data={options} />);
    const wrapper = container.querySelector(".mantine-Select-wrapper");
    expect(wrapper?.className).toContain("border-primary/30");
    expect(wrapper?.className).toContain("rounded-lg");
    expect(wrapper?.className).toContain("bg-ground/80");
    expect(wrapper?.className).toContain("backdrop-blur-[10px]");
    expect(wrapper?.className).toContain("focus-within:border-primary");
    expect(wrapper?.className).not.toContain("group-hover:border-secondary");
    expect(wrapper?.className).not.toContain("hover:border-secondary");
    expect(wrapper?.className).not.toContain("rounded-md");
    expect(wrapper?.className).not.toContain("bg-input");
  });

  it("danger wrapper uses danger border and glow", () => {
    const { container } = wrap(
      <Select label="Country" data={options} variant="danger" />,
    );
    const wrapper = container.querySelector(".mantine-Select-wrapper");
    expect(wrapper?.className).toContain("border-danger/75");
    expect(wrapper?.className).toContain("shadow-glow-danger");
  });

  it("positive wrapper uses positive border", () => {
    const { container } = wrap(
      <Select label="Country" data={options} variant="positive" />,
    );
    const wrapper = container.querySelector(".mantine-Select-wrapper");
    expect(wrapper?.className).toContain("border-positive/70");
    expect(wrapper?.className).toContain("focus-within:border-positive");
  });

  it("label is uppercase tracking-widest without italic", () => {
    const { container } = wrap(<Select label="Country" data={options} />);
    const label = container.querySelector(".mantine-Select-label");
    expect(label?.className).toContain("uppercase");
    expect(label?.className).toContain("tracking-widest");
    expect(label?.className).toContain("font-sans");
    expect(label?.className).toContain("text-sm");
    expect(label?.className).toContain("text-foreground/70");
    expect(label?.className).not.toContain("italic");
  });

  it("input uses font-sans text-sm and non-italic placeholder", () => {
    const { container } = wrap(<Select label="Country" data={options} />);
    const input = container.querySelector(".mantine-Select-input");
    expect(input?.className).toContain("font-sans");
    expect(input?.className).toContain("text-sm");
    expect(input?.className).toContain("leading-xl");
    expect(input?.className).toContain("not-italic");
    expect(input?.className).toContain("placeholder:not-italic");
    expect(input?.className).toContain("text-foreground");
    expect(input?.className).toContain("outline-0");
    expect(input?.className.split(/\s+/)).not.toContain("outline");
  });

  it("description slot uses muted primary color without italic", () => {
    const { container } = wrap(
      <Select label="Country" data={options} description="Hint text" />,
    );
    const description = container.querySelector(".mantine-Select-description");
    expect(description?.className).toContain("text-foreground/70");
    expect(description?.className).not.toContain("italic");
  });

  it("error slot uses danger color without italic", () => {
    const { container } = wrap(
      <Select label="Country" data={options} error="Required" />,
    );
    const error = container.querySelector(".mantine-Select-error");
    expect(error?.className).toContain("text-danger");
    expect(error?.className).not.toContain("italic");
  });

  it("md size sets px-sm and py-xs on the wrapper", () => {
    const { container } = wrap(
      <Select label="Country" data={options} size="md" />,
    );
    const wrapper = container.querySelector(".mantine-Select-wrapper");
    expect(wrapper?.className).toContain("px-sm");
    expect(wrapper?.className).toContain("py-xs");
  });

  it("dropdown alignment uses the bordered wrapper, not the inner input", () => {
    const original = HTMLElement.prototype.getBoundingClientRect;
    HTMLElement.prototype.getBoundingClientRect = function () {
      if (this.classList.contains("mantine-Select-wrapper")) {
        return stubRect(this, { left: 100, width: 320 });
      }
      return stubRect(this, { left: 116, width: 260 });
    };
    const { unmount } = wrap(
      <Select label="Country" data={options} dropdownOpened />,
    );
    const dropdown = document.querySelector(".mantine-Select-dropdown");
    expect(dropdown?.getAttribute("style") ?? "").toContain("calc(320px)");
    expect(dropdown?.getAttribute("style") ?? "").not.toContain("260px");
    unmount();
    HTMLElement.prototype.getBoundingClientRect = original;
  });

  it("dropdown uses field chrome colors", () => {
    const { unmount } = wrap(
      <Select label="Country" data={options} dropdownOpened />,
    );
    const dropdown = document.querySelector(".mantine-Select-dropdown");
    expect(dropdown?.className).toContain("border-primary/30");
    expect(dropdown?.className).toContain("bg-ground/80");
    expect(dropdown?.className).toContain("box-border");
    expect(dropdown?.className).toContain("absolute");
    unmount();
  });

  it("selected option keeps a check icon in a gap-xs row", () => {
    const { unmount } = wrap(
      <Select
        label="Country"
        data={options}
        defaultValue="Brazil"
        dropdownOpened
      />,
    );
    const selected = document.querySelector(
      "[data-combobox-option][aria-selected='true']",
    );
    expect(selected?.className).toContain("gap-xs");
    expect(selected?.querySelector("svg")).toBeTruthy();
    expect(selected?.className).toContain("text-foreground");
    unmount();
  });

  it("option rows use ListRow hover wash without orange hover", () => {
    const { unmount } = wrap(
      <Select label="Country" data={options} dropdownOpened />,
    );
    const optionEls = document.querySelectorAll("[data-combobox-option]");
    expect(optionEls.length).toBeGreaterThan(0);
    optionEls.forEach((el) => {
      expect(el.className).toContain("px-1.5");
      expect(el.className).toContain("py-2");
      expect(el.className).toContain("gap-xs");
      expect(el.className).toContain("hover:bg-white/[.04]");
      expect(el.className).toContain("border-white/5");
      expect(el.className).toContain("text-[12px]");
      expect(el.className).toContain("data-[combobox-active]:bg-primary/15");
      expect(el.className).not.toContain("hover:text-secondary");
      expect(el.className).not.toContain("hover:bg-transparent");
    });
    unmount();
  });

  it("rightSection renders chevron icon by default", () => {
    const { container } = wrap(<Select label="Country" data={options} />);
    const section = container.querySelector(".mantine-Select-section");
    expect(section?.querySelector("svg")).toBeTruthy();
  });

  it("renders left section when icon prop is provided", () => {
    const { container } = wrap(
      <Select label="Country" data={options} icon="search" />,
    );
    const sections = container.querySelectorAll(".mantine-Select-section");
    expect(sections.length).toBeGreaterThan(0);
  });

  it("icon has w-5 h-5 classes at default (md) size", () => {
    const { container } = wrap(
      <Select label="Country" data={options} icon="search" />,
    );
    const icon = container.querySelector(".mantine-Select-section svg");
    expect(icon?.getAttribute("class")).toContain("w-5");
    expect(icon?.getAttribute("class")).toContain("h-5");
  });

  it("xs size sets text-sm and leading-md on the input", () => {
    const { container } = wrap(
      <Select label="Country" data={options} size="xs" />,
    );
    const input = container.querySelector(".mantine-Select-input");
    expect(input?.className).toContain("text-sm");
    expect(input?.className).toContain("leading-md");
  });

  it("xs size sets text-xs on the label", () => {
    const { container } = wrap(
      <Select label="Country" data={options} size="xs" />,
    );
    const label = container.querySelector(".mantine-Select-label");
    expect(label?.className).toContain("text-xs");
  });

  it("xs size sets px-xs and py-xxs on the wrapper", () => {
    const { container } = wrap(
      <Select label="Country" data={options} size="xs" />,
    );
    const wrapper = container.querySelector(".mantine-Select-wrapper");
    expect(wrapper?.className).toContain("px-xs");
    expect(wrapper?.className).toContain("py-xxs");
  });

  it("xs size sets w-4 h-4 on the icon", () => {
    const { container } = wrap(
      <Select label="Country" data={options} size="xs" icon="search" />,
    );
    const icon = container.querySelector(".mantine-Select-section svg");
    expect(icon?.getAttribute("class")).toContain("w-4");
    expect(icon?.getAttribute("class")).toContain("h-4");
  });

  it("passes axe accessibility check", async () => {
    const { container } = wrap(<Select label="Country" data={options} />);
    expect(await axe(container)).toHaveNoViolations();
  });

  describe("fieldMainAxis offset helper", () => {
    it("returns FIELD_MENU_GAP when wrapper and reference bottoms are equal", () => {
      expect(fieldMainAxis(100, 100)).toBe(FIELD_MENU_GAP);
    });

    it("adds wrapper-to-reference inset on top of FIELD_MENU_GAP", () => {
      // wrapper bottom 40, inner input bottom 20 → 20px inset + 4px gap
      expect(fieldMainAxis(40, 20)).toBe(20 + FIELD_MENU_GAP);
    });

    it("FIELD_MENU_GAP is a positive number so menu always clears the field", () => {
      expect(FIELD_MENU_GAP).toBeGreaterThan(0);
    });
  });
});
