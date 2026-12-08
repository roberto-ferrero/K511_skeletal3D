import { useState } from "react";
import { Link, NavLink as RouterNavLink, useLocation } from "react-router-dom";
import { useTranslation } from "react-i18next";
import { Icon } from "@tmog/icons";
import { Button, Group, Modal, Text } from "@tmog/react";
import { useLogout } from "@shared/api/auth";
import { useGamificationProfile } from "@shared/api/gamification";

import { useRememberLastShellItem } from "../../../features/home/shellLastItem";

import { ShellRecentsRail } from "./ShellRecentsRail";
import { ShellShortcutsRail } from "./ShellShortcutsRail";
import { shellModules, shellSecondary, type ShellItem } from "./shellNav";

type AppRailProps = {
  onModule: (key: string) => void;
  busyKey?: string | null;
};

function RailButton({
  item,
  label,
  hint,
  busy,
  pathname,
  onModule,
}: {
  item: ShellItem;
  label: string;
  hint?: string;
  busy: boolean;
  pathname: string;
  onModule: (key: string) => void;
}) {
  const isActivePrefixMatch =
    item.activePrefixes?.some((p) => pathname.startsWith(p)) ?? false;

  const baseClass =
    "flex w-full items-center gap-3 rounded-lg px-1.5 py-2 text-left text-foreground/70 hover:bg-foreground/5 hover:text-foreground disabled:cursor-not-allowed disabled:opacity-30";
  const activeClass = "bg-foreground/5 text-foreground";
  const inactiveClass =
    "text-foreground/70 hover:bg-foreground/5 hover:text-foreground";

  const icon = (
    <span
      className={`grid h-8 w-8 shrink-0 place-items-center ${item.tone ?? ""}`}
    >
      <Icon name={item.icon} className="h-[18px] w-[18px]" />
    </span>
  );
  const text = (
    <span className="label min-w-0">
      <span className="block whitespace-nowrap text-[12.5px] font-semibold text-foreground">
        {label}
      </span>
      {hint ? (
        <span className="block whitespace-nowrap text-[10px] text-foreground/50">
          {hint}
        </span>
      ) : null}
    </span>
  );

  if (item.disabled) {
    return (
      <button type="button" className={baseClass} disabled>
        {icon}
        {text}
      </button>
    );
  }

  if (item.to) {
    const prefixActive =
      item.activeFor?.some(
        (prefix) => pathname === prefix || pathname.startsWith(`${prefix}/`),
      ) ?? false;
    return (
      <RouterNavLink
        to={item.to}
        end={item.exact}
        className={({ isActive }) =>
          [
            "flex w-full items-center gap-3 rounded-lg px-1.5 py-2 text-left no-underline cursor-pointer transition-colors",
            isActive || prefixActive ? activeClass : inactiveClass,
          ].join(" ")
        }
        aria-current={undefined}
      >
        {icon}
        {text}
      </RouterNavLink>
    );
  }

  return (
    <button
      type="button"
      className={[
        "flex w-full items-center gap-3 rounded-lg px-1.5 py-2 text-left cursor-pointer transition-colors",
        isActivePrefixMatch ? activeClass : inactiveClass,
      ].join(" ")}
      aria-current={isActivePrefixMatch ? "page" : undefined}
      disabled={busy}
      onClick={() => onModule(item.key)}
    >
      {icon}
      {text}
    </button>
  );
}

export function AppRail({ onModule, busyKey }: AppRailProps) {
  const { t } = useTranslation("common");
  const logout = useLogout();
  const [logoutOpen, setLogoutOpen] = useState(false);
  const { pathname } = useLocation();
  const gamification = useGamificationProfile();
  useRememberLastShellItem();

  const confirmLogout = () => {
    logout.mutate(undefined, {
      onSettled: () => {
        window.location.assign("/login");
      },
    });
  };

  const totalPoints = gamification.data?.total_points;

  return (
    <>
      <div className="relative w-16 shrink-0">
        <div className="group/rail fixed inset-y-0 left-0 z-50 flex w-16 flex-col overflow-hidden border-r border-foreground/5 bg-gradient-to-b from-background to-ground py-4 shadow-[8px_0_28px_-16px_rgba(0,0,0,.7)] transition-[width] duration-300 ease-out hover:w-60 [&_.label]:pointer-events-none [&_.label]:opacity-0 [&_.label]:transition-opacity [&_.label]:duration-200 hover:[&_.label]:pointer-events-auto hover:[&_.label]:opacity-100">
          {/* Logo — links to /erp (home) */}
          <Link
            to="/erp"
            className="flex shrink-0 items-center gap-3 px-3.5 no-underline"
            aria-label="Kaizen"
          >
            <div className="grid h-9 w-9 shrink-0 place-items-center rounded-xl border border-primary/40 text-sm font-extrabold text-primary">
              K
            </div>
            <div className="label min-w-0">
              <div className="text-[13px] font-extrabold tracking-wide text-primary">
                KAIZEN
              </div>
              <div className="font-mono text-[8.5px] tracking-[.18em] text-foreground/50">
                MEDIA CONTENT
              </div>
            </div>
          </Link>

          <div className="mx-3.5 mt-5 h-px shrink-0 bg-foreground/10" />
          <p className="label mt-4 shrink-0 px-3.5 font-mono text-[8.5px] tracking-[.2em] text-foreground/50">
            {t("shell.modules")}
          </p>
          <nav className="mt-2 flex shrink-0 flex-col gap-0.5 px-2">
            {shellModules.map((item) => (
              <RailButton
                key={item.key}
                item={item}
                label={t(item.labelKey)}
                hint={item.hintKey ? t(item.hintKey) : undefined}
                busy={busyKey === item.key}
                pathname={pathname}
                onModule={onModule}
              />
            ))}
          </nav>

          {/* Secondary shortcuts — cleared in nav 2.1 */}
          {shellSecondary.length > 0 ? (
            <>
              <div className="mx-3.5 mt-4 h-px shrink-0 bg-foreground/10" />
              <nav className="mt-3 flex shrink-0 flex-col gap-0.5 px-2">
                {shellSecondary.map((item) => (
                  <RailButton
                    key={item.key}
                    item={item}
                    label={t(item.labelKey)}
                    hint={item.hintKey ? t(item.hintKey) : undefined}
                    busy={false}
                    pathname={pathname}
                    onModule={onModule}
                  />
                ))}
              </nav>
            </>
          ) : null}

          <ShellRecentsRail />
          <ShellShortcutsRail />

          {/* Footer: tokens + logout */}
          <div className="mt-auto shrink-0 px-2 pt-3">
            {totalPoints !== undefined ? (
              <div className="label mb-2 flex items-center gap-2 px-1">
                <Icon
                  name="coins"
                  className="h-3.5 w-3.5 shrink-0 text-primary/70"
                />
                <span className="font-mono text-[11px] text-primary/70">
                  {totalPoints.toLocaleString()} {t("shell.tokens")}
                </span>
              </div>
            ) : null}
            <button
              type="button"
              className="mt-2 flex w-full items-center gap-2 px-1 text-left text-[12px] text-foreground/70 hover:text-foreground"
              aria-label={t("nav.logout")}
              onClick={() => setLogoutOpen(true)}
            >
              <Icon name="log-out" className="h-4 w-4 shrink-0" />
              <span className="label">{t("nav.logout")}</span>
            </button>
          </div>
        </div>
      </div>
      <Modal
        opened={logoutOpen}
        onClose={() => setLogoutOpen(false)}
        title={t("logout_confirm.title")}
        centered
        transitionProps={{ duration: 0, exitDuration: 0 }}
      >
        <Text size="sm">{t("logout_confirm.message")}</Text>
        <Group justify="end" className="mt-md">
          <Button type="button" onClick={() => setLogoutOpen(false)}>
            {t("actions.cancel")}
          </Button>
          <Button
            type="button"
            variant="danger"
            loading={logout.isPending}
            onClick={confirmLogout}
          >
            {t("logout_confirm.confirm")}
          </Button>
        </Group>
      </Modal>
    </>
  );
}
