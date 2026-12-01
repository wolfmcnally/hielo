// Plain dates and times as the date controls hold them: a date is the ISO `YYYY-MM-DD`, a time
// `HH:MM` (24-hour). Arithmetic runs on UTC midnights, so no runtime time zone or daylight
// saving shifts a day; a time zone is the application's, named where a range is chosen.

const DAY_MS = 86_400_000;

/** Convert a full-width ASCII character already matched by a date or time field. */
export const narrowFullWidthAscii = (char: string) =>
  String.fromCharCode(char.charCodeAt(0) - 0xfee0);

/** How every date is formatted: the Gregorian calendar the grid is, at UTC midnight. */
export const GREGORIAN_UTC = { calendar: 'gregory', timeZone: 'UTC' } as const;

const pad = (n: number, width = 2) => String(n).padStart(width, '0');
const iso = (d: Date) =>
  `${pad(d.getUTCFullYear(), 4)}-${pad(d.getUTCMonth() + 1)}-${pad(d.getUTCDate())}`;
const utc = (date: string) => new Date(`${date}T00:00:00Z`);
// A UTC midnight; setUTCFullYear keeps years below 100 as written, where Date.UTC reads 99 as 1999.
const ymd = (year: number, monthIndex: number, day: number) => {
  const date = new Date(0);
  date.setUTCFullYear(year, monthIndex, day);
  return date;
};
const daysInMonth = (d: Date) => ymd(d.getUTCFullYear(), d.getUTCMonth() + 1, 0).getUTCDate();

/** The dates the controls hold: four-digit Gregorian years. */
export const FIRST_DATE = '0001-01-01';
export const LAST_DATE = '9999-12-31';

/** A typed date as ISO, or null when it is not a real date: `2026-3-5` is 2026-03-05. */
export function parseDate(text: string): string | null {
  const match = /^(\d{4})-(\d{1,2})-(\d{1,2})$/.exec(text.trim());
  if (!match) {
    return null;
  }
  const [year, month, day] = match.slice(1).map(Number) as [number, number, number];
  const date = ymd(year, month - 1, day);
  // A day past the month's end rolls into the next month; a real date survives the round trip.
  const parsed = date.getUTCMonth() === month - 1 && date.getUTCDate() === day ? iso(date) : null;
  return parsed !== null && parsed >= FIRST_DATE ? parsed : null;
}

/** A typed month as ISO `YYYY-MM`, or null when it is not one: `2026-3` is 2026-03. */
export function parseMonth(text: string): string | null {
  const month = text.trim();
  return /^\d{4}-\d{1,2}$/.test(month) ? (parseDate(`${month}-01`)?.slice(0, 7) ?? null) : null;
}

/** `date` kept within the dates the controls hold. */
export const clampDate = (date: string) =>
  date.length > LAST_DATE.length || date > LAST_DATE
    ? LAST_DATE
    : date < FIRST_DATE
      ? FIRST_DATE
      : date;

/** A typed 24-hour time as `HH:MM`, or null: `9:05` and `09:05` are both 09:05. */
export function parseTime(text: string): string | null {
  const match = /^(\d{1,2}):(\d{2})$/.exec(text.trim());
  if (!match) {
    return null;
  }
  const [hours, minutes] = match.slice(1).map(Number) as [number, number];
  return hours < 24 && minutes < 60 ? `${pad(hours)}:${pad(minutes)}` : null;
}

export function addDays(date: string, days: number): string {
  return iso(new Date(utc(date).getTime() + days * DAY_MS));
}

/** The same day `months` later, or the month's last day when it has fewer: Jan 31 + 1 is Feb 28. */
export function addMonths(date: string, months: number): string {
  const d = utc(date);
  const first = ymd(d.getUTCFullYear(), d.getUTCMonth() + months, 1);
  first.setUTCDate(Math.min(d.getUTCDate(), daysInMonth(first)));
  return iso(first);
}

/** The ISO weekday, 1 (Monday) to 7 (Sunday). */
export function weekday(date: string): number {
  return utc(date).getUTCDay() || 7;
}

/** The first day of `date`'s week, which begins on `firstDay` (1 Monday … 7 Sunday). */
export function startOfWeek(date: string, firstDay: number): string {
  return addDays(date, -((weekday(date) - firstDay + 7) % 7));
}

/** The whole weeks that show `date`'s month, each of seven ISO dates, beginning on `firstDay`. */
export function monthWeeks(date: string, firstDay: number): string[][] {
  const first = `${date.slice(0, 7)}-01`;
  const start = startOfWeek(first, firstDay);
  const lead = (weekday(first) - firstDay + 7) % 7;
  const count = Math.ceil((lead + daysInMonth(utc(first))) / 7);
  return Array.from({ length: count }, (_, week) =>
    Array.from({ length: 7 }, (_, day) => addDays(start, week * 7 + day)),
  );
}

/** Whether `date` is one the controls hold, from 0001-01-01 to 9999-12-31. */
export const inDomain = (date: string) => clampDate(date) === date;

/** An explicit reason wins. An eligibility predicate can also refuse a date without supplying one. */
export function dateUnavailableReason(
  date: string,
  describe: ((date: string) => string | undefined) | undefined,
  isDateEnabled: ((date: string) => boolean) | undefined,
  fallback: string,
): string | undefined {
  return describe?.(date) ?? (isDateEnabled?.(date) === false ? fallback : undefined);
}

/** The relative durations that can be applied: a whole, positive amount. */
export const validDurations = <T extends RelativeDuration>(options: readonly T[]): T[] =>
  options.filter((option) => Number.isInteger(option.amount) && option.amount > 0);

/** The locale's first day of the week where the engine reports it, else Sunday. */
export function firstDayOfWeek(locale: string): number {
  const info = new Intl.Locale(locale) as Intl.Locale & {
    getWeekInfo?: () => { firstDay: number };
    weekInfo?: { firstDay: number };
  };
  return info.getWeekInfo?.().firstDay ?? info.weekInfo?.firstDay ?? 7;
}

/** Today's civil date in `timeZone`, or the runtime's own zone when none is given. */
export function today(timeZone?: string): string {
  const parts = new Intl.DateTimeFormat('en-US', {
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
    calendar: 'gregory',
    timeZone,
  }).formatToParts(new Date());
  const part = (type: string) => parts.find((p) => p.type === type)!.value;
  return `${part('year').padStart(4, '0')}-${part('month')}-${part('day')}`;
}

/** A plain date in the locale's words, `style` as Intl's dateStyle. */
export function formatDate(locale: string, date: string, style: 'full' | 'medium'): string {
  return new Intl.DateTimeFormat(locale, { dateStyle: style, ...GREGORIAN_UTC }).format(utc(date));
}

const BUILT_IN_RELATIVE_UNITS = ['minute', 'hour', 'day', 'week', 'month'] as const;

export function isBuiltInRelativeUnit(
  unit: string,
): unit is (typeof BUILT_IN_RELATIVE_UNITS)[number] {
  return BUILT_IN_RELATIVE_UNITS.some((builtIn) => builtIn === unit);
}

/** A span of time back from now. */
export interface RelativeDuration {
  amount: number;
  /** A built-in or application-defined unit identifier. */
  unit: string;
}

/**
 * A DateRangePicker's value: wall-clock times `YYYY-MM-DDTHH:MM` in the picker's time zone,
 * or the last span of time up to now. An open-ended range has one endpoint set to `''`.
 */
export type DateRange =
  { type: 'absolute'; start: string; end: string } | ({ type: 'relative' } & RelativeDuration);

/** A relative duration's key, as a radio's value: `7-day`. */
export const durationKey = (d: RelativeDuration) => `${d.amount}-${d.unit}`;
