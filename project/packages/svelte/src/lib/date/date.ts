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

const MAX_DATE_FORMAT_CACHE = 32;
const dateFormatCache = new Map<string, Intl.DateTimeFormat>();

function cachedSet<K, V>(map: Map<K, V>, key: K, value: V): V {
  if (map.size >= MAX_DATE_FORMAT_CACHE) {
    const oldest = map.keys().next().value;
    if (oldest !== undefined) {
      map.delete(oldest);
    }
  }
  map.set(key, value);
  return value;
}

/** A plain date in the locale's words, `style` as Intl's dateStyle. */
export function formatDate(locale: string, date: string, style: 'full' | 'medium'): string {
  const key = `${locale}\0${style}`;
  let formatter = dateFormatCache.get(key);
  if (formatter === undefined) {
    formatter = cachedSet(
      dateFormatCache,
      key,
      new Intl.DateTimeFormat(locale, { dateStyle: style, ...GREGORIAN_UTC }),
    );
  }
  return formatter.format(utc(date));
}

export interface LocalizedDateFormatter {
  readonly format: (iso: string) => string;
  readonly parse: (text: string) => string | null;
}

const localizedDateCache = new Map<string, LocalizedDateFormatter>();

/** Locale-driven long date or month formatter & parser (cached per locale and granularity). */
export function getLocalizedDateFormatter(
  language: string,
  monthOnly: boolean,
): LocalizedDateFormatter {
  const key = `${language}\0${monthOnly ? 'month' : 'day'}`;
  const cached = localizedDateCache.get(key);
  if (cached !== undefined) {
    return cached;
  }
  const formatter = new Intl.DateTimeFormat(language, {
    ...GREGORIAN_UTC,
    year: 'numeric',
    month: 'long',
    day: monthOnly ? undefined : 'numeric',
  });
  const numbers = new Intl.NumberFormat(language, {
    numberingSystem: formatter.resolvedOptions().numberingSystem,
    useGrouping: false,
  });
  const digits = Array.from({ length: 10 }, (_, digit) => numbers.format(digit));

  function normalize(text: string) {
    let normalized = text.replace(/\p{Bidi_Control}/gu, '').replace(/\s+/gu, ' ');
    for (const [digit, localizedDigit] of digits.entries()) {
      normalized = normalized.replaceAll(localizedDigit, String(digit));
    }
    return normalized.toLocaleLowerCase(language);
  }

  // Use the formatter's date order, literals, digits and month names as the input grammar.
  const escape = (text: string) => text.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
  const sample = (monthIndex: number) =>
    formatter.formatToParts(new Date(Date.UTC(2006, monthIndex, 23)));
  const months = Array.from({ length: 12 }, (_, index) =>
    normalize(sample(index).find(({ type }) => type === 'month')!.value),
  );
  const monthNumbers = new Map(months.map((name, index) => [name, String(index + 1)]));
  const monthPattern = months.map(escape).join('|');
  const pattern = sample(0)
    .map(({ type, value: part }) => {
      if (type === 'year') return '(?<year>[0-9]{1,4})';
      if (type === 'month') return `(?<month>${monthPattern})`;
      if (type === 'day') return '(?<day>[0-9]{1,2})';
      return escape(normalize(part));
    })
    .join('');
  const grammar = new RegExp(`^${pattern}$`, 'u');

  return cachedSet(localizedDateCache, key, {
    format: (isoText: string) =>
      formatter.format(new Date(`${monthOnly ? `${isoText}-01` : isoText}T00:00:00Z`)),
    parse: (text: string) => {
      const parts = grammar.exec(normalize(text).trim())?.groups;
      if (!parts?.year || !parts.month) return null;
      const monthNumber = monthNumbers.get(parts.month);
      if (monthNumber === undefined) return null;
      const yearMonth = `${parts.year.padStart(4, '0')}-${monthNumber}`;
      return monthOnly ? parseMonth(yearMonth) : parseDate(`${yearMonth}-${parts.day}`);
    },
  });
}

/** Parses user text for DateInput (ISO, optional slashed, full-width ASCII, and optional localized). */
export function parseDateInput(
  text: string,
  options: {
    readonly monthOnly: boolean;
    readonly editFormat: 'iso' | 'slashed';
    readonly localized?: LocalizedDateFormatter | undefined;
  },
): string | null {
  const parseIso = options.monthOnly ? parseMonth : parseDate;
  const normalized = text.replace(/[０-９－／]/gu, narrowFullWidthAscii);
  const isoText = parseIso(normalized);
  if (isoText !== null) return isoText;
  if (options.editFormat === 'slashed' && !normalized.includes('-')) {
    const slashed = parseIso(normalized.replaceAll('/', '-'));
    if (slashed !== null) return slashed;
  }
  return options.localized?.parse(normalized) ?? null;
}

/** Formats a committed ISO date or month for display in DateInput, leaving invalid drafts untouched. */
export function formatDateInputDisplay(
  text: string,
  editing: boolean,
  options: {
    readonly monthOnly: boolean;
    readonly editFormat: 'iso' | 'slashed';
    readonly localized?: LocalizedDateFormatter | undefined;
  },
): string {
  const parseIso = options.monthOnly ? parseMonth : parseDate;
  if (parseIso(text) !== text) return text;
  if (options.localized && !editing) return options.localized.format(text);
  return options.editFormat === 'slashed' ? text.replaceAll('-', '/') : text;
}

export interface DayPeriodMarker {
  readonly marker: string;
  readonly prefix: boolean;
  readonly pm: boolean;
}

const dayPeriodsCache = new Map<string, readonly DayPeriodMarker[]>();

/** The locale's 12-hour AM/PM day-period markers and whether they prefix or suffix the clock. */
export function getDayPeriods(language: string): readonly DayPeriodMarker[] {
  const cached = dayPeriodsCache.get(language);
  if (cached !== undefined) {
    return cached;
  }
  let formatter: Intl.DateTimeFormat;
  try {
    if (Intl.DateTimeFormat.supportedLocalesOf(language).length === 0) {
      return cachedSet(dayPeriodsCache, language, []);
    }
    formatter = new Intl.DateTimeFormat(language, {
      hour: 'numeric',
      minute: '2-digit',
      hour12: true,
      numberingSystem: 'latn',
      timeZone: 'UTC',
    });
  } catch (error) {
    if (error instanceof RangeError) return [];
    throw error;
  }

  const [morning, afternoon] = [false, true].map((pm) => {
    const parts = formatter.formatToParts(new Date(Date.UTC(2000, 0, 1, pm ? 13 : 1, 5)));
    const position = parts.findIndex(({ type }) => type === 'dayPeriod');
    const marker = parts[position]?.value.trim().replaceAll('\u202f', ' ');
    const prefix = position < parts.findIndex(({ type }) => type === 'hour');
    const suffix = position > parts.findIndex(({ type }) => type === 'minute');
    if (!marker || (!prefix && !suffix)) return undefined;
    return { marker, prefix, pm };
  });
  const result =
    !morning || !afternoon || morning.marker === afternoon.marker ? [] : [morning, afternoon];
  return cachedSet(dayPeriodsCache, language, result);
}

/** Formats 24-hour `HH:MM` as a 12-hour clock using the locale's day periods. */
export function format12HourTime(time: string, dayPeriods: readonly DayPeriodMarker[]): string {
  const hour = Number(time.slice(0, 2));
  const pm = hour >= 12;
  const clock = `${hour % 12 || 12}:${time.slice(3)}`;
  const period = dayPeriods[pm ? 1 : 0];
  const marker = period?.marker ?? (pm ? 'PM' : 'AM');
  return period?.prefix ? `${marker}${clock}` : `${clock} ${marker}`;
}

function narrowClock(clock: string): string {
  return clock.replace(/[０-９：]/gu, narrowFullWidthAscii);
}

function parse12Hour(clock: string, pm: boolean): string | null {
  const match = /^(\d{1,2}):(\d{2})$/.exec(narrowClock(clock));
  if (!match) return null;
  const [, hours, minutes] = match;
  const hour = Number(hours);
  if (hour < 1 || hour > 12) return null;
  const hour24 = (hour % 12) + (pm ? 12 : 0);
  return parseTime(`${hour24}:${minutes}`);
}

/** Parses user text for TimeInput (24-hour, full-width ASCII, optional English or localized 12-hour). */
export function parseTimeInput(
  text: string,
  options: {
    readonly acceptDayPeriods: boolean;
    readonly dayPeriods: readonly DayPeriodMarker[];
  },
): string | null {
  const time = parseTime(narrowClock(text));
  if (time !== null || !options.acceptDayPeriods) return time;

  const draft = text.trim();
  const english = /[ \t]?([ap])m$/i.exec(draft);
  if (english) {
    const parsed = parse12Hour(draft.slice(0, english.index), english[1]?.toLowerCase() === 'p');
    if (parsed !== null) return parsed;
  }

  // Some Intl implementations use a narrow no-break space in parts, but a space in format().
  const localized = draft.replaceAll('\u202f', ' ');
  for (const { marker, prefix, pm } of options.dayPeriods) {
    // ASCII AM/PM suffixes follow the English grammar, including its spacing.
    if (!prefix && /^[ap]m$/i.test(marker)) continue;
    let clock: string;
    if (prefix && localized.startsWith(marker)) {
      clock = localized.slice(marker.length).replace(/^[ \t]/, '');
    } else if (!prefix && localized.endsWith(marker)) {
      clock = localized.slice(0, -marker.length).replace(/[ \t]$/, '');
    } else {
      continue;
    }
    const parsed = parse12Hour(clock, pm);
    if (parsed !== null) return parsed;
  }
  return null;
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
