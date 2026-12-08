const HAS_TIMEZONE_SUFFIX = /[zZ]|[+-]\d{2}:?\d{2}$/;

export function parseServerDateTime(iso: string): Date {
  const normalized = HAS_TIMEZONE_SUFFIX.test(iso) ? iso : `${iso}Z`;
  return new Date(normalized);
}

export type FormatDateTimeOptions = {
  locale?: string;
  timeZone?: string;
};

export function formatDateTime(
  iso?: string | null,
  options?: FormatDateTimeOptions,
): string {
  if (!iso) return "-";
  const date = parseServerDateTime(iso);
  if (Number.isNaN(date.getTime())) return iso;
  const locale =
    options?.locale ??
    (typeof navigator !== "undefined" ? navigator.language : "es");
  return new Intl.DateTimeFormat(locale, {
    day: "2-digit",
    month: "short",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
    ...(options?.timeZone ? { timeZone: options.timeZone } : {}),
  }).format(date);
}

export function serverDateTimeValue(iso?: string | null): number {
  if (!iso) return 0;
  const value = parseServerDateTime(iso).getTime();
  return Number.isNaN(value) ? 0 : value;
}

export const formatDate = (dateString: string) => {
  const date = parseServerDateTime(dateString);
  return date.toLocaleDateString("es-ES", {
    day: "2-digit",
    month: "2-digit",
    year: "numeric",
  });
};
