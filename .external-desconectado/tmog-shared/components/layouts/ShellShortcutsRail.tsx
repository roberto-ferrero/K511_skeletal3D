import { Link } from "react-router-dom";
import { useTranslation } from "react-i18next";
import { Icon } from "@tmog/icons";
import {
  type ShellShortcut,
  useShellShortcuts,
} from "@shared/api/personalization";
import { shortcutDisplayLabel } from "@shared/api/shellShortcutUtils";

import { useShortcutResourceName } from "../../../features/accounts/hooks/useShortcutResourceName";

export const PROFILE_SHELL_SHORTCUTS_HREF =
  "/accounts/profile?tab=settings#shortcuts";

export function shellShortcutHref(shortcut: ShellShortcut): string {
  if (shortcut.kind === "url") return shortcut.url;
  if (shortcut.kind === "board") return `/erp/boards/${shortcut.id}`;
  if (shortcut.type === "composition") return `/composer/${shortcut.id}`;
  return `/projects/${shortcut.id}/editor`;
}

function isExternalUrl(href: string): boolean {
  return href.startsWith("http://") || href.startsWith("https://");
}

function shortcutIcon(shortcut: ShellShortcut): string {
  if (shortcut.kind === "url") return "link";
  if (shortcut.kind === "board") return "layout-grid";
  if (shortcut.type === "composition") return "file-text";
  return "folder";
}

const shortcutLinkClassName =
  "flex min-w-0 flex-1 items-center gap-2 rounded-lg px-2 py-1.5 text-[12px] text-foreground/80 hover:bg-foreground/5 hover:text-foreground";

const editShortcutClassName =
  "shrink-0 rounded-md p-1 text-foreground/50 opacity-0 pointer-events-none transition-opacity hover:bg-foreground/5 hover:text-foreground group-hover/shortcut:opacity-100 group-hover/shortcut:pointer-events-auto focus:opacity-100 focus:pointer-events-auto";

function ShortcutLinkBody({
  shortcut,
  label,
}: {
  shortcut: ShellShortcut;
  label: string;
}) {
  return (
    <>
      <Icon
        name={shortcutIcon(shortcut)}
        className="h-3.5 w-3.5 shrink-0 opacity-70"
      />
      <span className="truncate">{label}</span>
    </>
  );
}

function ShellShortcutRow({ shortcut }: { shortcut: ShellShortcut }) {
  const { t } = useTranslation("common");
  const { text: resourceName } = useShortcutResourceName(shortcut);
  const label = shortcutDisplayLabel(shortcut, resourceName || null);
  const href = shellShortcutHref(shortcut);

  const editLink = (
    <Link
      to={PROFILE_SHELL_SHORTCUTS_HREF}
      className={editShortcutClassName}
      aria-label={t("shell.edit_shortcut")}
      onClick={(event) => event.stopPropagation()}
    >
      <Icon name="square-pen" className="h-3.5 w-3.5" />
    </Link>
  );

  if (shortcut.kind === "url" && isExternalUrl(href)) {
    return (
      <div className="group/shortcut flex min-w-0 items-center gap-0.5">
        <a
          href={href}
          target="_blank"
          rel="noopener noreferrer"
          className={shortcutLinkClassName}
          title={label}
        >
          <ShortcutLinkBody shortcut={shortcut} label={label} />
        </a>
        {editLink}
      </div>
    );
  }

  return (
    <div className="group/shortcut flex min-w-0 items-center gap-0.5">
      <Link to={href} className={shortcutLinkClassName} title={label}>
        <ShortcutLinkBody shortcut={shortcut} label={label} />
      </Link>
      {editLink}
    </div>
  );
}

export function ShellShortcutsRail() {
  const { t } = useTranslation("common");
  const { shortcuts, isLoading } = useShellShortcuts();

  return (
    <>
      <div className="mx-3.5 mt-4 h-px shrink-0 bg-foreground/10" />
      <div className="label shrink-0 px-3.5 pt-4">
        <p className="font-mono text-[8.5px] tracking-[.2em] text-foreground/50">
          {t("shell.your_shortcuts")}
        </p>
        {isLoading ? null : shortcuts.length === 0 ? (
          <div className="mt-2 rounded-lg border border-dashed border-foreground/15 px-2 py-3 text-center">
            <Link
              to={PROFILE_SHELL_SHORTCUTS_HREF}
              className="text-[10px] text-foreground/50 hover:text-foreground"
            >
              {t("shell.shortcuts_empty")}
            </Link>
          </div>
        ) : (
          <nav
            className="mt-2 flex flex-col gap-0.5"
            aria-label={t("shell.your_shortcuts")}
          >
            {shortcuts.map((shortcut) => (
              <ShellShortcutRow
                key={`${shortcut.kind}-${shortcut.kind === "url" ? shortcut.url : shortcut.id}`}
                shortcut={shortcut}
              />
            ))}
          </nav>
        )}
      </div>
    </>
  );
}
