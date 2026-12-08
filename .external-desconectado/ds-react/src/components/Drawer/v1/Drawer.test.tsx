import { describe, it, expect, vi } from "vitest";
import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { MantineProvider } from "@mantine/core";
import { axe } from "vitest-axe";
import { Drawer, type DrawerVariant } from "./Drawer";
import React from "react";

const wrap = (ui: React.ReactElement) =>
  render(<MantineProvider>{ui}</MantineProvider>);

describe("Drawer v1", () => {
  it("renders title inside an h2 and children in the body when opened", () => {
    wrap(
      <Drawer opened onClose={() => {}} title="Filters">
        Drawer body content
      </Drawer>,
    );
    const title = screen.getByText("Filters");
    expect(title.tagName).toBe("H2");
    expect(screen.getByText("Drawer body content")).toBeTruthy();
  });

  it.each([
    ["default", "border-primary/30"],
    ["primary", "border-primary"],
    ["secondary", "border-secondary"],
    ["danger", "border-danger"],
    ["positive", "border-positive"],
    ["accent", "border-accent"],
  ] as [DrawerVariant, string][])(
    "%s variant applies %s border on panel and header divider",
    (variant, borderClass) => {
      wrap(
        <Drawer opened onClose={() => {}} variant={variant} title="Filters">
          Body
        </Drawer>,
      );
      const content = document.querySelector(".mantine-Drawer-content");
      const header = document.querySelector(".mantine-Drawer-header");
      expect(content?.className).toContain(borderClass);
      expect(content?.className).not.toContain("border-y-2");
      expect(content?.className).not.toContain("border-x-2");
      expect(content?.className).not.toContain("shadow-glow");
      expect(header?.className).toContain("border-b");
      expect(header?.className).toContain(borderClass);
      expect(header?.className).toContain("mx-0");
    },
  );

  it("does not render body content when closed", () => {
    wrap(
      <Drawer opened={false} onClose={() => {}} title="Filters">
        Drawer body content
      </Drawer>,
    );
    expect(screen.queryByText("Drawer body content")).toBeNull();
  });

  it("onClose fires when close button is clicked", async () => {
    const onClose = vi.fn();
    wrap(
      <Drawer opened onClose={onClose} title="Filters">
        Drawer body content
      </Drawer>,
    );
    await userEvent.click(screen.getByRole("button"));
    expect(onClose).toHaveBeenCalled();
  });

  it("header has a full-bleed border matching the panel chrome", () => {
    wrap(
      <Drawer opened onClose={() => {}} title="Filters">
        Drawer body content
      </Drawer>,
    );
    const content = document.querySelector(".mantine-Drawer-content");
    expect(content?.className).toContain("p-0");
    expect(content?.className).not.toContain("px-lg");

    const header = document.querySelector(".mantine-Drawer-header");
    expect(header?.className).toContain("border-b");
    expect(header?.className).toContain("border-primary/30");
    expect(header?.className).toContain("mx-0");
    expect(header?.className).toContain("px-lg");
    expect(header?.className).toContain("py-md");
    expect(header?.className).toContain("bg-transparent");
    expect(header?.className).not.toContain("border-foreground/50");
    expect(header?.className).not.toContain("bg-background");
  });

  it("close button is a borderless default ActionIcon without hover glow", () => {
    wrap(
      <Drawer opened onClose={() => {}} title="Filters">
        Drawer body content
      </Drawer>,
    );
    const close = screen.getByRole("button", { name: "Close" });
    expect(close.className).toContain("!border-transparent");
    expect(close.className).toContain("!shadow-none");
    expect(close.className).toContain("inline-grid");
    expect(close.className).toContain("place-items-center");
    expect(close.className).not.toContain("hover:shadow-glow");
    expect(close.className).not.toContain("hover:bg-primary/15");
    expect(close.querySelector("svg")?.getAttribute("class")).not.toContain(
      "drop-shadow-glow",
    );
  });

  it("forwards position to the drawer root", () => {
    wrap(
      <Drawer opened onClose={() => {}} position="top">
        Body
      </Drawer>,
    );
    const root = document.querySelector(".mantine-Drawer-root");
    expect(root?.getAttribute("style")).toContain("--drawer-align: flex-start");
  });

  it("passes axe accessibility check when opened", async () => {
    wrap(
      <Drawer opened onClose={() => {}} title="Filters">
        Drawer body content
      </Drawer>,
    );
    expect(await axe(document.body)).toHaveNoViolations();
  });
});
