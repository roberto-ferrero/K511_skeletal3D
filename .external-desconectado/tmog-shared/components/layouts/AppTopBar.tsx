import { useEffect, useMemo, useState } from "react";
import { useTranslation } from "react-i18next";
import { Link, useLocation, useNavigate } from "react-router-dom";
import { Icon } from "@tmog/icons";
import {
  Avatar,
  Badge,
  Menu,
  MenuDropdown,
  MenuItem,
  MenuLabel,
  MenuTarget,
  type BadgeVariant,
} from "@tmog/react";
import {
  useMarkReadMutation,
  useNotificationsQuery,
  useSnoozeMutation,
  useUnreadCountQuery,
  type Notification,
} from "@shared/api/notifications";
import { useAuthStore } from "@shared/stores/useAuthStore";
import { useGamificationTasks } from "@shared/api/gamification";
import { isSuperAdminUser } from "@shared/utils/isAdminUser";

import { useHelpdeskStore } from "../../../features/helpdesk/stores/useHelpdeskStore";
import { useNotificationsStore } from "../../../features/notifications/stores/useNotificationsStore";
import {
  isInboxNotification,
  notificationHref,
} from "../../../features/notifications/notificationDisplay";
import { NotificationRow } from "../../../features/notifications/components/NotificationRow";

import {
  PRESENCE_STATUSES,
  readPresenceStatus,
  writePresenceStatus,
  type PresenceStatus,
} from "./AppTopBar.utils";

const presenceDotClass: Record<PresenceStatus, string> = {
  online: "bg-positive",
  away: "bg-third",
  busy: "bg-danger",
  offline: "bg-foreground/40",
};

const presenceBadgeVariant: Record<PresenceStatus, BadgeVariant> = {
  online: "positive",
  away: "third",
  busy: "danger",
  offline: "default",
};

const presenceLabelKey = {
  online: "shell.presence_online",
  away: "shell.presence_away",
  busy: "shell.presence_busy",
  offline: "shell.presence_offline",
} as const;

function PresenceDot({ status }: { status: PresenceStatus }) {
  return (
    <span
      aria-hidden
      className={`h-1.5 w-1.5 shrink-0 rounded-full ${presenceDotClass[status]}`}
    />
  );
}

function PresenceMenu() {
  const { t } = useTranslation("common");
  const [status, setStatus] = useState<PresenceStatus>(() =>
    readPresenceStatus(),
  );

  const choose = (next: PresenceStatus) => {
    setStatus(next);
    writePresenceStatus(next);
  };

  const label = t(presenceLabelKey[status]);

  return (
    <Menu position="bottom-end" withinPortal width={220}>
      <MenuTarget>
        <button
          type="button"
          data-presence={status}
          aria-label={t("shell.presence_button", { status: label })}
          className="rounded-full"
        >
          <Badge
            appearance="pill"
            variant={presenceBadgeVariant[status]}
            size="md"
            leading={<PresenceDot status={status} />}
          >
            {label}
          </Badge>
        </button>
      </MenuTarget>
      <MenuDropdown>
        <MenuLabel>{t("shell.presence_menu")}</MenuLabel>
        {PRESENCE_STATUSES.map((option) => (
          <MenuItem
            key={option}
            data-current={option === status ? "true" : undefined}
            onClick={() => choose(option)}
            leftSection={<PresenceDot status={option} />}
            rightSection={
              option === status ? (
                <Icon name="check" className="h-3.5 w-3.5" />
              ) : undefined
            }
          >
            {t(presenceLabelKey[option])}
          </MenuItem>
        ))}
      </MenuDropdown>
    </Menu>
  );
}

function NotificationsMenu() {
  const { t } = useTranslation("common");
  const { t: tNotifications } = useTranslation("notifications");
  const navigate = useNavigate();
  const [open, setOpen] = useState(false);
  const markRead = useMarkReadMutation();
  const snooze = useSnoozeMutation();
  const storeCount = useNotificationsStore((s) => s.unreadCount);
  const markReadLocally = useNotificationsStore((s) => s.markReadLocally);
  const snoozeLocally = useNotificationsStore((s) => s.snoozeLocally);
  const realtimeItems = useNotificationsStore((s) => s.realtimeItems);

  const notifications = useNotificationsQuery(1, {
    inbox: true,
    enabled: open,
  });

  const inboxItems = useMemo(() => {
    const rest = notifications.data?.data ?? [];
    const realtimeIds = new Set(realtimeItems.map((item) => item.id));
    return [
      ...realtimeItems,
      ...rest.filter((item) => !realtimeIds.has(item.id)),
    ].filter(isInboxNotification);
  }, [notifications.data?.data, realtimeItems]);

  const openNotification = (notification: Notification) => {
    if (notification.read_at == null) {
      markRead.mutate(notification.id);
      markReadLocally(notification.id);
    }
    const href = notificationHref(notification);
    if (href) navigate(href);
    setOpen(false);
  };

  return (
    <div className="relative">
      <button
        type="button"
        className="relative flex items-center gap-2 hover:text-foreground"
        onClick={() => setOpen((v) => !v)}
        aria-expanded={open}
      >
        <Icon name="bell" className="h-4 w-4" />
        {t("shell.notifications")}
        {storeCount > 0 ? (
          <span className="absolute -right-2.5 -top-1.5 grid h-4 w-4 place-items-center rounded-full bg-danger text-[9px] font-bold text-white shadow-[0_0_8px_#ff3b5c]">
            {storeCount > 99 ? "99+" : storeCount}
          </span>
        ) : null}
      </button>

      {open ? (
        <div className="absolute right-0 top-full z-20 mt-2 max-h-[min(24rem,70vh)] w-[min(100vw-3rem,400px)] overflow-y-auto rounded-xl border border-primary/40 bg-background p-2 text-left shadow-[0_0_18px_-6px_rgba(47,168,255,0.65)]">
          {inboxItems.length === 0 ? (
            <p className="p-2 text-[12px] text-foreground/50">
              {t("shell.notifications_empty")}
            </p>
          ) : (
            inboxItems.map((item) => (
              <NotificationRow
                key={item.id}
                notification={item}
                onOpen={openNotification}
                onMarkRead={(id) => {
                  markRead.mutate(id);
                  markReadLocally(id);
                }}
                onSnooze={(id) => {
                  snooze.mutate(id);
                  snoozeLocally(id);
                }}
              />
            ))
          )}
          <Link
            to="/erp/notifications"
            className="mt-1 block px-2 py-1.5 text-[11px] text-primary hover:underline"
            onClick={() => setOpen(false)}
          >
            {tNotifications("see_all")}
          </Link>
        </div>
      ) : null}
    </div>
  );
}

/** Tasks dropdown (gamification todos + link to boards). */
function TasksMenu() {
  const { t } = useTranslation("common");
  const navigate = useNavigate();
  const [open, setOpen] = useState(false);

  const tasksQuery = useGamificationTasks({ state: "todo", pageSize: 8 });
  const pendingTasks = tasksQuery.data?.data ?? [];

  return (
    <div className="relative">
      <button
        type="button"
        className="relative flex items-center gap-2 hover:text-foreground"
        onClick={() => setOpen((v) => !v)}
        aria-expanded={open}
      >
        <Icon name="square-kanban" className="h-4 w-4" />
        {t("shell.tasks")}
        {pendingTasks.length > 0 ? (
          <span className="absolute -right-2.5 -top-1.5 grid h-4 w-4 place-items-center rounded-full bg-danger text-[9px] font-bold text-white shadow-[0_0_8px_-1px_rgba(255,59,92,0.8)]">
            {pendingTasks.length > 99 ? "99+" : pendingTasks.length}
          </span>
        ) : null}
      </button>

      {open ? (
        <div className="absolute right-0 top-full z-20 mt-2 w-[min(100vw-3rem,400px)] rounded-xl border border-primary/40 bg-background text-left shadow-[0_0_18px_-6px_rgba(47,168,255,0.65)]">
          {pendingTasks.length > 0 ? (
            <div className="p-2">
              {pendingTasks.slice(0, 8).map((task) => (
                <button
                  key={task.id}
                  type="button"
                  className="flex w-full items-center gap-2.5 rounded-lg px-2 py-1.5 text-left hover:bg-foreground/5"
                  onClick={() => {
                    navigate(`/erp/boards/${task.board_id}?task=${task.id}`);
                    setOpen(false);
                  }}
                >
                  <Icon
                    name="check-square"
                    className="h-3.5 w-3.5 shrink-0 text-foreground/40"
                  />
                  <span className="truncate text-[12px] text-foreground">
                    {task.title}
                  </span>
                </button>
              ))}
            </div>
          ) : (
            <p className="p-4 text-center text-[12px] text-foreground/40">
              {t("shell.no_tasks")}
            </p>
          )}

          <div className="border-t border-foreground/10 px-3 py-2">
            <Link
              to="/erp/boards"
              className="text-[11px] text-primary hover:underline"
              onClick={() => setOpen(false)}
            >
              {t("shell.view_boards")} →
            </Link>
          </div>
        </div>
      ) : null}
    </div>
  );
}

function LinkGraphNav() {
  const { t } = useTranslation("common");
  const { pathname } = useLocation();
  const active =
    pathname === "/graph" || pathname.startsWith("/composer/graph");

  return (
    <Link
      to="/graph"
      className={[
        "flex items-center gap-2 hover:text-foreground",
        active ? "font-medium text-foreground" : "",
      ].join(" ")}
      aria-current={active ? "page" : undefined}
    >
      <Icon name="waypoints" className="h-4 w-4" />
      {t("shell.graph")}
    </Link>
  );
}

function SystemSettingsLink() {
  const { t } = useTranslation("common");
  const user = useAuthStore((s) => s.user);

  if (!isSuperAdminUser(user)) return null;

  return (
    <Link
      to="/settings"
      className="flex items-center gap-2 hover:text-foreground"
    >
      <Icon name="settings" className="h-4 w-4" />
      {t("shell.system_settings")}
    </Link>
  );
}

/** Mi Perfil dropdown — profile links */
function UserProfileMenu() {
  const { t } = useTranslation("common");
  const navigate = useNavigate();
  const user = useAuthStore((s) => s.user);
  const setHelpOpen = useHelpdeskStore((s) => s.setOpen);

  const displayName = user?.name ?? user?.email ?? "";

  return (
    <Menu position="bottom-end" withinPortal width={260}>
      <MenuTarget>
        <button
          type="button"
          className="flex items-center gap-2 rounded-full hover:text-foreground"
          aria-label={t("shell.my_profile")}
        >
          <Avatar
            name={displayName}
            src={user?.avatar}
            size="md"
            className="size-7 text-[11px]"
            alt=""
          />
          <Icon name="chevron-down" className="h-3.5 w-3.5" />
        </button>
      </MenuTarget>
      <MenuDropdown>
        {/* Header: user name + email */}
        <div className="border-b border-foreground/10 px-3 py-2">
          <div className="text-[13px] font-semibold text-foreground">
            {user?.name ?? t("shell.user")}
          </div>
          {user?.email ? (
            <div className="text-[11px] text-foreground/50">{user.email}</div>
          ) : null}
        </div>

        {/* Profile navigation */}
        <MenuLabel>{t("shell.my_profile")}</MenuLabel>
        <MenuItem
          leftSection={<Icon name="user" className="h-3.5 w-3.5" />}
          onClick={() => navigate("/accounts/profile")}
        >
          {t("nav.profile")}
        </MenuItem>
        <MenuItem
          leftSection={<Icon name="bar-chart-2" className="h-3.5 w-3.5" />}
          onClick={() => navigate("/accounts/profile?tab=gamification")}
        >
          {t("shell.profile_stats")}
        </MenuItem>
        <MenuItem
          leftSection={
            <Icon name="sliders-horizontal" className="h-3.5 w-3.5" />
          }
          onClick={() => navigate("/accounts/profile?tab=settings")}
        >
          {t("shell.profile_preferences")}
        </MenuItem>
        <MenuItem
          leftSection={<Icon name="life-buoy" className="h-3.5 w-3.5" />}
          onClick={() => setHelpOpen(true)}
        >
          {t("shell.profile_support")}
        </MenuItem>
      </MenuDropdown>
    </Menu>
  );
}

export function AppTopBar() {
  const unread = useUnreadCountQuery();
  const setUnreadCount = useNotificationsStore((s) => s.setUnreadCount);

  useEffect(() => {
    if (unread.data?.count !== undefined) setUnreadCount(unread.data.count);
  }, [unread.data?.count, setUnreadCount]);

  return (
    <div className="relative z-20 flex w-full shrink-0 items-center justify-end gap-6 px-6 pt-4 text-[13px] text-foreground/70">
      <LinkGraphNav />
      <NotificationsMenu />
      <TasksMenu />
      <SystemSettingsLink />
      <PresenceMenu />
      <UserProfileMenu />
    </div>
  );
}
