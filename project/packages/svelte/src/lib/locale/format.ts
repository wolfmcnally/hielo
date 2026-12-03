// Locale formatting for what Hielo renders: numbers and dates through `Intl`, for one locale.
// Dates are shown in UTC, so a server render, its hydration and every screenshot agree.

export interface Formatters {
  readonly locale: string;
  /** A number with the locale's digits and grouping, keeping its fractional digits. */
  number(value: number): string;
  /** A fraction (0.425) as a percentage in the locale's own pattern, to two decimals: "42.5%", "%42,5". */
  percent(fraction: number): string;
  /** A date and time in UTC; an invalid date is the empty string, as a missing value. */
  date(value: Date): string;
  /** A size in bytes in decimal units, as file managers show it: "1.5 kB", "12,3 MB". */
  fileSize(bytes: number): string;
  /** A cell value's default text: numbers and dates formatted, anything else as text. */
  value(raw: unknown): string;
}

const SIZE_UNITS = ['byte', 'kilobyte', 'megabyte', 'gigabyte', 'terabyte'] as const;
const MAX_CACHED_LOCALES = 32;

const cache = new Map<string, Formatters>();

export function createFormatters(locale: string): Formatters {
  const cached = cache.get(locale);
  if (cached !== undefined) {
    return cached;
  }
  let numbers: Intl.NumberFormat | undefined;
  let percents: Intl.NumberFormat | undefined;
  let dates: Intl.DateTimeFormat | undefined;
  const sizes: (Intl.NumberFormat | undefined)[] = Array.from({ length: SIZE_UNITS.length });

  const number = (value: number) => {
    if (!Number.isFinite(value)) {
      return String(value);
    }
    numbers ??= new Intl.NumberFormat(locale, { maximumFractionDigits: 20 });
    return numbers.format(value);
  };
  const date = (value: Date) => {
    if (Number.isNaN(value.getTime())) {
      return '';
    }
    dates ??= new Intl.DateTimeFormat(locale, {
      dateStyle: 'medium',
      timeStyle: 'short',
      timeZone: 'UTC',
    });
    return dates.format(value);
  };
  const formatters: Formatters = {
    locale,
    number,
    percent: (fraction) => {
      percents ??= new Intl.NumberFormat(locale, { style: 'percent', maximumFractionDigits: 2 });
      return percents.format(fraction);
    },
    date,
    fileSize: (bytes) => {
      const power = Math.min(
        SIZE_UNITS.length - 1,
        Math.max(0, Math.floor(Math.log10(Math.max(bytes, 1)) / 3)),
      );
      const formatter = (sizes[power] ??= new Intl.NumberFormat(locale, {
        style: 'unit',
        unit: SIZE_UNITS[power]!,
        unitDisplay: 'short',
        maximumFractionDigits: 1,
      }));
      return formatter.format(bytes / 1000 ** power);
    },
    value: (raw) =>
      raw === null || raw === undefined
        ? ''
        : typeof raw === 'number'
          ? number(raw)
          : raw instanceof Date
            ? date(raw)
            : String(raw),
  };
  if (cache.size >= MAX_CACHED_LOCALES) {
    const oldest = cache.keys().next().value;
    if (oldest !== undefined) {
      cache.delete(oldest);
    }
  }
  cache.set(locale, formatters);
  return formatters;
}

/** The locale when an application supplies none: fixed, never the runtime's, for SSR. */
export const DEFAULT_LOCALE = 'en-US';
