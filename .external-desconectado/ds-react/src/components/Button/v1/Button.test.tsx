import { describe, it, expect, vi } from "vitest";
import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { MantineProvider } from "@mantine/core";
import { axe } from "vitest-axe";
import { Button } from "./Button";
import React from "react";

vi.mock("@mantine/core", async (importOriginal) => {
  const mod = await importOriginal<typeof import("@mantine/core")>();
  return { ...mod, Loader: () => null };
});

const wrap = (ui: React.ReactElement) =>
  render(<MantineProvider>{ui}</MantineProvider>);

describe("Button v1", () => {
  it("renders children (happy path)", () => {
    wrap(<Button>Click me</Button>);
    expect(screen.getByRole("button", { name: "Click me" })).toBeTruthy();
  });

  it("defaults to holographic outline for variant default", () => {
    wrap(<Button>Default</Button>);
    const btn = screen.getByRole("button");
    expect(btn.getAttribute("data-appearance")).toBe("outline");
    expect(btn.className).toContain("bg-primary/10");
    expect(btn.className).toContain("text-primary");
    expect(btn.className).toContain("uppercase");
    expect(btn.className).toContain("rounded-lg");
    expect(btn.className).toContain("outline-0");
    // Mantine's focus ring is a square outline; unstyled must strip it.
    expect(btn.className).not.toContain("mantine-focus-auto");
    expect(btn.className).not.toContain("mantine-focus-always");
    // `outline` is a Tailwind 1px stroke utility — never use it as a chrome class.
    expect(btn.className.split(/\s+/)).not.toContain("outline");
  });

  it("renders all TMOG variants without errors", () => {
    const variants = [
      "default",
      "primary",
      "secondary",
      "danger",
      "positive",
      "accent",
      "third",
      "ghost",
    ] as const;
    variants.forEach((v) => {
      const { unmount } = wrap(<Button variant={v}>{v}</Button>);
      expect(screen.getByRole("button", { name: v })).toBeTruthy();
      unmount();
    });
  });

  it("primary defaults to filled CTA", () => {
    wrap(<Button variant="primary">Primary</Button>);
    const btn = screen.getByRole("button");
    expect(btn.getAttribute("data-appearance")).toBe("filled");
    expect(btn.className).toContain("text-primary-fg");
    expect(btn.className).toContain("font-extrabold");
  });

  it("primary with transparent buttonType stays holographic outline", () => {
    wrap(
      <Button variant="primary" buttonType="transparent">
        Holographic
      </Button>,
    );
    const btn = screen.getByRole("button");
    expect(btn.getAttribute("data-appearance")).toBe("outline");
    expect(btn.className).toContain("bg-primary/10");
    expect(btn.className).not.toContain("text-primary-fg");
  });

  it("default buttonType fills the button", () => {
    wrap(<Button buttonType="default">Solid</Button>);
    const btn = screen.getByRole("button");
    expect(btn.getAttribute("data-appearance")).toBe("filled");
    expect(btn.className).toContain("text-primary-fg");
  });

  it("hover uses the variant light color, not secondary", () => {
    wrap(<Button>Hover</Button>);
    const btn = screen.getByRole("button");
    expect(btn.className).toContain("hover:border-primary-light");
    expect(btn.className).toContain("hover:shadow-glow-primary");
    expect(btn.className).not.toContain("hover:border-secondary-light");
  });

  it("is disabled when disabled prop is set (error path)", () => {
    wrap(<Button disabled>Disabled</Button>);
    expect((screen.getByRole("button") as HTMLButtonElement).disabled).toBe(
      true,
    );
  });

  it("plain appearance keeps a disabled button from firing onClick", async () => {
    const onClick = vi.fn();
    wrap(
      <Button appearance="plain" disabled onClick={onClick}>
        Disabled row
      </Button>,
    );
    const btn = screen.getByRole("button", { name: "Disabled row" });
    expect(btn.getAttribute("data-appearance")).toBe("plain");
    expect((btn as HTMLButtonElement).disabled).toBe(true);
    expect(btn.className).toContain("disabled:opacity-30");
    expect(btn.className).toContain("disabled:cursor-not-allowed");
    await userEvent.click(btn);
    expect(onClick).not.toHaveBeenCalled();
  });

  it("does not fire onClick when disabled (error path)", async () => {
    const onClick = vi.fn();
    wrap(
      <Button disabled onClick={onClick}>
        Disabled
      </Button>,
    );
    await userEvent.click(screen.getByRole("button"));
    expect(onClick).not.toHaveBeenCalled();
  });

  it("fires onClick when clicked (happy path)", async () => {
    const onClick = vi.fn();
    wrap(<Button onClick={onClick}>Clickable</Button>);
    await userEvent.click(screen.getByRole("button"));
    expect(onClick).toHaveBeenCalledOnce();
  });

  it("is disabled and hides children when loading (happy path)", () => {
    wrap(<Button loading>Loading</Button>);
    const btn = screen.getByRole("button") as HTMLButtonElement;
    expect(btn.disabled).toBe(true);
    expect(screen.queryByText("Loading")).toBeNull();
  });

  it("disabled button has opacity-30 class on root", () => {
    wrap(<Button disabled>Disabled</Button>);
    const btn = screen.getByRole("button");
    expect(btn.className).toContain("opacity-30");
  });

  it("renders icon from icon prop", () => {
    const { container } = wrap(<Button icon="star">With Icon</Button>);
    const section = container.querySelector(".mantine-Button-section");
    const inner = container.querySelector(".mantine-Button-inner");
    const svg = container.querySelector("svg");
    expect(section).toBeTruthy();
    expect(section?.className).toContain("inline-flex");
    expect(section?.className).toContain("items-center");
    expect(section?.className).toContain("justify-center");
    expect(inner?.className).toContain("inline-flex");
    expect(inner?.className).toContain("items-center");
    expect(inner?.className).toContain("justify-center");
    expect(inner?.className).toContain("gap-xs");
    expect(svg?.getAttribute("class")).toContain("block");
  });

  it("renders all sizes without errors", () => {
    const sizes = ["xs", "sm", "md", "lg", "xl"] as const;
    sizes.forEach((size) => {
      const { unmount } = wrap(<Button size={size}>{size}</Button>);
      expect(screen.getByRole("button", { name: size })).toBeTruthy();
      unmount();
    });
  });

  it("default variant applies 'default' class on span wrapper (not 'primary')", () => {
    const { container } = wrap(<Button>Default</Button>);
    const span = container.querySelector("span.group");
    expect(span?.className).toContain("default");
    expect(span?.className).not.toContain("primary");
    expect(span?.getAttribute("data-appearance")).toBe("outline");
    expect(span?.className.split(/\s+/)).not.toContain("outline");
  });

  it("primary variant applies 'primary' class on span wrapper", () => {
    const { container } = wrap(<Button variant="primary">Primary</Button>);
    const span = container.querySelector("span.group");
    expect(span?.className).toContain("primary");
    expect(span?.getAttribute("data-appearance")).toBe("filled");
  });

  it("danger variant applies 'danger' class on span wrapper", () => {
    const { container } = wrap(<Button variant="danger">Danger</Button>);
    const span = container.querySelector("span");
    expect(span?.className).toContain("danger");
  });

  it("positive variant applies 'positive' class on span wrapper", () => {
    const { container } = wrap(<Button variant="positive">Positive</Button>);
    const span = container.querySelector("span");
    expect(span?.className).toContain("positive");
  });

  it("ghost variant applies muted outline classes", () => {
    wrap(<Button variant="ghost">Ghost</Button>);
    const btn = screen.getByRole("button");
    expect(btn.className).toContain("text-foreground/70");
    expect(btn.className).toContain("border-foreground/25");
  });

  it("passes axe accessibility check (happy path)", async () => {
    const { container } = wrap(<Button>Accessible</Button>);
    expect(await axe(container)).toHaveNoViolations();
  });

  it("icon appearance is a square tool button", () => {
    wrap(<Button appearance="icon" icon="folder" aria-label="Pages" active />);
    const btn = screen.getByRole("button", { name: "Pages" });
    expect(btn.getAttribute("data-appearance")).toBe("icon");
    expect(btn.getAttribute("data-active")).toBe("true");
    expect(btn.getAttribute("aria-pressed")).toBe("true");
    expect(btn.className).not.toContain("uppercase");
    expect(btn.className).toContain("items-center");
    expect(btn.className).toContain("justify-center");
    const svg = btn.querySelector("svg");
    expect(svg?.getAttribute("class")).toContain("block");
    expect(svg?.parentElement?.className).toContain("inline-flex");
    expect(svg?.parentElement?.className).toContain("items-center");
    expect(svg?.parentElement?.className).toContain("justify-center");
  });

  it("icon appearance can show a text label", () => {
    wrap(
      <Button appearance="icon" active>
        Diseño
      </Button>,
    );
    expect(screen.getByRole("button", { name: "Diseño" })).toBeTruthy();
  });
});
