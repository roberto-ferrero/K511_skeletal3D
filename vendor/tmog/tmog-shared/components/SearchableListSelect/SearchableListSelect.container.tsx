import {
  useEffect,
  useMemo,
  useRef,
  useState,
  type KeyboardEvent,
  type ReactNode,
} from "react";
import { Input } from "@tmog/react";

import {
  filterSearchableItems,
  shouldShowEmptyAction,
  type SearchableListItem,
} from "./filterItems";
import { virtualWindow } from "./virtualWindow";

export type { SearchableListItem };

const EMPTY_ACTION_VALUE = "__empty_action__";
const ITEM_HEIGHT_PX = 36;
const OVERSCAN = 4;
const MAX_DROPDOWN_HEIGHT_PX = 240;

export type SearchableListSelectEmptyAction = {
  label: string;
  onSelect: (query: string) => void;
};

export type SearchableListSelectOptionState = {
  highlighted: boolean;
  selected: boolean;
};

export type SearchableListSelectProps = {
  label?: string;
  placeholder?: string;
  items: SearchableListItem[];
  value: string | null;
  onChange: (value: string) => void;
  debounceMs?: number;
  emptyAction?: SearchableListSelectEmptyAction;
  disabled?: boolean;
  loading?: boolean;
  size?: "xs" | "sm";
  /** When false, `items` are shown as-is (e.g. server-side search). Default true. */
  clientFilter?: boolean;
  onDebouncedQueryChange?: (query: string) => void;
  renderOption?: (
    item: SearchableListItem,
    state: SearchableListSelectOptionState,
  ) => ReactNode;
  /** Overrides the closed-field label when the selected value is not in `items`. */
  closedDisplayLabel?: string;
  "data-testid"?: string;
};

export function SearchableListSelect({
  label,
  placeholder,
  items,
  value,
  onChange,
  debounceMs = 300,
  emptyAction,
  disabled,
  loading,
  size = "xs",
  clientFilter = true,
  onDebouncedQueryChange,
  renderOption,
  closedDisplayLabel,
  "data-testid": testId,
}: SearchableListSelectProps) {
  const containerRef = useRef<HTMLDivElement>(null);
  const listRef = useRef<HTMLDivElement>(null);
  const [open, setOpen] = useState(false);
  const [search, setSearch] = useState("");
  const [debouncedQuery, setDebouncedQuery] = useState("");
  const [scrollTop, setScrollTop] = useState(0);
  const [highlight, setHighlight] = useState(0);

  const selectedLabel = useMemo(() => {
    if (closedDisplayLabel !== undefined && closedDisplayLabel !== "") {
      return closedDisplayLabel;
    }
    return items.find((item) => item.value === value)?.label ?? "";
  }, [items, value, closedDisplayLabel]);

  useEffect(() => {
    const handle = window.setTimeout(() => {
      setDebouncedQuery(search);
    }, debounceMs);
    return () => window.clearTimeout(handle);
  }, [search, debounceMs]);

  useEffect(() => {
    onDebouncedQueryChange?.(debouncedQuery);
  }, [debouncedQuery, onDebouncedQueryChange]);

  useEffect(() => {
    function handleClick(event: MouseEvent) {
      if (
        containerRef.current &&
        !containerRef.current.contains(event.target as Node)
      ) {
        closeDropdown();
      }
    }
    document.addEventListener("mousedown", handleClick);
    return () => document.removeEventListener("mousedown", handleClick);
  }, []);

  const filtered = useMemo(
    () => (clientFilter ? filterSearchableItems(items, debouncedQuery) : items),
    [clientFilter, items, debouncedQuery],
  );
  const showEmptyAction = Boolean(
    emptyAction && shouldShowEmptyAction(filtered.length, debouncedQuery),
  );
  const optionValues = showEmptyAction
    ? [EMPTY_ACTION_VALUE]
    : filtered.map((item) => item.value);
  const optionCount = optionValues.length;
  const viewportHeight = Math.min(
    MAX_DROPDOWN_HEIGHT_PX,
    Math.max(ITEM_HEIGHT_PX, optionCount * ITEM_HEIGHT_PX),
  );
  const windowRange = virtualWindow({
    count: optionCount,
    itemHeight: ITEM_HEIGHT_PX,
    scrollTop,
    viewportHeight,
    overscan: OVERSCAN,
  });
  const visibleItems = showEmptyAction
    ? []
    : filtered.slice(windowRange.start, windowRange.end);

  const inputValue = open ? search : selectedLabel;

  const closeDropdown = () => {
    setOpen(false);
    setSearch("");
    setDebouncedQuery("");
    setScrollTop(0);
    setHighlight(0);
  };

  const openDropdown = () => {
    if (disabled || loading) return;
    setOpen(true);
    setSearch("");
    setDebouncedQuery("");
    setScrollTop(0);
    setHighlight(0);
  };

  const selectValue = (next: string) => {
    if (next === EMPTY_ACTION_VALUE) {
      emptyAction?.onSelect(search);
      closeDropdown();
      return;
    }
    onChange(next);
    closeDropdown();
  };

  const onKeyDown = (event: KeyboardEvent<HTMLInputElement>) => {
    if (event.key === "ArrowDown") {
      event.preventDefault();
      if (!open) {
        openDropdown();
        return;
      }
      setHighlight((current) =>
        optionCount === 0 ? 0 : Math.min(optionCount - 1, current + 1),
      );
      return;
    }
    if (event.key === "ArrowUp") {
      event.preventDefault();
      setHighlight((current) => Math.max(0, current - 1));
      return;
    }
    if (event.key === "Escape") {
      event.preventDefault();
      closeDropdown();
      return;
    }
    if (event.key === "Enter" && open) {
      event.preventDefault();
      const next = optionValues[highlight];
      if (next) selectValue(next);
    }
  };

  return (
    <div ref={containerRef} className="relative w-full" data-testid={testId}>
      <Input
        label={label}
        size={size}
        value={inputValue}
        placeholder={placeholder}
        disabled={disabled || loading}
        icon="search"
        role="combobox"
        aria-label={label}
        aria-expanded={open}
        aria-autocomplete="list"
        aria-controls={testId ? `${testId}-list` : undefined}
        onChange={(event) => {
          setSearch(event.currentTarget.value);
          setScrollTop(0);
          setHighlight(0);
          setOpen(true);
        }}
        onFocus={openDropdown}
        onClick={openDropdown}
        onKeyDown={onKeyDown}
      />
      {open ? (
        <div
          className="absolute z-50 mt-1 w-full overflow-hidden rounded-lg border border-primary/30 bg-ground/80 backdrop-blur-[10px]"
          role="listbox"
        >
          <div
            ref={listRef}
            id={testId ? `${testId}-list` : undefined}
            className="overflow-y-auto"
            style={{ height: viewportHeight }}
            onScroll={(event) => setScrollTop(event.currentTarget.scrollTop)}
            data-testid={testId ? `${testId}-list` : undefined}
          >
            <div
              style={{
                height: windowRange.totalHeight,
                position: "relative",
              }}
            >
              <div
                style={{
                  position: "absolute",
                  top: windowRange.offsetY,
                  left: 0,
                  right: 0,
                }}
              >
                {showEmptyAction ? (
                  <button
                    type="button"
                    role="option"
                    aria-selected={highlight === 0}
                    data-testid={testId ? `${testId}-empty-action` : undefined}
                    className={`flex w-full cursor-pointer items-center px-1.5 py-2 text-left font-sans text-[12px] ${
                      highlight === 0
                        ? "bg-primary/15 text-foreground"
                        : "text-foreground hover:bg-white/[.04]"
                    }`}
                    style={{ height: ITEM_HEIGHT_PX }}
                    onMouseEnter={() => setHighlight(0)}
                    onClick={() => selectValue(EMPTY_ACTION_VALUE)}
                  >
                    {emptyAction?.label}
                  </button>
                ) : (
                  visibleItems.map((item, offset) => {
                    const index = windowRange.start + offset;
                    return (
                      <button
                        type="button"
                        role="option"
                        key={item.value}
                        aria-selected={item.value === value}
                        className={`flex w-full cursor-pointer items-center truncate px-1.5 py-2 text-left font-sans text-[12px] ${
                          index === highlight
                            ? "bg-primary/15 text-foreground"
                            : "text-foreground hover:bg-white/[.04]"
                        }`}
                        style={{ height: ITEM_HEIGHT_PX }}
                        onMouseEnter={() => setHighlight(index)}
                        onClick={() => selectValue(item.value)}
                      >
                        {renderOption
                          ? renderOption(item, {
                              highlighted: index === highlight,
                              selected: item.value === value,
                            })
                          : item.label}
                      </button>
                    );
                  })
                )}
              </div>
            </div>
          </div>
        </div>
      ) : null}
    </div>
  );
}
