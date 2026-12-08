import { useEffect, useState, type ElementType, type ReactNode } from "react";
import { Icon } from "@tmog/icons";
import { Panel } from "../../Panel";

const NARROW_QUERY = "(max-width: 767px)";

export type SublayoutItem = {
  key: string;
  label: string;
  icon?: string;
  href?: string;
  active?: boolean;
};

export type SublayoutProps = {
  title: string;
  items: SublayoutItem[];
  children?: ReactNode;
  /** Icon-only column. Omit to follow the viewport: icons below 768px. */
  expanded?: boolean;
  /** Show the burger that expands the icon column. */
  collapsible?: boolean;
  onExpandedChange?: (expanded: boolean) => void;
  expandLabel?: string;
  collapseLabel?: string;
  /** Element used for each row. Receives `to` set to the item href. */
  linkAs?: ElementType;
  menuTestId?: string;
  className?: string;
};

function useNarrowViewport(enabled: boolean) {
  const [narrow, setNarrow] = useState(false);

  useEffect(() => {
    if (!enabled || typeof window.matchMedia !== "function") return;
    const media = window.matchMedia(NARROW_QUERY);
    const onChange = () => setNarrow(media.matches);
    onChange();
    media.addEventListener("change", onChange);
    return () => media.removeEventListener("change", onChange);
  }, [enabled]);

  return enabled && narrow;
}

function rowClass(active: boolean, expanded: boolean) {
  return [
    "rounded-md border-l-2 no-underline transition-colors",
    expanded
      ? "block max-w-full truncate px-3 py-2 text-[12px] leading-none"
      : "grid h-8 w-full place-items-center",
    active
      ? "border-primary text-foreground"
      : "border-transparent text-foreground/70 hover:bg-foreground/5 hover:text-foreground",
  ].join(" ");
}

export function Sublayout({
  title,
  items,
  children,
  expanded,
  collapsible = false,
  onExpandedChange,
  expandLabel = "Expand menu",
  collapseLabel = "Collapse menu",
  linkAs,
  menuTestId = "sublayout-menu",
  className,
}: SublayoutProps) {
  const controlled = expanded !== undefined;
  const narrow = useNarrowViewport(!controlled);
  const [opened, setOpened] = useState(false);

  useEffect(() => {
    if (narrow) setOpened(false);
  }, [narrow]);

  const isExpanded = controlled ? expanded : !narrow || opened;
  const showToggle = collapsible || (!controlled && narrow);

  const toggle = () => {
    const next = !isExpanded;
    if (!controlled) setOpened(next);
    onExpandedChange?.(next);
  };

  const menu = (
    <Panel
      as="nav"
      aria-label={title}
      data-testid={menuTestId}
      data-expanded={isExpanded ? "true" : "false"}
      className={[
        "hover:translate-y-0 m-3 flex shrink-0 flex-col overflow-y-auto transition-[width,opacity,transform] duration-[250ms] ease-in-out",
        isExpanded ? "w-max max-w-52" : "w-14",
      ].join(" ")}
    >
      <div
        className={[
          "mb-3 flex items-center gap-1 pt-3",
          isExpanded ? "px-3" : "justify-center px-1",
        ].join(" ")}
      >
        {showToggle && (
          <button
            type="button"
            aria-expanded={isExpanded}
            aria-label={isExpanded ? collapseLabel : expandLabel}
            onClick={toggle}
            className="grid h-6 w-6 shrink-0 place-items-center rounded-md text-foreground/70 hover:bg-foreground/5 hover:text-foreground"
          >
            <Icon
              name={isExpanded ? "chevrons-left" : "menu"}
              className="h-4 w-4"
            />
          </button>
        )}
        {isExpanded && (
          <p className="font-mono text-[10px] uppercase tracking-[.2em] text-foreground/50">
            {title}
          </p>
        )}
      </div>
      <div className="flex flex-col gap-0.5 px-1 pb-3">
        {items.map((item) => {
          const Comp = linkAs ?? (item.href ? "a" : "button");
          const content = isExpanded ? (
            item.label
          ) : (
            <Icon name={item.icon ?? "circle"} className="h-4 w-4" />
          );
          return (
            <Comp
              key={item.key}
              to={linkAs ? (item.href ?? "#") : undefined}
              href={!linkAs && item.href ? item.href : undefined}
              type={!linkAs && !item.href ? "button" : undefined}
              aria-current={item.active ? "page" : undefined}
              aria-label={isExpanded ? undefined : item.label}
              title={item.label}
              className={rowClass(!!item.active, isExpanded)}
            >
              {content}
            </Comp>
          );
        })}
      </div>
    </Panel>
  );

  if (children == null) return menu;

  return (
    <div
      data-testid="sublayout"
      className={["flex min-h-0 min-w-0 flex-1 overflow-hidden", className]
        .filter(Boolean)
        .join(" ")}
    >
      {menu}
      <div className="min-h-0 min-w-0 flex-1 overflow-auto">{children}</div>
    </div>
  );
}
