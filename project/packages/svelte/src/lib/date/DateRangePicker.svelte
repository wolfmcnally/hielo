<!--
  An absolute or relative date range in an explicit time zone, captioned by a group FormField.
  The group shows the chosen range and a button that opens the panel: an absolute range is
  chosen in the built-in calendar and fields or in an authored editor, a relative one from a
  list. Apply validates the draft and keeps the panel open when it cannot be applied.
-->
<script lang="ts">
  import { tick, untrack, type Snippet } from 'svelte';

  import FieldMessage from '../form/FieldMessage.svelte';
  import { useField } from '../form/field.svelte.js';
  import FormField from '../form/FormField.svelte';
  import { useHieloLocale } from '../locale/context.svelte.js';
  import Button from '../primitives/Button.svelte';
  import Popover from '../primitives/Popover.svelte';
  import SegmentedControl from '../primitives/SegmentedControl.svelte';
  import CalendarGrid from './CalendarGrid.svelte';
  import DateInput from './DateInput.svelte';
  import RelativeRange from './RelativeRange.svelte';
  import TimeInput from './TimeInput.svelte';
  import {
    dateUnavailableReason,
    durationKey,
    formatDate,
    isBuiltInRelativeUnit,
    parseDate,
    parseTime,
    today,
    type DateRange,
    type RelativeDuration,
    validDurations,
  } from './date.js';

  type RangeMode = 'both' | DateRange['type'];
  type AbsoluteRange = Extract<DateRange, { type: 'absolute' }>;
  type AbsoluteDraft = { startDate: string; startTime: string; endDate: string; endTime: string };
  type AbsoluteErrors = Readonly<Partial<Record<keyof AbsoluteDraft, string | undefined>>>;
  type AbsoluteEditor = {
    draft: Readonly<AbsoluteDraft>;
    setDraft: (fields: Partial<AbsoluteDraft>) => void;
    errors: AbsoluteErrors;
    dateOnly: boolean;
    timeZone: string;
  };
  type RelativeUnitFormatter = (value: { count: number; countText: string }) => string;

  const START_OF_DAY = '00:00';
  const END_OF_DAY = '23:59';

  const DURATIONS: readonly RelativeDuration[] = [
    { amount: 15, unit: 'minute' },
    { amount: 1, unit: 'hour' },
    { amount: 1, unit: 'day' },
    { amount: 7, unit: 'day' },
    { amount: 30, unit: 'day' },
  ];

  let {
    value = $bindable(),
    timeZone,
    disabled = false,
    readonly = false,
    mode = 'both',
    dateOnly = false,
    allowOpenEndedAbsoluteRange = false,
    formatTimeOffset,
    dateDisabledReason,
    isDateEnabled,
    showYearNavigation,
    startOfWeek,
    calendarLabel,
    calendarLabelledBy,
    relativeOptions: givenOptions = DURATIONS,
    customRelativeRangeUnits,
    relativeContent,
    validate,
    absoluteEditor,
    absoluteActions,
    clearLabel,
    onclear,
    class: className,
    onchange,
  }: {
    /** Bindable: the applied range; none until one is applied. */
    value?: DateRange | undefined;
    /** The zone the range's wall-clock times are in, such as "UTC" or "Europe/Paris"; shown. */
    timeZone: string;
    disabled?: boolean | undefined;
    readonly?: boolean | undefined;
    mode?: RangeMode | undefined;
    /** Edit absolute dates without times, applying the first and last minute of the chosen days. */
    dateOnly?: boolean | undefined;
    /** Permit one missing absolute endpoint, or two endpoints at the same minute. */
    allowOpenEndedAbsoluteRange?: boolean | undefined;
    /** Label appended to each applied absolute time, given its wall-clock endpoint and zone. */
    formatTimeOffset?: ((wallClock: string, timeZone: string) => string | undefined) | undefined;
    startOfWeek?: number | undefined;
    calendarLabel?: string | undefined;
    calendarLabelledBy?: string | undefined;
    /** Return a reason for an unavailable absolute endpoint, or undefined to allow it. */
    dateDisabledReason?: ((date: string) => string | undefined) | undefined;
    /** Return false to make the ISO day unavailable. */
    isDateEnabled?: ((date: string) => boolean) | undefined;
    /** Show previous and next year buttons beside the month buttons. */
    showYearNavigation?: boolean | undefined;
    /** The relative ranges offered, with whole, positive amounts and known units. */
    relativeOptions?: readonly RelativeDuration[] | undefined;
    /** Localized radio and summary labels for units beyond the built-in ones. */
    customRelativeRangeUnits?: Readonly<Record<string, RelativeUnitFormatter>> | undefined;
    /** Supplementary content below the choices, given the selected draft if there is one. */
    relativeContent?: Snippet<[draft: RelativeDuration | undefined]> | undefined;
    class?: string | undefined;
    /** Return a nonblank error to refuse an otherwise valid draft when Apply is pressed. */
    validate?: ((range: DateRange) => string | undefined) | undefined;
    /** Replaces the absolute calendar and fields. Apply, validation and dismissal stay in the picker. */
    absoluteEditor?: Snippet<[editor: AbsoluteEditor]> | undefined;
    /** Actions below the absolute fields that can replace the draft without applying it. */
    absoluteActions?: Snippet<[setDraft: (range: AbsoluteRange) => void]> | undefined;
    /** A localized label that enables clearing the applied range from the editor. */
    clearLabel?: string | undefined;
    /** Called when the user clears the applied range. */
    onclear?: (() => void) | undefined;
    /** Called with each range applied. */
    onchange?: ((range: DateRange) => void) | undefined;
  } = $props();

  const field = useField('DateRangePicker', 'group');
  const summaryId = $props.id();
  const locked = $derived(disabled || readonly);
  const selected = $derived(mode === 'both' || value?.type === mode ? value : undefined);
  const clearText = $derived(clearLabel?.trim());
  const locale = useHieloLocale();
  const messages = $derived(locale.messages.dates);
  const relativeOptions = $derived(
    validDurations(givenOptions).flatMap((duration) => {
      const label = relativeLabel(duration);
      return label === undefined ? [] : [{ duration, label, value: durationKey(duration) }];
    }),
  );

  let open = $state(false);
  let root = $state<HTMLElement>();
  let panel = $state<HTMLElement>();
  // The panel's draft, loaded from the value each time it opens.
  let kind = $state<string>('absolute');
  let draftMode: RangeMode | undefined;
  let startDate = $state('');
  let startTime = $state('');
  let endDate = $state('');
  let endTime = $state('');
  let relative = $state<string | undefined>();
  let focusDate = $state('');
  let now = $state('');
  let errors = $state<AbsoluteErrors & { relative?: string | undefined }>({});
  let rangeError = $state<string>();

  $effect(() => {
    // A whole-range error belongs to the draft the application rejected.
    if (validate) {
      void [
        kind,
        dateOnly,
        allowOpenEndedAbsoluteRange,
        startDate,
        startTime,
        endDate,
        endTime,
        relative,
      ];
    }
    rangeError = undefined;
  });

  $effect(() => {
    if (!open || locked) {
      draftMode = undefined;
      open = false;
    } else if (draftMode !== undefined && draftMode !== mode) {
      close();
    } else {
      draftMode = mode;
      untrack(load);
    }
  });

  function load() {
    const range = selected;
    kind = mode === 'both' ? (range?.type ?? 'absolute') : mode;
    relative = range?.type === 'relative' ? durationKey(range) : undefined;
    now = today(timeZone);
    replaceAbsoluteDraft(range?.type === 'absolute' ? range : undefined);
  }

  function splitWallClock(wallClock: string): [string, string] {
    const delimiter = wallClock.indexOf('T');
    return delimiter === -1
      ? [wallClock, '']
      : [wallClock.slice(0, delimiter), wallClock.slice(delimiter + 1)];
  }

  function replaceAbsoluteDraft(range?: AbsoluteRange) {
    [startDate, startTime] = range
      ? splitWallClock(range.start)
      : ['', allowOpenEndedAbsoluteRange ? '' : START_OF_DAY];
    [endDate, endTime] = range
      ? splitWallClock(range.end)
      : ['', allowOpenEndedAbsoluteRange ? '' : END_OF_DAY];
    focusDate =
      parseDate(startDate) ?? (allowOpenEndedAbsoluteRange ? parseDate(endDate) : null) ?? now;
    errors = {};
    rangeError = undefined;
  }

  function setAbsoluteDraft(range: AbsoluteRange) {
    if (open && !locked && kind === 'absolute') {
      replaceAbsoluteDraft(range);
    }
  }

  function editAbsoluteDraft(fields: Partial<AbsoluteDraft>) {
    if (open && !locked && kind === 'absolute') {
      startDate = fields.startDate ?? startDate;
      startTime = fields.startTime ?? startTime;
      endDate = fields.endDate ?? endDate;
      endTime = fields.endTime ?? endTime;
    }
  }

  // The first choice on the calendar starts a range, the next one ends it; a day before the
  // start starts it again.
  function pick(date: string) {
    const start = parseDate(startDate);
    if (start === null || parseDate(endDate) !== null || date < start) {
      startDate = date;
      endDate = '';
      if (allowOpenEndedAbsoluteRange) {
        if (startTime === '') startTime = START_OF_DAY;
        endTime = '';
      }
    } else {
      endDate = date;
      if (allowOpenEndedAbsoluteRange && endTime === '') endTime = END_OF_DAY;
    }
  }

  function endpointError(date: string | null) {
    return date === null
      ? messages.invalidDate
      : dateUnavailableReason(date, dateDisabledReason, isDateEnabled, messages.unavailableDate);
  }

  function endpointOmitted(date: string, time: string): boolean {
    return allowOpenEndedAbsoluteRange && date.trim() === '' && (dateOnly || time.trim() === '');
  }

  function showEndpoint(date: string | null) {
    if (date && endpointError(date) === undefined) {
      focusDate = date;
    }
  }

  function relativeLabel({ amount: count, unit }: RelativeDuration): string | undefined {
    const countText = locale.format.number(count);
    if (isBuiltInRelativeUnit(unit)) {
      return messages.last({ count, countText, unit });
    }
    if (customRelativeRangeUnits && Object.hasOwn(customRelativeRangeUnits, unit)) {
      return customRelativeRangeUnits[unit]?.({ count, countText }).trim() || undefined;
    }
    return undefined;
  }

  async function apply() {
    if (kind === 'relative') {
      const chosen = relativeOptions.find((option) => option.value === relative);
      errors = { relative: chosen ? undefined : messages.chooseRelative };
      if (chosen) {
        commit({ type: 'relative', ...chosen.duration });
        return;
      }
    } else {
      const startDay = parseDate(startDate);
      const endDay = parseDate(endDate);
      const startClock = dateOnly ? START_OF_DAY : parseTime(startTime);
      const endClock = dateOnly ? END_OF_DAY : parseTime(endTime);
      const noStart = endpointOmitted(startDate, startTime);
      const noEnd = endpointOmitted(endDate, endTime);
      errors = {
        startDate: noStart && !noEnd ? undefined : endpointError(startDay),
        startTime: noStart || startClock ? undefined : messages.invalidTime,
        endDate: noEnd && !noStart ? undefined : endpointError(endDay),
        endTime: noEnd || endClock ? undefined : messages.invalidTime,
      };
      if (Object.values(errors).every((error) => error === undefined)) {
        const start = noStart ? '' : `${startDay}T${startClock}`;
        const end = noEnd ? '' : `${endDay}T${endClock}`;
        if (noStart || noEnd || end > start || (allowOpenEndedAbsoluteRange && end === start)) {
          commit({ type: 'absolute', start, end });
          return;
        }
        errors = { endDate: messages.endBeforeStart };
      }
    }
    await tick();
    const invalid =
      kind === 'absolute' && absoluteEditor
        ? '[aria-invalid="true"]:is(input, select, textarea, button, [tabindex]):not(:disabled)'
        : 'input[aria-invalid="true"], input[type="radio"]';
    panel?.querySelector<HTMLElement>(invalid)?.focus();
  }

  function onkeydown(event: KeyboardEvent) {
    if (
      event.key === 'Enter' &&
      !event.defaultPrevented &&
      !event.isComposing &&
      (event.target as HTMLElement).localName === 'input'
    ) {
      event.preventDefault();
      void apply();
    }
  }

  function commit(range: DateRange) {
    rangeError = validate?.(range)?.trim() || undefined;
    if (rangeError) {
      return;
    }
    value = range;
    onchange?.(range);
    close();
  }

  function clearRange() {
    value = undefined;
    onclear?.();
    close();
  }

  function close() {
    open = false;
    root?.querySelector<HTMLElement>('[aria-expanded]')?.focus();
  }

  const at = (wallClock: string) => {
    const [date, time] = splitWallClock(wallClock);
    const formatted = formatDate(locale.locale, date, 'medium');
    if (dateOnly) {
      return formatted;
    }
    const offset = formatTimeOffset?.(wallClock, timeZone)?.trim();
    return offset ? `${formatted}, ${time} ${offset}` : `${formatted}, ${time}`;
  };
  function absoluteLabel({ start, end }: AbsoluteRange): string | undefined {
    if (allowOpenEndedAbsoluteRange) {
      if (start === '') return end === '' ? undefined : `${messages.endDate}: ${at(end)}`;
      if (end === '') return `${messages.startDate}: ${at(start)}`;
    }
    return `${at(start)} – ${at(end)}`;
  }
  const summary = $derived.by(() => {
    if (selected === undefined) {
      return messages.noRange;
    }
    const range = selected.type === 'absolute' ? absoluteLabel(selected) : relativeLabel(selected);
    return range === undefined ? messages.noRange : messages.inZone({ range, timeZone });
  });
</script>

<div
  bind:this={root}
  class={['hielo-date-range', className]}
  role="group"
  aria-labelledby={field.labelId}
  aria-describedby={field.describedBy}
>
  <span id={summaryId} class="hielo-date-range__summary">{summary}</span>
  {#if locked}
    <Button
      {disabled}
      aria-disabled={readonly && !disabled ? 'true' : undefined}
      aria-describedby={summaryId}
    >
      {messages.chooseRange}
    </Button>
  {:else}
    <Popover
      bind:open
      triggerText={messages.chooseRange}
      header={messages.chooseRange}
      maxWidth={kind === 'absolute' ? '36rem' : undefined}
    >
      {#if open && focusDate}
        <!-- Enter in a field applies the draft rather than submitting an enclosing form. -->
        <!-- svelte-ignore a11y_no_static_element_interactions -->
        <div bind:this={panel} class="hielo-date-range__panel" {onkeydown}>
          {#if mode === 'both'}
            <SegmentedControl
              ariaLabel={messages.rangeKind}
              options={[
                { id: 'absolute', text: messages.absolute },
                { id: 'relative', text: messages.relative },
              ]}
              bind:selectedId={kind}
            />
          {/if}
          {#if kind === 'absolute'}
            {#if absoluteEditor}
              {@render absoluteEditor({
                draft: { startDate, startTime, endDate, endTime },
                setDraft: editAbsoluteDraft,
                errors,
                dateOnly,
                timeZone,
              })}
            {:else}
              <CalendarGrid
                bind:focusDate
                months={2}
                start={parseDate(startDate) ?? undefined}
                end={parseDate(endDate) ?? undefined}
                range
                today={now}
                {startOfWeek}
                ariaLabel={calendarLabel}
                labelledBy={calendarLabelledBy}
                {dateDisabledReason}
                {isDateEnabled}
                {showYearNavigation}
                onselect={pick}
              />
              <div class="hielo-date-range__fields">
                <FormField
                  label={messages.startDate}
                  constraint={messages.dateFormat}
                  error={errors['startDate']}
                >
                  <DateInput bind:value={startDate} onchange={showEndpoint} />
                </FormField>
                {#if !dateOnly}
                  <FormField
                    label={messages.startTime}
                    constraint={messages.timeFormat}
                    error={errors['startTime']}
                  >
                    <TimeInput bind:value={startTime} />
                  </FormField>
                {/if}
                <FormField
                  label={messages.endDate}
                  constraint={messages.dateFormat}
                  error={errors['endDate']}
                >
                  <DateInput bind:value={endDate} onchange={showEndpoint} />
                </FormField>
                {#if !dateOnly}
                  <FormField
                    label={messages.endTime}
                    constraint={messages.timeFormat}
                    error={errors['endTime']}
                  >
                    <TimeInput bind:value={endTime} />
                  </FormField>
                {/if}
              </div>
            {/if}
            {@render absoluteActions?.(setAbsoluteDraft)}
          {:else}
            <RelativeRange
              options={relativeOptions}
              bind:value={relative}
              error={errors['relative']}
              content={relativeContent}
            />
          {/if}
          <p class="hielo-date-range__zone">{messages.timeZone({ timeZone })}</p>
          {#if validate}
            <FieldMessage id="{summaryId}-validation" error={rangeError} />
          {/if}
          <div class="hielo-date-range__actions">
            {#if clearText && selected}
              <Button onclick={clearRange}>{clearText}</Button>
            {/if}
            <Button onclick={close}>{locale.messages.dialogs.cancel}</Button>
            <Button variant="primary" onclick={apply}>{messages.apply}</Button>
          </div>
        </div>
      {/if}
    </Popover>
  {/if}
</div>

<style>
  .hielo-date-range {
    display: flex;
    flex-wrap: wrap;
    align-items: center;
    gap: var(--hielo-space-3);
    color: var(--hielo-color-text);
    font-family: var(--hielo-font-family);
  }

  .hielo-date-range__panel {
    display: flex;
    flex-direction: column;
    gap: var(--hielo-space-3);
  }

  .hielo-date-range__fields {
    display: grid;
    grid-template-columns: 1fr 1fr;
    gap: var(--hielo-space-2) var(--hielo-space-3);
  }

  .hielo-date-range__zone {
    margin: 0;
    color: var(--hielo-color-text-secondary);
    font-size: var(--hielo-font-size-1);
  }

  .hielo-date-range__actions {
    display: flex;
    justify-content: flex-end;
    gap: var(--hielo-space-2);
  }
</style>
