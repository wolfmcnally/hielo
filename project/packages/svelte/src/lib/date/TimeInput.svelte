<!--
  A time labelled and described by its FormField. The clock can display 12-hour or 24-hour time.
  Valid commits and native submission use 24-hour HH:MM. Invalid text stays as typed and is
  reported as null for the application to explain.
-->
<script lang="ts">
  import { useHieloLocale } from '../locale/context.svelte.js';
  import ParsedInput from './ParsedInput.svelte';
  import { narrowFullWidthAscii, parseTime } from './date.js';

  let {
    value = $bindable(''),
    name,
    disabled = false,
    readonly = false,
    format = '24-hour',
    acceptAmPm = false,
    autocomplete,
    onchange,
  }: {
    /** Bindable: the field's text, `HH:MM` once a valid time is committed. */
    value?: string | undefined;
    name?: string | undefined;
    disabled?: boolean | undefined;
    readonly?: boolean | undefined;
    /** Display as a 24-hour clock or a 12-hour clock with the locale's day period. */
    format?: '12-hour' | '24-hour' | undefined;
    /** Also accept typed day periods in 24-hour display. Always enabled in 12-hour display. */
    acceptAmPm?: boolean | undefined;
    /** Whether to request native browser autocomplete. Off by default. */
    autocomplete?: 'on' | 'off' | undefined;
    /** On commit: the time as `HH:MM`, '' when empty, or null when it is not a valid time. */
    onchange?: ((time: string | null) => void) | undefined;
  } = $props();

  const locale = useHieloLocale();
  const dayPeriods = $derived(getDayPeriods(locale.locale));

  function getDayPeriods(language: string) {
    let formatter: Intl.DateTimeFormat;
    try {
      if (Intl.DateTimeFormat.supportedLocalesOf(language).length === 0) return [];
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
    if (!morning || !afternoon || morning.marker === afternoon.marker) return [];
    return [morning, afternoon];
  }

  function format12Hour(time: string): string {
    const hour = Number(time.slice(0, 2));
    const pm = hour >= 12;
    const clock = `${hour % 12 || 12}:${time.slice(3)}`;
    const period = dayPeriods[pm ? 1 : 0];
    const marker = period?.marker ?? (pm ? 'PM' : 'AM');
    return period?.prefix ? `${marker}${clock}` : `${clock} ${marker}`;
  }

  function display(text: string): string {
    return parseTime(text) === text ? format12Hour(text) : text;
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
  function parse(text: string): string | null {
    const time = parseTime(narrowClock(text));
    if (time !== null || (!acceptAmPm && format !== '12-hour')) return time;

    const draft = text.trim();
    const english = /[ \t]?([ap])m$/i.exec(draft);
    if (english) {
      const parsed = parse12Hour(draft.slice(0, english.index), english[1]?.toLowerCase() === 'p');
      if (parsed !== null) return parsed;
    }

    // Some Intl implementations use a narrow no-break space in parts, but a space in format().
    const localized = draft.replaceAll('\u202f', ' ');
    for (const { marker, prefix, pm } of dayPeriods) {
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
</script>

<ParsedInput
  bind:value
  {parse}
  display={format === '12-hour' ? display : undefined}
  placeholder={format === '12-hour' ? format12Hour('13:05') : locale.messages.dates.timeFormat}
  {name}
  {disabled}
  {readonly}
  {autocomplete}
  {onchange}
/>
