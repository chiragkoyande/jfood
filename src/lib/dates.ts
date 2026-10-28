import {
  addDays,
  endOfMonth,
  endOfWeek,
  format,
  isValid,
  parseISO,
  startOfMonth,
  startOfWeek,
} from "date-fns";
import type { DateRange, RangeKey } from "@/types";

const DATE_FORMAT = "yyyy-MM-dd";

/** Business dates belong to the India timezone regardless of server region. */
export function todayISO(): string {
  // Build the ISO date from parts instead of relying on the "en-CA" locale
  // output. Small-ICU Node builds fall back to "en-US" and return M/D/YYYY,
  // which then fails parseISO downstream.
  const parts = new Intl.DateTimeFormat("en-GB", {
    timeZone: "Asia/Kolkata",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).formatToParts(new Date());

  const part = (type: "year" | "month" | "day") =>
    parts.find((item) => item.type === type)?.value ?? "";

  const year = part("year");
  const month = part("month");
  const day = part("day");

  if (year.length === 4 && month.length === 2 && day.length === 2) {
    return `${year}-${month}-${day}`;
  }

  // Last-resort deterministic fallback in IST.
  return new Date(Date.now() + 5.5 * 60 * 60 * 1000).toISOString().slice(0, 10);
}

export function isValidDateString(value: string | null | undefined): value is string {
  if (!value || !/^\d{4}-\d{2}-\d{2}$/.test(value)) return false;
  return isValid(parseISO(value));
}

export function toDate(value: string): Date {
  return parseISO(value);
}

export function formatDate(
  value: string | Date | null | undefined,
  fallback = "—",
): string {
  if (!value) return fallback;
  const date = typeof value === "string" ? parseISO(value.slice(0, 10)) : value;
  if (!isValid(date)) return fallback;
  return format(date, "dd MMM yyyy");
}

export function addDaysISO(value: string, days: number): string {
  return format(addDays(parseISO(value), days), DATE_FORMAT);
}

export function formatDateShort(
  value: string | Date | null | undefined,
  fallback = "—",
): string {
  if (!value) return fallback;
  const date = typeof value === "string" ? parseISO(value.slice(0, 10)) : value;
  if (!isValid(date)) return fallback;
  return format(date, "dd MMM");
}

export function formatWeekday(
  value: string | Date | null | undefined,
  fallback = "—",
): string {
  if (!value) return fallback;
  const date = typeof value === "string" ? parseISO(value.slice(0, 10)) : value;
  if (!isValid(date)) return fallback;
  return format(date, "EEEE");
}

export function formatDateTime(value: string | null | undefined): string {
  if (!value) return "—";
  const date = new Date(value);
  if (!isValid(date)) return "—";
  return new Intl.DateTimeFormat("en-IN", {
    day: "2-digit",
    month: "short",
    year: "numeric",
    hour: "numeric",
    minute: "2-digit",
  }).format(date);
}

export function formatInputDate(value: string | null | undefined): string {
  return value ? value.slice(0, 10) : "";
}

export function todayLong(): string {
  return new Intl.DateTimeFormat("en-IN", {
    weekday: "long",
    day: "numeric",
    month: "long",
    year: "numeric",
    timeZone: "Asia/Kolkata",
  }).format(new Date());
}

export function resolveDateRange(
  params: Record<string, string | string[] | undefined>,
  defaultKey: RangeKey = "month",
): DateRange {
  const rangeParam = first(params.range);
  const allowed: RangeKey[] = ["today", "week", "month", "custom", "all"];
  const key = allowed.includes(rangeParam as RangeKey)
    ? (rangeParam as RangeKey)
    : defaultKey;

  const today = todayISO();
  const todayDate = parseISO(today);

  if (key === "all") {
    return { key, from: null, to: null, label: "All time" };
  }

  if (key === "custom") {
    const from = first(params.from);
    const to = first(params.to);
    if (isValidDateString(from) && isValidDateString(to) && from <= to) {
      return {
        key,
        from,
        to,
        label: `${formatDate(from)} – ${formatDate(to)}`,
      };
    }
    return dateRangeForKey("month", todayDate);
  }

  return dateRangeForKey(key, todayDate);
}

function dateRangeForKey(key: RangeKey, todayDate: Date): DateRange {
  if (key === "today") {
    const value = format(todayDate, DATE_FORMAT);
    return { key, from: value, to: value, label: "Today" };
  }

  if (key === "week") {
    const from = startOfWeek(todayDate, { weekStartsOn: 1 });
    const to = endOfWeek(todayDate, { weekStartsOn: 1 });
    return {
      key,
      from: format(from, DATE_FORMAT),
      to: format(to, DATE_FORMAT),
      label: "This week",
    };
  }

  const from = startOfMonth(todayDate);
  const to = endOfMonth(todayDate);
  return {
    key: "month",
    from: format(from, DATE_FORMAT),
    to: format(to, DATE_FORMAT),
    label: "This month",
  };
}

export function first(
  value: string | string[] | undefined,
): string | undefined {
  return Array.isArray(value) ? value[0] : value;
}

export function dateInputBounds(): { min: string } {
  return { min: "2000-01-01" };
}

export function deliveryLabel(
  deliveryDate: string,
  status: string,
): { text: string; tone: "muted" | "urgent" | "today" | "late" } {
  if (status === "delivered" || status === "cancelled") {
    return { text: formatDate(deliveryDate), tone: "muted" };
  }
  const today = todayISO();
  if (deliveryDate === today) return { text: "Due today", tone: "today" };
  if (deliveryDate < today) return { text: "Overdue", tone: "late" };
  if (deliveryDate <= format(addDays(parseISO(today), 2), DATE_FORMAT)) {
    return { text: formatDate(deliveryDate), tone: "urgent" };
  }
  return { text: formatDate(deliveryDate), tone: "muted" };
}

export function dateRangeParamString(range: DateRange): string {
  const search = new URLSearchParams();
  search.set("range", range.key);
  if (range.key === "custom" && range.from && range.to) {
    search.set("from", range.from);
    search.set("to", range.to);
  }
  return search.toString();
}
