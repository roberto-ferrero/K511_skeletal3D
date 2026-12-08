import { beforeEach, describe, expect, it, vi } from "vitest";
import { fireEvent, render, screen } from "@testing-library/react";
import { ThemeProvider } from "@tmog/react";
import { I18nextProvider } from "react-i18next";
import { MemoryRouter, useLocation } from "react-router-dom";

import i18n from "../../../i18n/config";
import type { Notification } from "@shared/api/notifications";
import { useNotificationsStore } from "../../../features/notifications/stores/useNotificationsStore";
import { AppTopBar } from "./AppTopBar";
import { PRESENCE_STORAGE_KEY } from "./AppTopBar.utils";

const api = vi.hoisted(() => ({
  items: [] as Notification[],
  markRead: vi.fn(),
  snooze: vi.fn(),
}));

vi.mock("../../../features/chat/pages/Chat.page", () => ({
  default: () => null,
}));

vi.mock("@shared/api/notifications", () => ({
  useNotificationsQuery: () => ({ data: { data: api.items } }),
  useUnreadCountQuery: () => ({ data: { count: 0 } }),
  useMarkReadMutation: () => ({ mutate: api.markRead }),
  useSnoozeMutation: () => ({ mutate: api.snooze }),
}));

vi.mock("@shared/api/gamification", () => ({
  useGamificationTasks: () => ({ data: { data: [] } }),
  useGamificationProfile: () => ({ data: null }),
}));

const authState = vi.hoisted(() => ({
  user: null as {
    roles?: string[];
    name?: string | null;
    email?: string;
    avatar?: string | null;
  } | null,
}));

vi.mock("@shared/stores/useAuthStore", () => ({
  useAuthStore: (selector: (s: { user: typeof authState.user }) => unknown) =>
    selector({ user: authState.user }),
}));

vi.mock("../../../features/helpdesk/stores/useHelpdeskStore", () => ({
  useHelpdeskStore: (selector: (s: { setOpen: () => void }) => unknown) =>
    selector({ setOpen: () => undefined }),
}));

function LocationProbe() {
  const location = useLocation();
  return (
    <div data-testid="location">{location.pathname + location.search}</div>
  );
}

function renderBar() {
  return render(
    <I18nextProvider i18n={i18n}>
      <ThemeProvider>
        <MemoryRouter>
          <AppTopBar />
          <LocationProbe />
        </MemoryRouter>
      </ThemeProvider>
    </I18nextProvider>,
  );
}

describe("AppTopBar presence", () => {
  beforeEach(async () => {
    authState.user = null;
    localStorage.removeItem(PRESENCE_STORAGE_KEY);
    api.items = [];
    api.markRead.mockReset();
    api.snooze.mockReset();
    useNotificationsStore.setState({ unreadCount: 0, realtimeItems: [] });
    await i18n.changeLanguage("es");
  });

  it("shows the Mi Perfil button", () => {
    renderBar();
    expect(
      screen.getByRole("button", { name: i18n.t("shell.my_profile") }),
    ).toBeInTheDocument();
  });

  it("shows the user avatar image when avatar URL is set", () => {
    authState.user = {
      name: "Ada Lovelace",
      email: "ada@example.com",
      avatar: "https://example.com/avatar.jpg",
    };
    renderBar();
    const profileBtn = screen.getByRole("button", {
      name: i18n.t("shell.my_profile"),
    });
    expect(
      profileBtn.querySelector('img[src="https://example.com/avatar.jpg"]'),
    ).toBeTruthy();
  });

  it("shows DS initials when no avatar is set", () => {
    authState.user = {
      name: "Ada Lovelace",
      email: "ada@example.com",
      avatar: null,
    };
    renderBar();
    const profileBtn = screen.getByRole("button", {
      name: i18n.t("shell.my_profile"),
    });
    expect(profileBtn).toHaveTextContent("AL");
  });

  it("shows the presence pill in the top bar", () => {
    renderBar();
    const presenceBtn = screen.getByRole("button", {
      name: /tu estado:|your status:/i,
    });
    expect(presenceBtn).toHaveAttribute("data-presence", "online");
  });

  it("stores the chosen status", async () => {
    renderBar();
    fireEvent.click(
      screen.getByRole("button", { name: /tu estado:|your status:/i }),
    );

    fireEvent.click(
      await screen.findByRole("menuitem", {
        name: "No molestar",
        hidden: true,
      }),
    );

    expect(localStorage.getItem(PRESENCE_STORAGE_KEY)).toBe("busy");
  });

  it("reads a previously stored status", () => {
    localStorage.setItem(PRESENCE_STORAGE_KEY, "away");
    renderBar();
    const btn = screen.getByRole("button", {
      name: /tu estado:|your status:/i,
    });
    expect(btn).toHaveAttribute("data-presence", "away");
  });
});

describe("AppTopBar TasksMenu", () => {
  beforeEach(async () => {
    authState.user = null;
    api.items = [];
    api.markRead.mockReset();
    api.snooze.mockReset();
    useNotificationsStore.setState({ unreadCount: 0, realtimeItems: [] });
    await i18n.changeLanguage("es");
  });

  it("shows the Tareas button", () => {
    renderBar();
    expect(
      screen.getByRole("button", { name: i18n.t("shell.tasks") }),
    ).toBeInTheDocument();
  });

  it("shows a footer link to /erp/boards when the tasks panel is open", () => {
    renderBar();
    fireEvent.click(
      screen.getByRole("button", { name: i18n.t("shell.tasks") }),
    );
    const boardsLink = screen.getByRole("link", {
      name: new RegExp(i18n.t("shell.view_boards"), "i"),
    });
    expect(boardsLink).toHaveAttribute("href", "/erp/boards");
  });

  it("opens a task mention notification and navigates to the board", () => {
    api.items = [
      {
        id: "n1",
        type: "task_mention",
        payload: {
          text_snippet: "Revisa la tarea",
          board_id: "board-1",
          task_id: "task-1",
        },
        read_at: null,
        inserted_at: new Date(Date.now() - 12 * 60 * 1000).toISOString(),
        actor: null,
      },
    ];

    renderBar();
    fireEvent.click(
      screen.getByRole("button", { name: i18n.t("shell.notifications") }),
    );
    fireEvent.click(screen.getByRole("button", { name: /Revisa la tarea/ }));

    expect(api.markRead).toHaveBeenCalledWith("n1");
    expect(screen.getByTestId("location")).toHaveTextContent(
      "/erp/boards/board-1?task=task-1",
    );
  });
});

describe("AppTopBar link graph", () => {
  beforeEach(async () => {
    await i18n.changeLanguage("es");
  });

  it("shows translated label linking to /graph", () => {
    renderBar();
    const link = screen.getByRole("link", { name: i18n.t("shell.graph") });
    expect(link).toHaveAttribute("href", "/graph");
  });
});

describe("AppTopBar system settings link", () => {
  beforeEach(async () => {
    authState.user = null;
    await i18n.changeLanguage("es");
  });

  it("is hidden when the user is not super_admin", () => {
    authState.user = { roles: ["admin"] };
    renderBar();
    expect(
      screen.queryByRole("link", { name: i18n.t("shell.system_settings") }),
    ).not.toBeInTheDocument();
  });

  it("is shown for super_admin and links to /settings", () => {
    authState.user = { roles: ["super_admin"] };
    renderBar();
    const link = screen.getByRole("link", {
      name: i18n.t("shell.system_settings"),
    });
    expect(link).toHaveAttribute("href", "/settings");
  });
});

describe("AppTopBar NotificationsMenu", () => {
  beforeEach(async () => {
    authState.user = null;
    api.items = [];
    await i18n.changeLanguage("es");
  });

  it("shows the notifications button next to tasks", () => {
    renderBar();
    expect(
      screen.getByRole("button", { name: i18n.t("shell.notifications") }),
    ).toBeInTheDocument();
    expect(
      screen.getByRole("button", { name: i18n.t("shell.tasks") }),
    ).toBeInTheDocument();
  });
});
