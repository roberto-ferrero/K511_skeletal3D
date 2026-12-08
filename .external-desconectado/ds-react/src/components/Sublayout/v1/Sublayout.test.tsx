import { describe, it, expect, vi } from "vitest";
import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { axe } from "vitest-axe";
import { Sublayout, type SublayoutItem } from "./Sublayout";

const items: SublayoutItem[] = [
  {
    key: "home",
    label: "Dashboard",
    icon: "layout-dashboard",
    href: "/erp",
    active: true,
  },
  { key: "tags", label: "Tags", icon: "tags", href: "/erp/tags" },
];

describe("Sublayout v1", () => {
  it("renders the menu title, the canvas, and the active row", async () => {
    const { container } = render(
      <Sublayout title="ERP" items={items}>
        <div>Canvas</div>
      </Sublayout>,
    );
    expect(screen.getByRole("navigation", { name: "ERP" })).toBeTruthy();
    expect(screen.getByText("Canvas")).toBeTruthy();
    expect(
      screen
        .getByRole("link", { name: "Dashboard" })
        .getAttribute("aria-current"),
    ).toBe("page");
    const menu = screen.getByTestId("sublayout-menu");
    expect(menu.className).toContain("w-max");
    expect(menu.className).toContain("max-w-52");
    expect(menu.className).not.toContain("outline");
    expect(await axe(container)).toHaveNoViolations();
  });

  it("nests a second menu at the same width", () => {
    render(
      <Sublayout title="ERP" items={items}>
        <Sublayout
          title="Tags"
          items={[
            { key: "fields", label: "Fields", icon: "list", href: "/fields" },
          ]}
        >
          <div>Child canvas</div>
        </Sublayout>
      </Sublayout>,
    );
    const menus = screen.getAllByTestId("sublayout-menu");
    expect(menus).toHaveLength(2);
    expect(menus[0].className).toContain("w-max");
    expect(menus[0].className).toContain("max-w-52");
    expect(menus[1].className).toContain("w-max");
    expect(menus[1].className).toContain("max-w-52");
    expect(screen.getByRole("navigation", { name: "Tags" })).toBeTruthy();
    expect(screen.getByText("Child canvas")).toBeTruthy();
  });

  it("collapses to icons and expands from the burger in 250ms", async () => {
    const user = userEvent.setup();
    const onExpandedChange = vi.fn();
    render(
      <Sublayout
        title="ERP"
        items={items}
        expanded={false}
        collapsible
        onExpandedChange={onExpandedChange}
      />,
    );
    const menu = screen.getByTestId("sublayout-menu");
    expect(menu.getAttribute("data-expanded")).toBe("false");
    expect(menu.className).toContain("w-14");
    expect(menu.className).toContain("duration-[250ms]");
    expect(screen.queryByText("Tags")).toBeNull();
    expect(screen.getByRole("link", { name: "Tags" })).toBeTruthy();

    await user.click(screen.getByRole("button", { name: "Expand menu" }));
    expect(onExpandedChange).toHaveBeenCalledWith(true);
  });
});
