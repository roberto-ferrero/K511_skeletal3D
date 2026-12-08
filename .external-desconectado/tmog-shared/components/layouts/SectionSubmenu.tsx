import { Link, useLocation } from "react-router-dom";
import { useTranslation } from "react-i18next";
import { Sublayout } from "@tmog/react";

import type { ShellItem, ShellSubmenu } from "./shellNav";

type Props = {
  submenu: ShellSubmenu;
  expanded?: boolean;
  showToggle?: boolean;
  onToggle?: () => void;
};

function searchMatches(item: ShellItem, search: string) {
  if (!item.search) return true;
  const params = new URLSearchParams(search);
  return Object.entries(item.search).every(([key, value]) => {
    const current = params.get(key);
    return value === null ? current === null : current === value;
  });
}

function itemIsActive(item: ShellItem, pathname: string, search: string) {
  const blocked =
    item.inactiveFor?.some(
      (p) => pathname === p || pathname.startsWith(`${p}/`),
    ) ?? false;
  if (blocked) return false;
  const to = item.to ?? "#";
  const toPath = to.split("?")[0];
  const extraActive =
    item.activeFor?.some(
      (p) => pathname === p || pathname.startsWith(`${p}/`),
    ) ?? false;
  const pathMatches = item.exact
    ? extraActive || pathname === toPath
    : extraActive || pathname === toPath || pathname.startsWith(`${toPath}/`);
  return pathMatches && searchMatches(item, search);
}

export function SectionSubmenu({
  submenu,
  expanded = true,
  showToggle = false,
  onToggle,
}: Props) {
  const { t } = useTranslation("common");
  const location = useLocation();

  return (
    <Sublayout
      title={t(submenu.titleKey)}
      menuTestId="section-submenu"
      expanded={expanded}
      collapsible={showToggle}
      onExpandedChange={() => onToggle?.()}
      expandLabel={t("shell.submenu_expand")}
      collapseLabel={t("shell.submenu_collapse")}
      linkAs={Link}
      items={submenu.items.map((item) => ({
        key: item.key,
        label: item.label ?? t(item.labelKey),
        icon: item.icon,
        href: item.to ?? "#",
        active: itemIsActive(item, location.pathname, location.search),
      }))}
    />
  );
}
