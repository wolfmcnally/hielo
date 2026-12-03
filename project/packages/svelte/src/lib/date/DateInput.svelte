<!--
  A date or month labelled and described by its FormField. Display can be ISO, slashed, or
  localized. Valid commits and native form submissions use ISO; invalid drafts remain visible.
-->
<script lang="ts">
  import { useHieloLocale } from '../locale/context.svelte.js';
  import ParsedInput from './ParsedInput.svelte';
  import { formatDateInputDisplay, getLocalizedDateFormatter, parseDateInput } from './date.js';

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
  const editFormat = $derived(format === 'long-localized' ? inputFormat : format);
  const hint = $derived(
    month ? locale.messages.dates.monthFormat : locale.messages.dates.dateFormat,
  );
  const localized = $derived(
    format === 'long-localized' ? getLocalizedDateFormatter(locale.locale, month) : undefined,
  );

  const parse = (text: string): string | null =>
    parseDateInput(text, { monthOnly: month, editFormat, localized });

  const display = (text: string, editing: boolean): string =>
    formatDateInputDisplay(text, editing, { monthOnly: month, editFormat, localized });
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
