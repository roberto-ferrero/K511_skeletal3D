import { describe, it, expect, afterEach } from "vitest";
import { render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { ThemeProvider } from "@tmog/react";
import { MemoryRouter } from "react-router-dom";
import { I18nextProvider } from "react-i18next";

import i18n from "../../../i18n/config";
import { erpSubmenu, settingsSubmenu, type ShellItem } from "./shellNav";
import { Sublayout, SublayoutProvider } from "./Sublayout";

const originalMatchMedia = window.matchMedia;

function mockMatchMedia(matches: boolean) {
  Object.defineProperty(window, "matchMedia", {
    writable: true,
    configurable: true,
    value: (query: string) => ({
      matches,
      media: query,
      onchange: null,
      addListener: () => {},
      removeListener: () => {},
      addEventListener: () => {},
      removeEventListener: () => {},
      dispatchEvent: () => false,
    }),
  });
}

function renderStack(nested: boolean) {
  return render(
    <I18nextProvider i18n={i18n}>
      <ThemeProvider>
        <MemoryRouter initialEntries={["/erp/tags"]}>
          <SublayoutProvider
            level0={{ titleKey: "shell.erp", items: erpSubmenu }}
          >
            {nested ? (
              <Sublayout titleKey="shell.settings" items={settingsSubmenu}>
                <div>Child page</div>
              </Sublayout>
            ) : null}
            <div>Canvas</div>
          </SublayoutProvider>
        </MemoryRouter>
      </ThemeProvider>
    </I18nextProvider>,
  );
}

describe("Sublayout", () => {
  afterEach(() => {
    Object.defineProperty(window, "matchMedia", {
      writable: true,
      configurable: true,
      value: originalMatchMedia,
    });
  });

  it("renders the level-0 menu and the page canvas", () => {
    mockMatchMedia(false);
    renderStack(false);
    const menu = screen.getByTestId("section-submenu");
    expect(menu).toHaveClass("w-max");
    expect(menu).toHaveClass("max-w-52");
    expect(menu).toHaveAttribute("data-expanded", "true");
    expect(
      screen.getByRole("link", { name: i18n.t("nav.tags") }),
    ).toBeInTheDocument();
    expect(screen.getByText("Canvas")).toBeInTheDocument();
    expect(
      screen.queryByRole("button", { name: i18n.t("shell.submenu_expand") }),
    ).not.toBeInTheDocument();
  });

  it("stacks a child menu at the same width and removes it when the child route leaves", async () => {
    mockMatchMedia(false);
    const view = renderStack(true);
    const menus = screen.getAllByTestId("section-submenu");
    expect(menus).toHaveLength(2);
    expect(menus[0]).toHaveClass("w-max", "max-w-52");
    expect(menus[1]).toHaveClass("w-max", "max-w-52");
    const [parentNav, childNav] = screen.getAllByRole("navigation");
    expect(parentNav).toHaveAttribute("aria-label", i18n.t("shell.erp"));
    expect(childNav).toHaveAttribute("aria-label", i18n.t("shell.settings"));
    expect(screen.getByText("Child page")).toBeInTheDocument();

    view.rerender(
      <I18nextProvider i18n={i18n}>
        <ThemeProvider>
          <MemoryRouter initialEntries={["/erp/tags"]}>
            <SublayoutProvider
              level0={{ titleKey: "shell.erp", items: erpSubmenu }}
            >
              <div>Canvas</div>
            </SublayoutProvider>
          </MemoryRouter>
        </ThemeProvider>
      </I18nextProvider>,
    );

    expect(
      screen.getByRole("navigation", { name: i18n.t("shell.settings") }),
    ).toBeInTheDocument();

    await waitFor(() => {
      expect(screen.getAllByTestId("section-submenu")).toHaveLength(1);
    });
    expect(
      screen.queryByRole("navigation", { name: i18n.t("shell.settings") }),
    ).not.toBeInTheDocument();
    expect(screen.getByText("Canvas")).toBeInTheDocument();
  });

  it("marks the row whose search params match", () => {
    mockMatchMedia(false);
    const items: ShellItem[] = [
      {
        key: "all",
        labelKey: "nav.translations",
        label: "Todas",
        icon: "layout-grid",
        to: "/erp/translations?scope_id=abc",
        exact: true,
        search: { domain: null },
      },
      {
        key: "ui",
        labelKey: "nav.translations",
        label: "ui",
        icon: "tag",
        to: "/erp/translations?scope_id=abc&domain=ui",
        exact: true,
        search: { domain: "ui" },
      },
    ];

    render(
      <I18nextProvider i18n={i18n}>
        <ThemeProvider>
          <MemoryRouter
            initialEntries={["/erp/translations?scope_id=abc&domain=ui"]}
          >
            <SublayoutProvider level0={null}>
              <Sublayout titleKey="nav.translations" items={items}>
                <div>Canvas</div>
              </Sublayout>
            </SublayoutProvider>
          </MemoryRouter>
        </ThemeProvider>
      </I18nextProvider>,
    );

    expect(screen.getByRole("link", { name: "ui" })).toHaveAttribute(
      "aria-current",
      "page",
    );
    expect(screen.getByRole("link", { name: "Todas" })).not.toHaveAttribute(
      "aria-current",
    );
  });

  it("collapses to icons on a narrow viewport and expands from the burger", async () => {
    mockMatchMedia(true);
    const user = userEvent.setup();
    renderStack(false);

    const menu = screen.getByTestId("section-submenu");
    expect(menu).toHaveClass("w-14");
    expect(menu).toHaveAttribute("data-expanded", "false");
    expect(screen.queryByText(i18n.t("nav.tags"))).not.toBeInTheDocument();
    expect(
      screen.getByRole("link", { name: i18n.t("nav.tags") }),
    ).toBeInTheDocument();

    await user.click(
      screen.getByRole("button", { name: i18n.t("shell.submenu_expand") }),
    );

    expect(screen.getByTestId("section-submenu")).toHaveClass(
      "w-max",
      "max-w-52",
    );
    expect(screen.getByText(i18n.t("nav.tags"))).toBeInTheDocument();
    expect(
      screen.getByRole("button", { name: i18n.t("shell.submenu_collapse") }),
    ).toBeInTheDocument();
  });
});
