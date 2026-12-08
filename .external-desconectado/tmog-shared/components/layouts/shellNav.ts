export type ShellItem = {
  key: string;
  labelKey: string;
  /** Visible label when it is not a `common` translation key (for example a domain name). */
  label?: string;
  hintKey?: string;
  icon: string;
  to?: string;
  /**
   * Query params that must match for the item to be active.
   * `null` means the param is absent.
   */
  search?: Record<string, string | null>;
  /** Path prefixes that mark this item as active even when it has no `to` (e.g. button-style module items). */
  activePrefixes?: string[];
  /** Extra path prefixes that also mark this item as active (e.g. for redirect targets). */
  activeFor?: string[];
  /** When true, only the exact path matches — not child routes. */
  exact?: boolean;
  /** Child paths that must not mark this item active. */
  inactiveFor?: string[];
  disabled?: boolean;
  tone?: string;
};

export const shellModules: ShellItem[] = [
  {
    key: "projects",
    labelKey: "shell.projects_module",
    hintKey: "shell.projects_hint",
    icon: "folder",
    to: "/erp",
    exact: true,
    tone: "text-primary",
  },
  {
    key: "erp",
    labelKey: "shell.erp",
    hintKey: "shell.erp_hint",
    icon: "layout-grid",
    to: "/erp/notifications",
    activeFor: ["/erp/tags", "/erp/translations", "/erp/helpdesk"],
    tone: "text-positive",
  },
  {
    key: "editor",
    labelKey: "shell.editor",
    hintKey: "shell.editor_hint",
    icon: "pencil",
    tone: "text-accent",
    activePrefixes: ["/composer"],
  },
  {
    key: "game",
    labelKey: "shell.game",
    hintKey: "shell.game_hint",
    icon: "gamepad-2",
    tone: "text-danger",
    activePrefixes: ["/projects/"],
  },
  {
    key: "content",
    labelKey: "shell.content",
    hintKey: "shell.content_hint",
    icon: "boxes",
    to: "/content-core",
    tone: "text-third",
  },
  {
    key: "wiki",
    labelKey: "shell.wiki",
    hintKey: "shell.wiki_hint",
    icon: "book-open",
    to: "/wiki",
    activePrefixes: ["/wiki"],
    tone: "text-accent",
  },
];

export const shellSecondary: ShellItem[] = [
  {
    key: "graph",
    labelKey: "shell.graph",
    hintKey: "shell.graph_hint",
    icon: "waypoints",
    to: "/graph",
    activeFor: ["/composer/graph"],
    tone: "text-primary",
  },
];

const systemSettingsItems: ShellItem[] = [
  {
    key: "settings-home",
    labelKey: "nav.settings",
    icon: "settings",
    to: "/settings",
    exact: true,
  },
  {
    key: "helpdesk-admin",
    labelKey: "nav.helpdeskAdmin",
    icon: "settings-2",
    to: "/settings/helpdesk",
    activeFor: ["/helpdesk/admin"],
  },
  {
    key: "rasters",
    labelKey: "nav.rasterPresets",
    icon: "server",
    to: "/settings/raster-presets",
    activeFor: ["/cms/raster-presets"],
  },
  {
    key: "assets-health",
    labelKey: "nav.assetsHealth",
    icon: "hard-drive",
    to: "/settings/assets-health",
    activeFor: ["/assets-health"],
  },
  {
    key: "plugin-api-keys",
    labelKey: "nav.pluginApiKeys",
    icon: "key-round",
    to: "/settings/plugin-api-keys",
    activeFor: ["/accounts/plugin-api-keys"],
  },
];

const accountSettingsItems: ShellItem[] = [
  {
    key: "users",
    labelKey: "nav.users",
    icon: "users-round",
    to: "/settings/users",
    activeFor: [
      "/accounts/users",
      "/accounts/user-sessions",
      "/accounts/impersonation-events",
      "/accounts/history",
    ],
  },
  {
    key: "groups",
    labelKey: "nav.groups",
    icon: "users",
    to: "/settings/groups",
    activeFor: ["/accounts/groups"],
  },
  {
    key: "roles",
    labelKey: "nav.roles",
    icon: "network",
    to: "/settings/roles",
  },
];

/** System configuration opened from the settings rail icon. */
export const settingsSubmenu: ShellItem[] = systemSettingsItems;

/** Nested column shown only inside the users section. */
export const usersSubmenu: ShellItem[] = [
  {
    key: "user-list",
    labelKey: "nav.userList",
    icon: "list",
    to: "/settings/users",
    activeFor: ["/accounts/users"],
    inactiveFor: [
      "/settings/users/sessions",
      "/settings/users/impersonation",
      "/settings/users/history",
    ],
  },
  {
    key: "user-sessions",
    labelKey: "nav.userSessions",
    icon: "monitor",
    to: "/settings/users/sessions",
    activeFor: ["/accounts/user-sessions"],
  },
  {
    key: "user-impersonation",
    labelKey: "nav.impersonationEvents",
    icon: "shield-alert",
    to: "/settings/users/impersonation",
    activeFor: ["/accounts/impersonation-events"],
  },
  {
    key: "user-history",
    labelKey: "nav.accountHistory",
    icon: "history",
    to: "/settings/users/history",
    activeFor: ["/accounts/history"],
  },
];

export const erpSubmenu: ShellItem[] = [
  // boards removed from submenu – accessible via TasksMenu footer "Ver tableros"
  {
    key: "notifications",
    labelKey: "nav.notifications",
    icon: "bell",
    to: "/erp/notifications",
  },
  { key: "tags", labelKey: "nav.tags", icon: "tags", to: "/erp/tags" },
  {
    key: "translations",
    labelKey: "nav.translations",
    icon: "languages",
    to: "/erp/translations",
  },
  {
    key: "helpdesk",
    labelKey: "nav.helpdesk",
    icon: "life-buoy",
    to: "/erp/helpdesk",
  },
  ...accountSettingsItems,
];

export type ShellSubmenu = {
  titleKey: string;
  items: ShellItem[];
};

export function submenuFor(pathname: string): ShellSubmenu | null {
  const systemSettings =
    pathname === "/settings" ||
    pathname.startsWith("/settings/helpdesk") ||
    pathname.startsWith("/settings/raster-presets") ||
    pathname.startsWith("/settings/assets-health") ||
    pathname.startsWith("/settings/plugin-api-keys") ||
    pathname.startsWith("/helpdesk/admin") ||
    pathname.startsWith("/accounts/settings") ||
    pathname.startsWith("/accounts/plugin-api-keys") ||
    pathname.startsWith("/cms/raster-presets") ||
    pathname.startsWith("/assets-health");
  if (systemSettings) {
    return { titleKey: "shell.settings", items: settingsSubmenu };
  }
  const erp =
    // /erp (projects dashboard) has no side submenu — full-width layout
    pathname !== "/erp" &&
    (pathname.startsWith("/erp/") ||
      pathname.startsWith("/boards") ||
      pathname.startsWith("/tags") ||
      pathname.startsWith("/translations") ||
      (pathname.startsWith("/helpdesk") &&
        !pathname.startsWith("/helpdesk/admin")));
  const accountAdmin =
    pathname.startsWith("/settings/users") ||
    pathname.startsWith("/settings/groups") ||
    pathname.startsWith("/settings/roles") ||
    pathname.startsWith("/accounts/users") ||
    pathname.startsWith("/accounts/user-sessions") ||
    pathname.startsWith("/accounts/impersonation-events") ||
    pathname.startsWith("/accounts/history") ||
    pathname.startsWith("/accounts/groups") ||
    pathname.startsWith("/accounts/roles");
  if (accountAdmin || erp) {
    return { titleKey: "shell.erp", items: erpSubmenu };
  }
  return null;
}
