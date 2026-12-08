import { describe, it, expect, vi, beforeEach } from "vitest";
import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { ThemeProvider } from "@tmog/react";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { MemoryRouter } from "react-router-dom";
import { I18nextProvider } from "react-i18next";

import i18n from "../../../i18n/config";
import { MainLayout, LayoutSidebar } from "./MainLayout";

const authState = vi.hoisted(() => ({
  user: null as { id: string; roles: string[] } | null,
}));

const logoutMutate = vi.hoisted(() => vi.fn());

vi.mock("@shared/api/auth", () => ({
  useLogout: () => ({
    mutate: logoutMutate,
    isPending: false,
  }),
}));

// Override the global mock set in setupTests.ts — this file tests the real component.
vi.unmock("@shared/components/layouts/MainLayout");

vi.mock("@shared/stores/useAuthStore", () => ({
  useAuthStore: (selector: (s: { user: unknown }) => unknown) =>
    selector({ user: authState.user }),
}));

vi.mock(
  "../../../features/notifications/hooks/useNotificationsChannel",
  () => ({
    useNotificationsChannel: () => undefined,
  }),
);

vi.mock("../../../features/notifications/components/NotificationBell", () => ({
  NotificationBell: () => null,
}));

vi.mock(
  "../../../features/notifications/components/NotificationDrawer",
  () => ({
    NotificationDrawer: () => null,
  }),
);

vi.mock("../../../features/chat/hooks/useInboxChannel", () => ({
  useInboxChannel: () => undefined,
}));

vi.mock("../ImpersonationBanner.container", () => ({
  ImpersonationBanner: () => null,
}));

vi.mock("@shared/stores/useSocketStore", () => ({
  connect: () => Promise.resolve(),
  useSocketStore: () => ({}),
}));

function renderLayout(props: Parameters<typeof MainLayout>[0], path = "/") {
  const client = new QueryClient({
    defaultOptions: { queries: { retry: false } },
  });
  return render(
    <QueryClientProvider client={client}>
      <I18nextProvider i18n={i18n}>
        <ThemeProvider>
          <MemoryRouter initialEntries={[path]}>
            <MainLayout {...props} />
          </MemoryRouter>
        </ThemeProvider>
      </I18nextProvider>
    </QueryClientProvider>,
  );
}

describe("MainLayout", () => {
  beforeEach(() => {
    authState.user = null;
    logoutMutate.mockReset();
  });

  it("renders children inside main content", () => {
    renderLayout({ children: <div>Page content</div> });
    expect(screen.getByText("Page content")).toBeInTheDocument();
  });

  it("paints the layout canvas with the flat background token", () => {
    renderLayout({ children: <div>Page content</div> });
    expect(document.querySelector(".grid")).toHaveClass("bg-background");
  });

  it("renders the primary nav in the left sidebar", () => {
    renderLayout({ children: <div>Page content</div> });
    const asides = document.querySelectorAll("aside");
    expect(asides.length).toBe(1);
    expect(asides[0].getAttribute("aria-label")).toBe("Left sidebar");
  });

  it("renders a secondary sidebar when provided, alongside the primary nav", () => {
    renderLayout({
      children: <div>Page content</div>,
      sidebar: (
        <LayoutSidebar
          links={[{ text: "Projects", path: "/projects", icon: "files" }]}
        />
      ),
    });
    expect(screen.getByText("Projects")).toBeInTheDocument();
    const asides = document.querySelectorAll("aside");
    expect(asides.length).toBe(1);
  });

  it("renders no secondary sidebar text when sidebar prop is omitted", () => {
    renderLayout({ children: <div>Page content</div> });
    expect(screen.queryByText("Projects")).not.toBeInTheDocument();
  });

  it("renders background behind the main content when provided", () => {
    renderLayout({
      children: <div>Page content</div>,
      background: <div data-testid="bg">Background</div>,
    });
    expect(screen.getByTestId("bg")).toBeInTheDocument();
  });

  it("asks to disconnect in a modal and logs out only on confirm", async () => {
    const user = userEvent.setup();
    const assign = vi.fn();
    vi.stubGlobal("location", { ...window.location, assign });
    renderLayout({ children: <div>Page content</div> });

    await user.click(
      screen.getByRole("button", { name: i18n.t("nav.logout") }),
    );
    expect(
      screen.getByText(i18n.t("logout_confirm.message")),
    ).toBeInTheDocument();

    await user.click(
      screen.getByRole("button", { name: i18n.t("actions.cancel") }),
    );
    expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
    expect(logoutMutate).not.toHaveBeenCalled();

    await user.click(
      screen.getByRole("button", { name: i18n.t("nav.logout") }),
    );
    await user.click(
      screen.getByRole("button", { name: i18n.t("logout_confirm.confirm") }),
    );
    expect(logoutMutate).toHaveBeenCalledOnce();
    const options = logoutMutate.mock.calls[0][1] as {
      onSettled: () => void;
    };
    options.onSettled();
    expect(assign).toHaveBeenCalledWith("/login");
  });

  it("hides Systems for non-admin users", () => {
    authState.user = { id: "u2", roles: [] };
    renderLayout({ children: <div>Page content</div> });
    expect(
      screen.queryByRole("link", { name: i18n.t("nav.systems") }),
    ).not.toBeInTheDocument();
  });

  it("shows the ERP submenu panel on the /erp/tags route", () => {
    renderLayout({ children: <div>Page content</div> }, "/erp/tags");
    const submenuPanel = screen.getByTestId("section-submenu");
    expect(submenuPanel).toBeInTheDocument();
    expect(submenuPanel).toHaveAttribute("aria-label", i18n.t("shell.erp"));
    expect(
      screen.getByRole("navigation", { name: i18n.t("shell.erp") }),
    ).toBeInTheDocument();
    expect(
      screen.getByRole("link", { name: i18n.t("nav.tags") }),
    ).toHaveAttribute("aria-current", "page");
  });

  it("does not show the ERP submenu panel on the /erp (home dashboard) route", () => {
    renderLayout({ children: <div>Page content</div> }, "/erp");
    expect(screen.queryByTestId("section-submenu")).not.toBeInTheDocument();
  });

  it("shows the ERP submenu panel on board detail routes without a boards link", () => {
    renderLayout({ children: <div>Page content</div> }, "/erp/boards/some-id");
    const submenuPanel = screen.getByTestId("section-submenu");
    expect(submenuPanel).toBeInTheDocument();
    expect(
      screen.getByRole("navigation", { name: i18n.t("shell.erp") }),
    ).toBeInTheDocument();
    // boards link removed from erpSubmenu (accessible via TasksMenu footer)
    expect(
      screen.queryByRole("link", { name: i18n.t("nav.boards") }),
    ).not.toBeInTheDocument();
  });

  it("lists system settings in the settings submenu on /settings", () => {
    renderLayout({ children: <div>Page content</div> }, "/settings");
    const submenuPanel = screen.getByTestId("section-submenu");
    expect(submenuPanel).toBeInTheDocument();
    expect(submenuPanel).toHaveAttribute(
      "aria-label",
      i18n.t("shell.settings"),
    );
    expect(
      screen.getByRole("navigation", { name: i18n.t("shell.settings") }),
    ).toBeInTheDocument();
    expect(
      screen.getByRole("link", { name: i18n.t("nav.settings") }),
    ).toBeInTheDocument();
    expect(
      screen.getByRole("link", { name: i18n.t("nav.helpdeskAdmin") }),
    ).toBeInTheDocument();
    expect(
      screen.getByRole("link", { name: i18n.t("nav.rasterPresets") }),
    ).toBeInTheDocument();
    expect(
      screen.getByRole("link", { name: i18n.t("nav.assetsHealth") }),
    ).toBeInTheDocument();
    expect(
      screen.getByRole("link", { name: i18n.t("nav.pluginApiKeys") }),
    ).toBeInTheDocument();
    expect(
      screen.queryByRole("link", { name: i18n.t("nav.users") }),
    ).not.toBeInTheDocument();
    expect(
      screen.queryByRole("link", { name: i18n.t("nav.tags") }),
    ).not.toBeInTheDocument();
  });

  it("shows the settings submenu on the /settings/plugin-api-keys route", () => {
    renderLayout(
      { children: <div>Page content</div> },
      "/settings/plugin-api-keys",
    );
    const submenuPanel = screen.getByTestId("section-submenu");
    expect(submenuPanel).toBeInTheDocument();
    expect(submenuPanel).toHaveAttribute(
      "aria-label",
      i18n.t("shell.settings"),
    );
    expect(
      screen.getByRole("link", { name: i18n.t("nav.pluginApiKeys") }),
    ).toHaveAttribute("aria-current", "page");
  });

  it("does not render the section submenu panel on non-submenu routes", () => {
    renderLayout({ children: <div>Page content</div> }, "/");
    expect(screen.queryByTestId("section-submenu")).not.toBeInTheDocument();
  });

  it("Kaizen brand mark links to /erp (home)", () => {
    renderLayout({ children: <div>Page content</div> });
    const homeLink = screen.getByRole("link", { name: "Kaizen" });
    expect(homeLink).toBeInTheDocument();
    expect(homeLink).toHaveAttribute("href", "/erp");
  });

  it("marks the Editor rail button as active when pathname starts with /composer", () => {
    renderLayout({ children: <div>Page content</div> }, "/composer/doc-123");
    const editorButton = screen.getByRole("button", {
      name: new RegExp(i18n.t("shell.editor"), "i"),
    });
    expect(editorButton).toHaveAttribute("aria-current", "page");
    expect(
      screen.queryByRole("button", {
        name: new RegExp(i18n.t("shell.cms"), "i"),
      }),
    ).not.toBeInTheDocument();
    expect(
      screen.queryByRole("link", {
        name: new RegExp(i18n.t("shell.cms"), "i"),
      }),
    ).not.toBeInTheDocument();
  });

  it("marks the Projects rail link active on /erp (exact)", () => {
    renderLayout({ children: <div>Page content</div> }, "/erp");
    // Use href to disambiguate from hint text of other modules that contain "proyectos"
    const allMatchingLinks = screen.getAllByRole("link", {
      name: new RegExp(i18n.t("shell.projects_module"), "i"),
    });
    const projectsLink = allMatchingLinks.find(
      (link) => link.getAttribute("href") === "/erp",
    );
    expect(projectsLink).toBeDefined();
    expect(projectsLink).toHaveAttribute("aria-current", "page");
  });

  it("shows the Wiki rail link pointing to /wiki", () => {
    renderLayout({ children: <div>Page content</div> });
    const wikiLink = screen.getByRole("link", {
      name: new RegExp(i18n.t("shell.wiki"), "i"),
    });
    expect(wikiLink).toHaveAttribute("href", "/wiki");
  });

  it("does not show secondary rail shortcuts (settings/assets/analytics removed in nav 2.1)", () => {
    renderLayout({ children: <div>Page content</div> });
    expect(
      screen.queryByRole("link", {
        name: new RegExp(i18n.t("shell.settings"), "i"),
      }),
    ).not.toBeInTheDocument();
    expect(
      screen.queryByRole("link", {
        name: new RegExp(i18n.t("shell.assets"), "i"),
      }),
    ).not.toBeInTheDocument();
  });

  it("does not show a Templates rail item", () => {
    renderLayout({ children: <div>Page content</div> });
    expect(
      screen.queryByRole("link", { name: /plantillas/i }),
    ).not.toBeInTheDocument();
    expect(
      screen.queryByRole("button", { name: /plantillas/i }),
    ).not.toBeInTheDocument();
  });
});
