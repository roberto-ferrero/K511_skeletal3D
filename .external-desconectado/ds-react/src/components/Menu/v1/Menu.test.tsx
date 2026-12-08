import { describe, it, expect, vi } from "vitest";
import { render, screen, fireEvent } from "@testing-library/react";
import { MantineProvider } from "@mantine/core";
import { axe } from "vitest-axe";
import { Menu, MenuTarget, MenuDropdown, MenuItem } from "./Menu";
import React from "react";

const wrap = (ui: React.ReactElement) =>
  render(<MantineProvider>{ui}</MantineProvider>);

function TestMenu({ onItem }: { onItem?: () => void }) {
  return (
    <Menu defaultOpened>
      <MenuTarget>
        <button type="button">Open</button>
      </MenuTarget>
      <MenuDropdown>
        <MenuItem icon="folder-plus" onClick={onItem}>
          Folder
        </MenuItem>
        <MenuItem onClick={onItem}>Board</MenuItem>
      </MenuDropdown>
    </Menu>
  );
}

describe("Menu v1", () => {
  it("renders the target trigger", () => {
    wrap(<TestMenu />);
    expect(screen.getByText("Open")).toBeTruthy();
  });

  it("renders dropdown items when opened", () => {
    wrap(<TestMenu />);
    expect(screen.getByText("Folder")).toBeTruthy();
    expect(screen.getByText("Board")).toBeTruthy();
  });

  it("fires onClick when an item is clicked", () => {
    const onItem = vi.fn();
    wrap(<TestMenu onItem={onItem} />);
    fireEvent.click(screen.getByRole("menuitem", { name: "Folder" }));
    expect(onItem).toHaveBeenCalled();
  });

  it("renders a left-section icon when item provides one", () => {
    wrap(<TestMenu />);
    // Dropdown renders in a portal, so query the whole document.
    const section = document.querySelector(".mantine-Menu-itemSection");
    expect(section).toBeTruthy();
  });

  it("centers trigger content", () => {
    wrap(<TestMenu />);
    const trigger = screen.getByText("Open");
    expect(trigger.className).toContain("items-center");
    expect(trigger.className).toContain("justify-center");
  });

  it("centers item icon and label as a group", () => {
    wrap(<TestMenu />);
    const item = document.querySelector(".mantine-Menu-item");
    expect(item?.className).toContain("items-center");
    expect(item?.className).toContain("justify-center");
    expect(item?.className).toContain("gap-xs");
    const section = document.querySelector(".mantine-Menu-itemSection");
    expect(section?.className).toContain("items-center");
    expect(section?.className).toContain("justify-center");
    expect(section?.className).toContain("!me-0");
    const label = document.querySelector(".mantine-Menu-itemLabel");
    expect(label?.className).toContain("leading-none");
    expect(label?.className).toContain("items-center");
    expect(label?.className).toContain("!flex-none");
  });

  it("applies the modal-like dropdown styling (opaque surface, blue border, rounded)", () => {
    wrap(<TestMenu />);
    const dropdown = document.querySelector(".mantine-Menu-dropdown");
    expect(dropdown?.className).toContain("!bg-background");
    expect(dropdown?.className).toContain("!border-primary");
    expect(dropdown?.className).toContain("!rounded-xl");
  });

  it("disabled item uses Button-like disabled treatment", () => {
    wrap(
      <Menu defaultOpened>
        <MenuTarget>
          <button type="button">Open</button>
        </MenuTarget>
        <MenuDropdown>
          <MenuItem disabled>Document (disabled)</MenuItem>
        </MenuDropdown>
      </Menu>,
    );
    const item = screen.getByRole("menuitem", { name: "Document (disabled)" });
    expect(item.getAttribute("data-appearance")).toBe("plain");
    expect(item.className).toContain("disabled:opacity-30");
    expect(item.className).toContain("disabled:cursor-not-allowed");
    expect(item.className).toContain("items-center");
    expect(item.className).toContain("justify-center");
    expect(item.className).toContain("enabled:hover:!text-secondary");
    expect(item.className).toContain("enabled:active:!text-secondary");
    expect(item.hasAttribute("disabled")).toBe(true);
    expect((item as HTMLButtonElement).disabled).toBe(true);
    expect(item.getAttribute("aria-disabled")).toBe("true");
    expect(item.hasAttribute("data-disabled")).toBe(true);
  });

  it("does not fire onClick when a disabled item is clicked", () => {
    const onItem = vi.fn();
    wrap(
      <Menu defaultOpened>
        <MenuTarget>
          <button type="button">Open</button>
        </MenuTarget>
        <MenuDropdown>
          <MenuItem icon="folder-plus" onClick={onItem}>
            Folder
          </MenuItem>
          <MenuItem disabled onClick={onItem}>
            Document (disabled)
          </MenuItem>
        </MenuDropdown>
      </Menu>,
    );
    const item = screen.getByRole("menuitem", { name: "Document (disabled)" });
    expect(item.tagName).toBe("BUTTON");
    expect(item.hasAttribute("disabled")).toBe(true);
    expect(item.getAttribute("aria-disabled")).toBe("true");
    fireEvent.click(item);
    fireEvent.mouseDown(item);
    fireEvent.keyDown(item, { key: "Enter" });
    expect(onItem).not.toHaveBeenCalled();
    expect(screen.getByRole("menuitem", { name: "Folder" })).toBeTruthy();
  });

  it("passes axe accessibility check", async () => {
    const { container } = wrap(<TestMenu />);
    expect(await axe(container)).toHaveNoViolations();
  });
});
