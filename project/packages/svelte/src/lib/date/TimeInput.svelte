<!--
  A time labelled and described by its FormField. The clock can display 12-hour or 24-hour time.
  Valid commits and native submission use 24-hour HH:MM. Invalid text stays as typed and is
  reported as null for the application to explain.
-->
<script lang="ts">
  import { useHieloLocale } from '../locale/context.svelte.js';
  import ParsedInput from './ParsedInput.svelte';
  import { format12HourTime, getDayPeriods, parseTime, parseTimeInput } from './date.js';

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

  const format12Hour = (time: string): string => format12HourTime(time, dayPeriods);

  function display(text: string): string {
    return parseTime(text) === text ? format12Hour(text) : text;
  }

  const parse = (text: string): string | null =>
    parseTimeInput(text, { acceptDayPeriods: acceptAmPm || format === '12-hour', dayPeriods });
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
