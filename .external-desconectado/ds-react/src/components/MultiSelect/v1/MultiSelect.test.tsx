import { describe, it, expect } from "vitest";
import { render, screen } from "@testing-library/react";
import { MantineProvider } from "@mantine/core";
import { axe } from "vitest-axe";
import { MultiSelect } from "./MultiSelect";
import {
  fieldMainAxis,
  FIELD_MENU_GAP,
} from "../../shared/fieldAlignedComboboxProps";
import React from "react";

const DATA = ["Option A", "Option B", "Option C"];

const wrap = (ui: React.ReactElement) =>
  render(<MantineProvider>{ui}</MantineProvider>);

describe("MultiSelect v1", () => {
  it("renders with label", () => {
    wrap(<MultiSelect label="Tags" data={DATA} />);
    expect(screen.getByText("Tags")).toBeTruthy();
  });

  it("renders with placeholder", () => {
    wrap(<MultiSelect label="Tags" data={DATA} placeholder="Pick tags" />);
    expect(screen.getByPlaceholderText("Pick tags")).toBeTruthy();
  });

  it("root has variant class for CSS module scoping", () => {
    const { container } = wrap(<MultiSelect label="Tags" data={DATA} />);
    const root = container.querySelector(".mantine-MultiSelect-root");
    expect(root?.className).toContain("default");
  });

  it("danger variant: root has danger class", () => {
    const { container } = wrap(
      <MultiSelect label="Tags" data={DATA} variant="danger" />,
    );
    const root = container.querySelector(".mantine-MultiSelect-root");
    expect(root?.className).toContain("danger");
  });

  it("positive variant: root has positive class", () => {
    const { container } = wrap(
      <MultiSelect label="Tags" data={DATA} variant="positive" />,
    );
    const root = container.querySelector(".mantine-MultiSelect-root");
    expect(root?.className).toContain("positive");
  });

  it("error prop: root has danger class via activeVariant", () => {
    const { container } = wrap(
      <MultiSelect label="Tags" data={DATA} error="Required." />,
    );
    const root = container.querySelector(".mantine-MultiSelect-root");
    expect(root?.className).toContain("danger");
  });

  it("renders all 3 variants without error", () => {
    const variants = ["default", "danger", "positive"] as const;
    for (const variant of variants) {
      const { unmount } = wrap(
        <MultiSelect label={variant} data={DATA} variant={variant} />,
      );
      expect(screen.getByText(variant)).toBeTruthy();
      unmount();
    }
  });

  it("default wrapper matches Input chrome without secondary hover", () => {
    const { container } = wrap(<MultiSelect label="Tags" data={DATA} />);
    const wrapper = container.querySelector(".mantine-MultiSelect-wrapper");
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
      <MultiSelect label="Tags" data={DATA} variant="danger" />,
    );
    const wrapper = container.querySelector(".mantine-MultiSelect-wrapper");
    expect(wrapper?.className).toContain("border-danger/75");
    expect(wrapper?.className).toContain("shadow-glow-danger");
  });

  it("positive wrapper uses positive border", () => {
    const { container } = wrap(
      <MultiSelect label="Tags" data={DATA} variant="positive" />,
    );
    const wrapper = container.querySelector(".mantine-MultiSelect-wrapper");
    expect(wrapper?.className).toContain("border-positive/70");
    expect(wrapper?.className).toContain("focus-within:border-positive");
  });

  it("label is uppercase tracking-widest without italic", () => {
    const { container } = wrap(<MultiSelect label="Tags" data={DATA} />);
    const label = container.querySelector(".mantine-MultiSelect-label");
    expect(label?.className).toContain("uppercase");
    expect(label?.className).toContain("tracking-widest");
    expect(label?.className).toContain("font-sans");
    expect(label?.className).toContain("text-sm");
    expect(label?.className).toContain("text-foreground/70");
    expect(label?.className).not.toContain("italic");
  });

  it("input uses font-sans text-sm and non-italic placeholder", () => {
    const { container } = wrap(<MultiSelect label="Tags" data={DATA} />);
    const input = container.querySelector(".mantine-MultiSelect-input");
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
      <MultiSelect label="Tags" data={DATA} description="Hint text" />,
    );
    const description = container.querySelector(
      ".mantine-MultiSelect-description",
    );
    expect(description?.className).toContain("text-foreground/70");
    expect(description?.className).not.toContain("italic");
  });

  it("error slot uses danger color without italic", () => {
    const { container } = wrap(
      <MultiSelect label="Tags" data={DATA} error="Required" />,
    );
    const error = container.querySelector(".mantine-MultiSelect-error");
    expect(error?.className).toContain("text-danger");
    expect(error?.className).not.toContain("italic");
  });

  it("md size sets px-sm and py-xs on the wrapper", () => {
    const { container } = wrap(
      <MultiSelect label="Tags" data={DATA} size="md" />,
    );
    const wrapper = container.querySelector(".mantine-MultiSelect-wrapper");
    expect(wrapper?.className).toContain("px-sm");
    expect(wrapper?.className).toContain("py-xs");
  });

  it("sm size applies text-sm on input element", () => {
    const { container } = wrap(
      <MultiSelect label="Tags" data={DATA} size="sm" />,
    );
    const input = container.querySelector(".mantine-MultiSelect-input");
    expect(input?.className).toContain("text-sm");
  });

  it("renders error message", () => {
    wrap(
      <MultiSelect label="Tags" data={DATA} error="This field is required" />,
    );
    expect(screen.getByText("This field is required")).toBeTruthy();
  });

  it("disabled root has pointer-events-none", () => {
    const { container } = wrap(
      <MultiSelect label="Tags" data={DATA} disabled />,
    );
    const root = container.querySelector(".mantine-MultiSelect-root");
    expect(root?.className).toContain("pointer-events-none");
  });

  it("disabled wrapper has data-[disabled]:opacity-30", () => {
    const { container } = wrap(
      <MultiSelect label="Tags" data={DATA} disabled />,
    );
    const wrapper = container.querySelector(".mantine-MultiSelect-wrapper");
    expect(wrapper?.className).toContain("data-[disabled]:opacity-30");
  });

  it("renders icon in left section when icon prop is provided", () => {
    const { container } = wrap(
      <MultiSelect label="Tags" data={DATA} icon="star" />,
    );
    expect(
      container.querySelector(".mantine-MultiSelect-section"),
    ).toBeTruthy();
  });

  it("icon has w-5 h-5 classes at default (md) size", () => {
    const { container } = wrap(
      <MultiSelect label="Tags" data={DATA} icon="star" />,
    );
    const icon = container.querySelector(".mantine-MultiSelect-section svg");
    expect(icon?.getAttribute("class")).toContain("w-5");
    expect(icon?.getAttribute("class")).toContain("h-5");
  });

  it("xs size sets text-sm and leading-md on the input", () => {
    const { container } = wrap(
      <MultiSelect label="Tags" data={DATA} size="xs" />,
    );
    const input = container.querySelector(".mantine-MultiSelect-input");
    expect(input?.className).toContain("text-sm");
    expect(input?.className).toContain("leading-md");
  });

  it("xs size sets text-xs on the label", () => {
    const { container } = wrap(
      <MultiSelect label="Tags" data={DATA} size="xs" />,
    );
    const label = container.querySelector(".mantine-MultiSelect-label");
    expect(label?.className).toContain("text-xs");
  });

  it("xs size sets px-xs and py-xxs on the wrapper", () => {
    const { container } = wrap(
      <MultiSelect label="Tags" data={DATA} size="xs" />,
    );
    const wrapper = container.querySelector(".mantine-MultiSelect-wrapper");
    expect(wrapper?.className).toContain("px-xs");
    expect(wrapper?.className).toContain("py-xxs");
  });

  it("xs size sets w-4 h-4 on the icon", () => {
    const { container } = wrap(
      <MultiSelect label="Tags" data={DATA} size="xs" icon="star" />,
    );
    const icon = container.querySelector(".mantine-MultiSelect-section svg");
    expect(icon?.getAttribute("class")).toContain("w-4");
    expect(icon?.getAttribute("class")).toContain("h-4");
  });

  it("pills sit in the field without italic or orange hover", () => {
    const { container } = wrap(
      <MultiSelect label="Tags" data={DATA} defaultValue={["Option A"]} />,
    );
    const pill = container.querySelector(".mantine-MultiSelect-pill");
    expect(pill?.className).toContain("font-sans");
    expect(pill?.className).toContain("not-italic");
    expect(pill?.className).toContain("border-primary/30");
    expect(pill?.className).toContain("inline-flex");
    expect(pill?.className).toContain("items-center");
    expect(pill?.className).toContain("leading-none");
    expect(pill?.className.split(/\s+/)).not.toContain("italic");
    expect(pill?.className).not.toContain("secondary");
  });

  it("pill remove icon is vertically centered with the label", () => {
    const { container } = wrap(
      <MultiSelect label="Tags" data={DATA} defaultValue={["Option A"]} />,
    );
    const pill = container.querySelector(".mantine-MultiSelect-pill");
    expect(container.querySelector(".mantine-Pill-remove")).toBeTruthy();
    expect(pill?.className).toContain("inline-flex");
    expect(pill?.className).toContain("items-center");
    expect(pill?.className).toContain("[&_.mantine-Pill-remove]:inline-flex");
    expect(pill?.className).toContain("[&_.mantine-Pill-remove]:items-center");
    expect(pill?.className).toContain("[&_svg]:block");
  });

  it("dropdown alignment uses the bordered wrapper, not the inner input", () => {
    const original = HTMLElement.prototype.getBoundingClientRect;
    HTMLElement.prototype.getBoundingClientRect = function () {
      if (this.classList.contains("mantine-MultiSelect-wrapper")) {
        return {
          x: 80,
          y: 0,
          top: 0,
          bottom: 40,
          right: 480,
          height: 40,
          left: 80,
          width: 400,
          toJSON() {
            return {};
          },
        } as DOMRect;
      }
      return {
        x: 96,
        y: 0,
        top: 0,
        bottom: 20,
        right: 436,
        height: 20,
        left: 96,
        width: 340,
        toJSON() {
          return {};
        },
      } as DOMRect;
    };
    const { unmount } = wrap(
      <MultiSelect label="Tags" data={DATA} dropdownOpened />,
    );
    const dropdown = document.querySelector(".mantine-MultiSelect-dropdown");
    expect(dropdown?.getAttribute("style") ?? "").toContain("calc(400px)");
    expect(dropdown?.getAttribute("style") ?? "").not.toContain("340px");
    unmount();
    HTMLElement.prototype.getBoundingClientRect = original;
  });

  it("dropdown uses field chrome colors", () => {
    const { unmount } = wrap(
      <MultiSelect label="Tags" data={DATA} dropdownOpened />,
    );
    const dropdown = document.querySelector(".mantine-MultiSelect-dropdown");
    expect(dropdown?.className).toContain("border-primary/30");
    expect(dropdown?.className).toContain("bg-ground/80");
    expect(dropdown?.className).toContain("box-border");
    expect(dropdown?.className).toContain("absolute");
    unmount();
  });

  it("option rows use ListRow hover wash without orange hover", () => {
    const { unmount } = wrap(
      <MultiSelect label="Tags" data={DATA} dropdownOpened />,
    );
    const optionEls = document.querySelectorAll("[data-combobox-option]");
    expect(optionEls.length).toBeGreaterThan(0);
    optionEls.forEach((el) => {
      expect(el.className).toContain("px-1.5");
      expect(el.className).toContain("py-2");
      expect(el.className).toContain("hover:bg-white/[.04]");
      expect(el.className).toContain("border-white/5");
      expect(el.className).toContain("text-[12px]");
      expect(el.className).toContain("data-[combobox-active]:bg-primary/15");
      expect(el.className).not.toContain("hover:text-secondary");
      expect(el.className).not.toContain("hover:bg-transparent");
    });
    unmount();
  });

  it("passes axe accessibility check", async () => {
    const { container } = wrap(<MultiSelect label="Tags" data={DATA} />);
    expect(await axe(container)).toHaveNoViolations();
  });

  describe("fieldMainAxis offset helper (via shared util)", () => {
    it("dropdown top clears the wrapper bottom: inset + FIELD_MENU_GAP", () => {
      // Mirrors the stub in 'dropdown alignment uses the bordered wrapper':
      // wrapper.bottom=40, reference.bottom=20 → 20px inset + 4px gap = 24
      expect(fieldMainAxis(40, 20)).toBe(20 + FIELD_MENU_GAP);
    });

    it("FIELD_MENU_GAP is positive so menu is never flush with field bottom", () => {
      expect(FIELD_MENU_GAP).toBeGreaterThan(0);
    });
  });
});
