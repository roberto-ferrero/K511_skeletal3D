import { Link } from "react-router-dom";
import { useTranslation } from "react-i18next";
import { Icon } from "@tmog/icons";
import { useShellRecentVisits } from "@shared/api/personalization";
import { useShellRecentItemLabel } from "@shared/hooks/useShellRecentItemLabel";

import {
  shellRecentHref,
  shellRecentIcon,
  shellRecentVisitKey,
  visibleShellRecentVisits,
  type ShellRecentVisit,
} from "../../shell/shellRecentVisits";

function ShellRecentRow({ visit }: { visit: ShellRecentVisit }) {
  const { text, isLoading } = useShellRecentItemLabel(visit);
  const href = shellRecentHref(visit);
  const label = isLoading ? "…" : text;

  return (
    <Link
      to={href}
      className="flex items-center gap-2 rounded-lg px-2 py-1.5 text-[12px] text-foreground/80 hover:bg-foreground/5 hover:text-foreground"
      title={label}
    >
      <Icon
        name={shellRecentIcon(visit)}
        className="h-3.5 w-3.5 shrink-0 opacity-70"
      />
      <span className="truncate">{label}</span>
    </Link>
  );
}

export function ShellRecentsRail() {
  const { t } = useTranslation("common");
  const { visits, menu, isLoading } = useShellRecentVisits();
  const visible = visibleShellRecentVisits(visits, menu);

  if (menu.limit <= 0) {
    return null;
  }

  return (
    <>
      <div className="mx-3.5 mt-4 h-px shrink-0 bg-foreground/10" />
      <div className="label shrink-0 px-3.5 pt-4">
        <p className="font-mono text-[8.5px] tracking-[.2em] text-foreground/50">
          {t("shell.recent_items")}
        </p>
        {isLoading ? null : visible.length === 0 ? (
          <p className="mt-2 px-2 text-[10px] text-foreground/50">
            {t("shell.recents_empty")}
          </p>
        ) : (
          <nav
            className="mt-2 flex flex-col gap-0.5"
            aria-label={t("shell.recent_items")}
          >
            {visible.map((visit) => (
              <ShellRecentRow key={shellRecentVisitKey(visit)} visit={visit} />
            ))}
          </nav>
        )}
      </div>
    </>
  );
}
