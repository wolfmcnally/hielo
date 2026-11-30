<!--
  One date, typed in its DateInput or chosen from a month's calendar beside it, labelled and
  described by its FormField. Opening the calendar focuses the chosen date (else today);
  choosing a day fills the field, reports it and returns focus to the field.
-->
<script lang="ts">
  import { tick, untrack, type ComponentProps } from 'svelte';

  import { useHieloLocale } from '../locale/context.svelte.js';
  import Button from '../primitives/Button.svelte';
  import Popover from '../primitives/Popover.svelte';
  import CalendarGrid from './CalendarGrid.svelte';
  import DateInput from './DateInput.svelte';
  import { dateUnavailableReason, parseDate, today } from './date.js';

  let {
    value = $bindable(''),
    name,
    format,
    inputFormat,
    placeholder,
    disabled = false,
    readonly = false,
    dateDisabledReason,
    isDateEnabled,
    showYearNavigation,
    startOfWeek,
    calendarLabel,
    calendarLabelledBy,
    class: className,
    onchange,
  }: {
    /** Bindable: the field's text, an ISO date once a real date is committed or chosen. */
    value?: string | undefined;
    name?: string | undefined;
    /** The DateInput display format. Long dates use the nearest HieloLocale. */
    format?: ComponentProps<typeof DateInput>['format'];
    /** The DateInput numeric editing format for long localized display. */
    inputFormat?: ComponentProps<typeof DateInput>['inputFormat'];
    /** Placeholder shown when empty. Defaults to the locale's date format. */
    placeholder?: string | undefined;
    disabled?: boolean | undefined;
    readonly?: boolean | undefined;
    startOfWeek?: number | undefined;
    calendarLabel?: string | undefined;
    calendarLabelledBy?: string | undefined;
    /** Return a reason for an unavailable ISO date, or undefined to allow it. */
    dateDisabledReason?: ((date: string) => string | undefined) | undefined;
    /** Return false to make the ISO day unavailable. */
    isDateEnabled?: ((date: string) => boolean) | undefined;
    /** Show previous and next year buttons beside the month buttons. */
    showYearNavigation?: boolean | undefined;
    class?: string | undefined;
    /** On commit or choice: the ISO date, '' when empty, or null for invalid or unavailable text. */
    onchange?: ((date: string | null) => void) | undefined;
  } = $props();

  const locale = useHieloLocale();
  let open = $state(false);
  let root = $state<HTMLElement>();
  let grid = $state<CalendarGrid>();
  // Set as the calendar opens, so a server render shows no calendar and needs no clock.
  let focusDate = $state('');
  let now = $state('');
  const locked = $derived(disabled || readonly);
  const chosen = $derived(parseDate(value) ?? undefined);

  $effect(() => {
    if (locked) {
      open = false;
    } else if (open) {
      now = today();
      focusDate = untrack(() => chosen) ?? now;
      void tick().then(() => grid?.focus());
    }
  });

  function commit(date: string | null) {
    if (!locked) {
      const reason = date
        ? dateUnavailableReason(
            date,
            dateDisabledReason,
            isDateEnabled,
            locale.messages.dates.unavailableDate,
          )
        : undefined;
      onchange?.(reason === undefined ? date : null);
    }
  }

  function choose(date: string) {
    if (locked) return;
    value = date;
    onchange?.(date);
    open = false;
    root?.querySelector('input')?.focus();
  }
</script>

<div bind:this={root} class={['hielo-date-picker', className]}>
  <DateInput
    bind:value
    {name}
    {format}
    {inputFormat}
    {placeholder}
    {disabled}
    {readonly}
    onchange={commit}
  />
  {#if locked}
    <Button disabled>{locale.messages.dates.chooseDate}</Button>
  {:else}
    <Popover
      bind:open
      triggerText={locale.messages.dates.chooseDate}
      header={locale.messages.dates.chooseDate}
    >
      {#if open && focusDate}
        <CalendarGrid
          bind:this={grid}
          bind:focusDate
          start={chosen}
          today={now}
          {startOfWeek}
          ariaLabel={calendarLabel}
          labelledBy={calendarLabelledBy}
          {dateDisabledReason}
          {isDateEnabled}
          {showYearNavigation}
          onselect={choose}
        />
      {/if}
    </Popover>
  {/if}
</div>

<style>
  .hielo-date-picker {
    display: flex;
    align-items: center;
    gap: var(--hielo-space-2);
  }
</style>
