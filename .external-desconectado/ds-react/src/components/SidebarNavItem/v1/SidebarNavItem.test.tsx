import { describe, it, expect } from "vitest";
import { render, screen } from "@testing-library/react";
import { axe } from "vitest-axe";
import { SidebarNavItem } from "./SidebarNavItem";

describe("SidebarNavItem v1", () => {
  it("renders label text", () => {
    render(<SidebarNavItem>Proyectos</SidebarNavItem>);
    expect(screen.getByRole("button", { name: /Proyectos/ })).toBeTruthy();
  });

  it("renders count when provided", () => {
    render(
      <SidebarNavItem count={6} active>
        Proyectos
      </SidebarNavItem>,
    );
    expect(screen.getByText("6")).toBeTruthy();
  });

  it("marks the active item with aria-current", () => {
    render(
      <SidebarNavItem active icon="folder">
        Proyectos
      </SidebarNavItem>,
    );
    expect(screen.getByRole("button").getAttribute("aria-current")).toBe(
      "page",
    );
    expect(screen.getByRole("button").getAttribute("data-active")).toBe("true");
  });

  it("renders an icon when provided", () => {
    const { container } = render(
      <SidebarNavItem icon="folder">Proyectos</SidebarNavItem>,
    );
    expect(container.querySelector(".tmog-icon")).toBeTruthy();
  });

  it("passes axe accessibility check", async () => {
    const { container } = render(
      <SidebarNavItem icon="folder" count={6} active>
        Proyectos
      </SidebarNavItem>,
    );
    expect(await axe(container)).toHaveNoViolations();
  });
});
