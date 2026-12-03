<!--
  One or two months as grids, beneath DatePicker and DateRangePicker. The calendar is one tab stop,
  on the focused date; the arrow keys move a day or a week, Home and End to the week's ends,
  Page Up and Page Down a month (with Shift, a year), crossing into the next month as they go;
  Enter or Space chooses the date. Internal.
-->
<script lang="ts">
  import { tick } from 'svelte';

  import { useHieloLocale } from '../locale/context.svelte.js';
  import Button from '../primitives/Button.svelte';
  import '../primitives/no-select.css';
  import '../primitives/visually-hidden.css';
  import {
    addDays,
    addMonths,
    clampDate,
    dateUnavailableReason,
    firstDayOfWeek,
    inDomain,
    monthWeeks,
    GREGORIAN_UTC,
    LAST_DATE,
    startOfWeek as weekBeginning,
  } from './date.js';

  let {
    focusDate = $bindable(),
    months = 1,
    start,
    end,
    range = false,
    today,
    dateDisabledReason,
    isDateEnabled,
    showYearNavigation = false,
    startOfWeek,
    ariaLabel,
    labelledBy,
    onselect,
  }: {
    /** Bindable: the date that holds the calendar tab stop. */
    focusDate: string;
    /** Number of consecutive months shown under one set of navigation controls. */
    months?: 1 | 2;
    /** The chosen date, or the start of a chosen range. */
    start?: string | undefined;
    /** The end of a chosen range. */
    end?: string | undefined;
    /** Choosing a range: both its ends are selected. */
    range?: boolean | undefined;
    /** Today's date, marked as the current date. */
    today: string;
    /** The reason a day cannot be selected, or undefined when selectable. */
    dateDisabledReason?: ((date: string) => string | undefined) | undefined;
    /** Return false for a date that cannot be selected. */
    isDateEnabled?: ((date: string) => boolean) | undefined;
    /** Show previous and next year buttons alongside month navigation. */
    showYearNavigation?: boolean | undefined;
    /** Starting weekday, from Sunday (0) to Saturday (6). */
    startOfWeek?: number | undefined;
    ariaLabel?: string | undefined;
    labelledBy?: string | undefined;
    onselect: (date: string) => void;
  } = $props();

  const locale = useHieloLocale();
  const id = $props.id();
  const lastMonth = `${LAST_DATE.slice(0, 7)}-01`;
  let calendar = $state<HTMLDivElement>();
  let firstVisibleMonth = $state<string>();

  const firstDay = $derived(
    startOfWeek !== undefined &&
      Number.isInteger(startOfWeek) &&
      startOfWeek >= 0 &&
      startOfWeek <= 6
      ? startOfWeek
      : firstDayOfWeek(locale.locale),
  );
  const twoMonths = $derived(months === 2);
  const focusedMonth = $derived(`${focusDate.slice(0, 7)}-01`);
  const firstMonth = $derived.by(() => {
    if (!twoMonths) return focusedMonth;
    if (
      firstVisibleMonth &&
      (focusedMonth === firstVisibleMonth || focusedMonth === addMonths(firstVisibleMonth, 1))
    ) {
      return firstVisibleMonth;
    }
    return focusedMonth === lastMonth ? addMonths(lastMonth, -1) : focusedMonth;
  });

  $effect(() => {
    if (twoMonths) firstVisibleMonth = firstMonth;
  });

  const label = $derived(ariaLabel?.trim() || undefined);
  const labelReference = $derived(labelledBy?.trim() || undefined);
  const focusedReason = $derived(unavailableReason(focusDate));
  const monthFormat = $derived(
    new Intl.DateTimeFormat(locale.locale, { month: 'long', year: 'numeric', ...GREGORIAN_UTC }),
  );
  const fullDateFormat = $derived(
    new Intl.DateTimeFormat(locale.locale, { dateStyle: 'full', ...GREGORIAN_UTC }),
  );
  const weekdayShortFormat = $derived(
    new Intl.DateTimeFormat(locale.locale, { weekday: 'short', ...GREGORIAN_UTC }),
  );
  const weekdayLongFormat = $derived(
    new Intl.DateTimeFormat(locale.locale, { weekday: 'long', ...GREGORIAN_UTC }),
  );
  const panels = $derived(
    (twoMonths ? [firstMonth, addMonths(firstMonth, 1)] : [firstMonth]).map((month) => ({
      month,
      heading: monthFormat.format(new Date(`${month}T00:00:00Z`)),
      weeks: monthWeeks(month, firstDay),
    })),
  );
  // 2024-01-01 is ISO weekday 1 (Monday), so adding (firstDay - 1 + offset) yields the 7
  // consecutive weekdays starting at `firstDay` without depending on the displayed month.
  const weekdays = $derived(
    Array.from({ length: 7 }, (_, offset) => {
      const at = new Date(Date.UTC(2024, 0, firstDay + offset));
      return {
        short: weekdayShortFormat.format(at),
        long: weekdayLongFormat.format(at),
      };
    }),
  );

  // A range selects every day from its start to its end; its ends are drawn as ends.
  const isEnd = (date: string) => date === start || date === end;
  const within = (date: string) =>
    start !== undefined && end !== undefined && start < date && date < end;

  /** Focuses the focused date's cell. */
  export function focus(): void {
    calendar?.querySelector<HTMLElement>('td[tabindex="0"]')?.focus();
  }

  // Moving from the grid keeps focus in it; the navigation buttons keep their own focus.
  async function move(date: string | undefined, focusGrid = true) {
    if (date === undefined) return;
    const next = clampDate(date);
    const nextMonth = `${next.slice(0, 7)}-01`;
    if (focusGrid && twoMonths && nextMonth > panels[1]!.month) {
      firstVisibleMonth = addMonths(nextMonth, -1);
    }
    focusDate = next;
    if (focusGrid) {
      await tick();
      focus();
    }
  }

  function monthTarget(date: string, offset: number): string | undefined {
    const target = addMonths(date, offset);
    return inDomain(target) ? target : undefined;
  }

  function navigationTarget(offset: number): string | undefined {
    const edge = offset < 0 ? firstMonth : panels[panels.length - 1]!.month;
    if (twoMonths && monthTarget(edge, offset) === undefined) return undefined;
    return monthTarget(focusDate, offset);
  }

  function navigate(date: string | undefined, offset: number) {
    if (date === undefined) return;
    if (twoMonths) firstVisibleMonth = addMonths(firstMonth, offset);
    void move(date, false);
  }

  const MOVES: Record<string, (date: string, shift: boolean) => string | undefined> = {
    ArrowUp: (d) => addDays(d, -7),
    ArrowDown: (d) => addDays(d, 7),
    Home: (d) => weekBeginning(d, firstDay),
    End: (d) => addDays(weekBeginning(d, firstDay), 6),
    PageUp: (d, shift) => monthTarget(d, shift ? -12 : -1),
    PageDown: (d, shift) => monthTarget(d, shift ? 12 : 1),
  };

  function unavailableReason(date: string): string | undefined {
    return dateUnavailableReason(
      date,
      dateDisabledReason,
      isDateEnabled,
      locale.messages.dates.unavailableDate,
    );
  }

  function select(date: string) {
    if (unavailableReason(date) === undefined) {
      onselect(date);
    }
  }

  function onkeydown(event: KeyboardEvent) {
    if (event.altKey || event.ctrlKey || event.metaKey) {
      return;
    }
    const target = (event.target as HTMLElement).dataset['date'];
    if (target === undefined) {
      return;
    }
    if (event.key === 'Enter' || event.key === ' ') {
      event.preventDefault();
      select(target);
      return;
    }
    if (event.key === 'ArrowLeft' || event.key === 'ArrowRight') {
      event.preventDefault();
      const rtl = calendar !== undefined && getComputedStyle(calendar).direction === 'rtl';
      const step = (event.key === 'ArrowRight') !== rtl ? 1 : -1;
      void move(addDays(target, step));
      return;
    }
    const next = MOVES[event.key];
    if (next) {
      event.preventDefault();
      void move(next(target, event.shiftKey));
    }
  }
</script>

{#snippet navigationButton(offset: number, name: string, glyph: string)}
  {@const target = navigationTarget(offset)}
  <Button
    ariaLabel={name}
    aria-disabled={target === undefined ? 'true' : undefined}
    narrow={showYearNavigation}
    onclick={() => navigate(target, offset)}
  >
    {glyph}
  </Button>
{/snippet}

<div bind:this={calendar} class="hielo-calendar">
  <div class="hielo-calendar__header">
    {#snippet previousButtons()}
      {#if showYearNavigation}
        {@render navigationButton(-12, locale.messages.dates.previousYear, '«')}
      {/if}
      {@render navigationButton(-1, locale.messages.dates.previousMonth, '‹')}
    {/snippet}
    {#snippet nextButtons()}
      {@render navigationButton(1, locale.messages.dates.nextMonth, '›')}
      {#if showYearNavigation}
        {@render navigationButton(12, locale.messages.dates.nextYear, '»')}
      {/if}
    {/snippet}
    {#if twoMonths}
      <div class="hielo-calendar__buttons">{@render previousButtons()}</div>
      <span class="hielo-visually-hidden" aria-live="polite" aria-atomic="true">
        {panels[0]!.heading} – {panels[1]!.heading}
      </span>
      <div class="hielo-calendar__buttons">{@render nextButtons()}</div>
    {:else}
      {@render previousButtons()}
      <span class="hielo-calendar__month" id="{id}-month" aria-live="polite">
        {panels[0]!.heading}
      </span>
      {@render nextButtons()}
    {/if}
  </div>
  <div class:hielo-calendar__months={twoMonths}>
    {#each panels as { month, heading, weeks } (twoMonths ? month : id)}
      {@const headingId = twoMonths ? `${id}-month-${month}` : `${id}-month`}
      <div class:hielo-calendar__pane={twoMonths}>
        {#if twoMonths}
          <span class="hielo-calendar__month" id={headingId}>{heading}</span>
        {/if}
        <table
          class="hielo-calendar__grid"
          role="grid"
          aria-multiselectable={range || undefined}
          aria-label={label && twoMonths ? `${label} ${heading}` : label}
          aria-labelledby={labelReference && twoMonths
            ? `${labelReference} ${headingId}`
            : (labelReference ?? (label ? undefined : headingId))}
          {onkeydown}
        >
          <thead>
            <tr>
              {#each weekdays as weekday, i (i)}
                <th scope="col" abbr={weekday.long} aria-label={weekday.long}>{weekday.short}</th>
              {/each}
            </tr>
          </thead>
          <tbody>
            {#each weeks as week (week[0])}
              <tr>
                {#each week as date (date)}
                  {#if !inDomain(date) || (twoMonths && !date.startsWith(month.slice(0, 7)))}
                    <td></td>
                  {:else}
                    {@const reason = date === focusDate ? focusedReason : unavailableReason(date)}
                    {@const unavailable = reason !== undefined}
                    <td
                      data-date={date}
                      tabindex={date === focusDate ? 0 : -1}
                      aria-label={fullDateFormat.format(new Date(`${date}T00:00:00Z`))}
                      aria-selected={unavailable
                        ? undefined
                        : isEnd(date) || within(date)
                          ? 'true'
                          : 'false'}
                      aria-disabled={unavailable || undefined}
                      aria-describedby={date === focusDate && focusedReason
                        ? `${id}-unavailable`
                        : undefined}
                      aria-current={date === today ? 'date' : undefined}
                      class={{
                        'hielo-no-select': true,
                        'hielo-calendar__outside': !date.startsWith(month.slice(0, 7)),
                        'hielo-calendar__end': !unavailable && isEnd(date),
                      }}
                      onclick={() => {
                        void move(date);
                        select(date);
                      }}
                    >
                      {Number(date.slice(8))}
                    </td>
                  {/if}
                {/each}
              </tr>
            {/each}
          </tbody>
        </table>
      </div>
    {/each}
  </div>
  {#if focusedReason}
    <p id="{id}-unavailable" class="hielo-calendar__reason">{focusedReason}</p>
  {/if}
</div>

<style>
  .hielo-calendar__header {
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: var(--hielo-space-2);
    margin-bottom: var(--hielo-space-2);
  }

  .hielo-calendar__buttons {
    display: flex;
    gap: var(--hielo-space-2);
  }

  .hielo-calendar__months {
    display: flex;
    flex-wrap: wrap;
    gap: var(--hielo-space-3);
  }

  .hielo-calendar__pane {
    min-inline-size: 0;
  }

  .hielo-calendar__pane .hielo-calendar__grid {
    max-inline-size: 100%;
  }

  .hielo-calendar__month {
    font-weight: var(--hielo-font-weight-strong);
  }

  .hielo-calendar__grid {
    border-collapse: collapse;
    font-variant-numeric: tabular-nums;
  }

  th {
    padding: var(--hielo-space-1);
    color: var(--hielo-color-text-secondary);
    font-size: var(--hielo-font-size-1);
    font-weight: var(--hielo-font-weight-normal);
  }

  td {
    width: 2.25em;
    height: 2.25em;
    text-align: center;
    cursor: pointer;
    border-radius: var(--hielo-radius-1);
  }

  td:where(:not([aria-disabled='true'])):hover {
    background: var(--hielo-color-surface-hover);
  }

  td[aria-disabled='true'] {
    color: var(--hielo-color-text-secondary);
    cursor: not-allowed;
  }

  .hielo-calendar__reason {
    margin-block: var(--hielo-space-2) 0;
  }

  td:focus-visible {
    outline: var(--hielo-focus-ring-width) solid var(--hielo-color-focus-ring);
    outline-offset: -2px;
  }

  td[aria-current='date'] {
    font-weight: var(--hielo-font-weight-strong);
    text-decoration: underline;
  }

  .hielo-calendar__outside {
    color: var(--hielo-color-text-secondary);
  }

  td[aria-selected='true'] {
    background: var(--hielo-color-surface);
  }

  .hielo-calendar__end {
    background: var(--hielo-color-accent);
    color: var(--hielo-color-text-on-accent);
  }
</style>
