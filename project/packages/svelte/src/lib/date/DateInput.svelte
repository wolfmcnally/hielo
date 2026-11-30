<!--
  A date or month labelled and described by its FormField. Display can be ISO, slashed, or
  localized. Valid commits and native form submissions use ISO; invalid drafts remain visible.
-->
<script lang="ts">
  import { useHieloLocale } from '../locale/context.svelte.js';
  import ParsedInput from './ParsedInput.svelte';
  import { GREGORIAN_UTC, narrowFullWidthAscii, parseDate, parseMonth } from './date.js';

  let {
    value = $bindable(''),
    granularity = 'day',
    format = 'iso',
    inputFormat = 'iso',
    name,
    placeholder,
    disabled = false,
    readonly = false,
    onchange,
  }: {
    /** Bindable: the field's text, an ISO date (or month) once a real one is committed. */
    value?: string | undefined;
    /** Whether the field accepts a day or a month without a day. */
    granularity?: 'day' | 'month' | undefined;
    /** The display format. Long dates use the nearest HieloLocale. */
    format?: 'iso' | 'slashed' | 'long-localized' | undefined;
    /** The editable numeric format when displaying a long localized date. */
    inputFormat?: 'iso' | 'slashed' | undefined;
    name?: string | undefined;
    /** Placeholder shown when empty. Defaults to the locale's date (or month) format. */
    placeholder?: string | undefined;
    disabled?: boolean | undefined;
    readonly?: boolean | undefined;
    /** On commit: the ISO date or month, '' when empty, or null when the text is not one. */
    onchange?: ((date: string | null) => void) | undefined;
  } = $props();

  const locale = useHieloLocale();
  const month = $derived(granularity === 'month');
  const parseIso = $derived(month ? parseMonth : parseDate);
  const editFormat = $derived(format === 'long-localized' ? inputFormat : format);
  const hint = $derived(
    month ? locale.messages.dates.monthFormat : locale.messages.dates.dateFormat,
  );
  const localized = $derived(
    format === 'long-localized' ? localizedDate(locale.locale, month) : undefined,
  );

  function localizedDate(language: string, monthOnly: boolean) {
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

    return {
      format: (iso: string) =>
        formatter.format(new Date(`${monthOnly ? `${iso}-01` : iso}T00:00:00Z`)),
      parse: (text: string) => {
        const parts = grammar.exec(normalize(text).trim())?.groups;
        if (!parts?.year || !parts.month) return null;
        const monthNumber = monthNumbers.get(parts.month);
        if (monthNumber === undefined) return null;
        const yearMonth = `${parts.year.padStart(4, '0')}-${monthNumber}`;
        return monthOnly ? parseMonth(yearMonth) : parseDate(`${yearMonth}-${parts.day}`);
      },
    };
  }

  function parse(text: string): string | null {
    const normalized = text.replace(/[０-９－／]/gu, narrowFullWidthAscii);
    const iso = parseIso(normalized);
    if (iso !== null) return iso;
    if (editFormat === 'slashed' && !normalized.includes('-')) {
      const slashed = parseIso(normalized.replaceAll('/', '-'));
      if (slashed !== null) return slashed;
    }
    return localized?.parse(normalized) ?? null;
  }

  function display(text: string, editing: boolean): string {
    if (parseIso(text) !== text) return text;
    if (localized && !editing) return localized.format(text);
    return editFormat === 'slashed' ? text.replaceAll('-', '/') : text;
  }
</script>

<ParsedInput
  bind:value
  {parse}
  display={format === 'iso' ? undefined : display}
  placeholder={placeholder ?? (editFormat === 'slashed' ? hint.replaceAll('-', '/') : hint)}
  {name}
  {disabled}
  {readonly}
  {onchange}
/>
