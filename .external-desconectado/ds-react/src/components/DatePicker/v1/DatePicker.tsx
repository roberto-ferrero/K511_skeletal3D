import { UnstyledButton } from "@mantine/core";
import { Icon } from "@tmog/icons";
import { useEffect, useMemo, useRef, useState, type ReactNode } from "react";
import { ActionIcon } from "../../ActionIcon";
import { FieldLabel } from "../../FieldLabel";
import { Link } from "../../Link";
import styles from "./DatePicker.module.css";

export type DatePickerVariant = "default" | "danger" | "positive";
export type DatePickerSize = "xs" | "sm" | "md" | "lg";

export type DatePickerProps = {
  value?: string | null;
  onChange?: (value: string | null) => void;
  label?: ReactNode;
  placeholder?: string;
  variant?: DatePickerVariant;
  size?: DatePickerSize;
  error?: ReactNode;
  disabled?: boolean;
  hideLabel?: boolean;
  locale?: string;
  todayLabel?: string;
  clearLabel?: string;
  className?: string;
};

const WEEKDAY_MONDAY_FIRST = [1, 2, 3, 4, 5, 6, 0] as const;

const DatePickerStyles = {
  root: "flex flex-col gap-xxs group",
  wrapperBase:
    "flex items-center gap-xs rounded-lg order-2 my-0 border bg-ground/80 backdrop-blur-[10px]",
  trigger:
    "flex flex-1 min-w-0 items-center border-0 bg-transparent p-0 font-sans not-italic text-foreground disabled:opacity-100",
  placeholder: "text-primary/40",
  icon: "text-primary/40",
  error: "font-sans text-sm text-danger order-4",
  dropdown:
    "absolute left-0 top-[calc(100%+4px)] z-10 box-border rounded-lg border border-primary/30 bg-ground/80 p-sm backdrop-blur-[10px]",
  month: "font-mono text-xs uppercase tracking-widest text-foreground",
  weekday:
    "text-center font-mono text-2xs uppercase tracking-widest text-foreground/50",
  day: "grid size-8 place-items-center rounded-md font-sans text-sm text-foreground",
  dayMuted: "text-foreground/40",
  daySelected: "bg-primary text-primary-fg font-extrabold",
  dayToday: "shadow-[inset_0_0_0_1px_var(--color-primary)]",
  footer: "mt-xs flex items-center justify-between",
  sizes: {
    xs: {
      label: "text-xs pb-xxs",
      trigger: "text-sm leading-md",
      wrapper: "px-xs py-xxs",
      icon: "w-4 h-4",
    },
    sm: {
      label: "text-xs pb-xxs",
      trigger: "text-sm leading-lg",
      wrapper: "px-sm py-xxs",
      icon: "w-4 h-4",
    },
    md: {
      label: "text-sm pb-xxs",
      trigger: "text-sm leading-xl",
      wrapper: "px-sm py-xs",
      icon: "w-5 h-5",
    },
    lg: {
      label: "text-sm pb-xs",
      trigger: "text-md leading-xl",
      wrapper: "px-md py-sm",
      icon: "w-5 h-5",
    },
  },
  colors: {
    default: "border-primary/30 focus-within:border-primary",
    danger: "border-danger/75 shadow-glow-danger",
    positive: "border-positive/70 focus-within:border-positive",
  },
};

export function parseIsoDate(value: string | null | undefined): Date | null {
  if (!value) return null;
  const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(value);
  if (!match) return null;
  const year = Number(match[1]);
  const month = Number(match[2]) - 1;
  const day = Number(match[3]);
  const date = new Date(Date.UTC(year, month, day));
  if (
    date.getUTCFullYear() !== year ||
    date.getUTCMonth() !== month ||
    date.getUTCDate() !== day
  ) {
    return null;
  }
  return date;
}

export function toIsoDate(date: Date): string {
  const year = date.getUTCFullYear();
  const month = String(date.getUTCMonth() + 1).padStart(2, "0");
  const day = String(date.getUTCDate()).padStart(2, "0");
  return `${year}-${month}-${day}`;
}

export function utcToday(): Date {
  const now = new Date();
  return new Date(Date.UTC(now.getFullYear(), now.getMonth(), now.getDate()));
}

function startOfCalendar(year: number, month: number): Date {
  const first = new Date(Date.UTC(year, month, 1));
  const mondayOffset = (first.getUTCDay() + 6) % 7;
  return new Date(Date.UTC(year, month, 1 - mondayOffset));
}

export function calendarDays(year: number, month: number) {
  const start = startOfCalendar(year, month);
  return Array.from({ length: 42 }, (_, index) => {
    const date = new Date(start);
    date.setUTCDate(start.getUTCDate() + index);
    return {
      iso: toIsoDate(date),
      day: date.getUTCDate(),
      inMonth: date.getUTCMonth() === month,
    };
  });
}

function weekdayLabels(locale: string) {
  const formatter = new Intl.DateTimeFormat(locale, { weekday: "short" });
  return WEEKDAY_MONDAY_FIRST.map((weekday) =>
    formatter.format(new Date(Date.UTC(2024, 0, weekday === 0 ? 7 : weekday))),
  );
}

export function DatePicker({
  value = null,
  onChange,
  label,
  placeholder,
  variant = "default",
  size = "md",
  error,
  disabled = false,
  hideLabel = false,
  locale = "en",
  todayLabel = "Today",
  clearLabel = "Clear",
  className,
}: DatePickerProps) {
  const selected = parseIsoDate(value);
  const today = utcToday();
  const initialCursor = selected ?? today;
  const [opened, setOpened] = useState(false);
  const rootRef = useRef<HTMLDivElement>(null);
  const [cursor, setCursor] = useState({
    year: initialCursor.getUTCFullYear(),
    month: initialCursor.getUTCMonth(),
  });

  const activeVariant = error ? "danger" : variant;
  const days = useMemo(
    () => calendarDays(cursor.year, cursor.month),
    [cursor.year, cursor.month],
  );
  const weekdays = useMemo(() => weekdayLabels(locale), [locale]);
  const monthLabel = new Intl.DateTimeFormat(locale, {
    month: "long",
    year: "numeric",
    timeZone: "UTC",
  }).format(new Date(Date.UTC(cursor.year, cursor.month, 1)));
  const displayValue = selected
    ? new Intl.DateTimeFormat(locale, {
        day: "2-digit",
        month: "short",
        year: "numeric",
        timeZone: "UTC",
      }).format(selected)
    : "";

  const shiftMonth = (delta: number) => {
    const next = new Date(Date.UTC(cursor.year, cursor.month + delta, 1));
    setCursor({ year: next.getUTCFullYear(), month: next.getUTCMonth() });
  };

  const pick = (iso: string | null) => {
    onChange?.(iso);
    setOpened(false);
  };

  const openCalendar = (nextOpened: boolean) => {
    if (nextOpened) {
      const next = selected ?? utcToday();
      setCursor({
        year: next.getUTCFullYear(),
        month: next.getUTCMonth(),
      });
    }
    setOpened(nextOpened);
  };

  useEffect(() => {
    if (!opened) return;
    const close = (event: MouseEvent) => {
      if (!rootRef.current?.contains(event.target as Node)) {
        setOpened(false);
      }
    };
    document.addEventListener("mousedown", close);
    return () => document.removeEventListener("mousedown", close);
  }, [opened]);

  return (
    <div
      ref={rootRef}
      className={`${DatePickerStyles.root} ${styles.root} ${activeVariant} ${disabled ? "cursor-not-allowed pointer-events-none" : ""} ${className ?? ""}`.trim()}
      data-tmog-variant={activeVariant}
    >
      {label != null ? (
        <FieldLabel
          as="label"
          className={`${hideLabel ? "sr-only" : DatePickerStyles.sizes[size].label}`}
        >
          {label}
        </FieldLabel>
      ) : null}
      <div className="relative order-2">
        <UnstyledButton
          type="button"
          disabled={disabled}
          aria-haspopup="dialog"
          aria-expanded={opened}
          aria-label={typeof label === "string" ? label : undefined}
          onClick={() => {
            if (disabled) return;
            openCalendar(!opened);
          }}
          className={`${DatePickerStyles.wrapperBase} ${DatePickerStyles.colors[activeVariant]} ${DatePickerStyles.sizes[size].wrapper} w-full`}
        >
          <Icon
            name="calendar"
            className={`${DatePickerStyles.icon} ${DatePickerStyles.sizes[size].icon}`}
          />
          <span
            className={`${DatePickerStyles.trigger} ${DatePickerStyles.sizes[size].trigger} ${displayValue ? "" : DatePickerStyles.placeholder} text-left`}
          >
            {displayValue || placeholder}
          </span>
        </UnstyledButton>
        {opened ? (
          <div
            className={DatePickerStyles.dropdown}
            role="dialog"
            aria-label={typeof label === "string" ? label : todayLabel}
          >
            <div className="mb-xs flex items-center justify-between gap-xs">
              <ActionIcon
                size="sm"
                icon="chevron-left"
                aria-label="Previous month"
                onClick={() => shiftMonth(-1)}
              />
              <p className={DatePickerStyles.month}>{monthLabel}</p>
              <ActionIcon
                size="sm"
                icon="chevron-right"
                aria-label="Next month"
                onClick={() => shiftMonth(1)}
              />
            </div>
            <div className="grid grid-cols-7 gap-xxs">
              {weekdays.map((weekday) => (
                <span key={weekday} className={DatePickerStyles.weekday}>
                  {weekday}
                </span>
              ))}
              {days.map((cell) => {
                const isSelected = cell.iso === value;
                const isToday = cell.iso === toIsoDate(today);
                return (
                  <button
                    key={cell.iso}
                    type="button"
                    onClick={() => pick(cell.iso)}
                    className={[
                      DatePickerStyles.day,
                      cell.inMonth ? "" : DatePickerStyles.dayMuted,
                      isSelected ? DatePickerStyles.daySelected : "",
                      isToday && !isSelected ? DatePickerStyles.dayToday : "",
                    ]
                      .filter(Boolean)
                      .join(" ")}
                  >
                    {cell.day}
                  </button>
                );
              })}
            </div>
            <div className={DatePickerStyles.footer}>
              <Link
                as="button"
                type="button"
                variant="primary"
                onClick={() => {
                  const iso = toIsoDate(utcToday());
                  setCursor({
                    year: utcToday().getUTCFullYear(),
                    month: utcToday().getUTCMonth(),
                  });
                  pick(iso);
                }}
              >
                {todayLabel}
              </Link>
              <Link
                as="button"
                type="button"
                variant="default"
                onClick={() => pick(null)}
              >
                {clearLabel}
              </Link>
            </div>
          </div>
        ) : null}
      </div>
      {error ? <p className={DatePickerStyles.error}>{error}</p> : null}
    </div>
  );
}
