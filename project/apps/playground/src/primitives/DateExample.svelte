<!--
  The date and time controls: a date chosen on a calendar or typed, explained by the application
  when it is not a real date; a time; a range, absolute or relative, in an explicit zone; and a
  month typed on its own.
-->
<script lang="ts">
  import {
    Button,
    DateInput,
    DatePicker,
    DateRangePicker,
    FormField,
    HieloLocale,
    TimeInput,
    useHieloLocale,
    type DateRange,
  } from '@wolfmcnally/hielo';

  import { useDemoCopy } from '../../../../docs/examples/locale/demo-copy.js';
  import { demoMessages } from '../../../../docs/examples/locale/locale.js';

  const copy = useDemoCopy('primitives.dates');
  const allowOpenEndedAbsoluteRange =
    typeof window !== 'undefined' &&
    new URLSearchParams(window.location.search).has('open-ended-range');
  const arabicDateMessages = demoMessages['ar-SA']!;
  const frenchDateMessages = demoMessages['fr-FR']!;
  const locale = useHieloLocale();
  const quarters = $derived(new Intl.RelativeTimeFormat(locale.locale));

  let due = $state('2026-11-25');
  let dueError = $state<'unavailable' | 'invalid' | undefined>();
  let lastDateCommit = $state<string | null>();
  let blockDate = $state(false);
  const isBlocked = (date: string) => blockDate && date === '2026-11-26';
  const isDateEnabled = (date: string) => !isBlocked(date) && (!blockDate || date !== '2026-12-01');
  const dateDisabledReason = (date: string) =>
    isBlocked(date) ? copy('unavailable', 'No delivery that day') : undefined;
  let at = $state('09:30');
  let reminderInvalid = $state(false);
  let period = $state<DateRange | undefined>();
  let rangeApplies = $state(0);
  let rangeClears = $state(0);
  let reportDates = $state<DateRange>({
    type: 'absolute',
    start: '2026-03-08T09:15',
    end: '2026-03-09T13:30',
  });
  let validatedReportDates = $state<DateRange>();
  let reportDateChanges = $state(0);
  let maintenance = $state<DateRange>({
    type: 'absolute',
    start: '2026-03-08T01:30',
    end: '2026-03-08T03:30',
  });
  let maintenanceChange = $state<DateRange>();
  // The schedule supplies instants for its saved endpoints, including which 01:30 it means.
  const maintenanceInstants = new Map([
    ['2026-03-08T01:30', '2026-03-08T06:30:00Z'],
    ['2026-03-08T03:30', '2026-03-08T07:30:00Z'],
    ['2026-11-01T01:30', '2026-11-01T05:30:00Z'],
    ['2026-11-01T02:30', '2026-11-01T07:30:00Z'],
  ]);
  function maintenanceOffset(wallClock: string, timeZone: string) {
    const instant = maintenanceInstants.get(wallClock);
    if (instant === undefined) {
      return undefined;
    }
    return new Intl.DateTimeFormat(locale.locale, { timeZone, timeZoneName: 'longOffset' })
      .formatToParts(new Date(instant))
      .find((part) => part.type === 'timeZoneName')?.value;
  }
  let editedMaintenance = $state<DateRange>({
    type: 'absolute',
    start: '2026-11-01T01:30',
    end: '2026-11-01T02:30',
  });
  let editedMaintenanceChange = $state<DateRange>();
  let editedMaintenanceApplies = $state(0);
  const maintenanceEditorId = $props.id();
  function validateEditedMaintenance(range: DateRange) {
    if (
      range.type === 'absolute' &&
      [range.start, range.end].some((endpoint) => endpoint.startsWith('2026-03-08T02:'))
    ) {
      return copy('maintenanceGap', 'That hour does not exist in New York on March 8, 2026.');
    }
    return undefined;
  }
  let billing = $state('2026-11');
  let monthInvalid = $state(false);
  let lastMonthCommit = $state<string | null>();
  let monthCommits = $state(0);
  let monthSubmitted = $state<Record<string, unknown>>();
  let appointment = $state('13:30');
  let twelveHourClock = $state(false);
  let appointmentCommit = $state<string | null>();
  let appointmentSubmitted = $state<Record<string, unknown>>();
  let reportDay = $state('2026-11-25');
  let statementMonth = $state('2026-11');
  let reportDayCommit = $state<string | null>();
  let statementMonthCommit = $state<string | null>();
  let formattedSubmission = $state<[string, string][]>();
  let pickedDay = $state('2026-11-25');
  let pickedDayCommit = $state<string | null>();
  let pickedDaySubmission = $state<ReturnType<FormData['getAll']>>();
</script>

<label>
  <input type="checkbox" bind:checked={blockDate} />
  {copy('blockDate', 'Mark November 26 and December 1 unavailable')}
</label>
<form data-testid="date-form" onsubmit={(event) => event.preventDefault()}>
  <FormField
    label={copy('due', 'Due date')}
    constraint="YYYY-MM-DD"
    error={dueError === 'unavailable'
      ? (dateDisabledReason(due) ?? locale.messages.dates.unavailableDate)
      : dueError === 'invalid'
        ? copy('invalidDate', 'Enter a real date, such as 2026-11-25')
        : undefined}
  >
    <DatePicker
      name="due"
      bind:value={due}
      showYearNavigation
      {dateDisabledReason}
      {isDateEnabled}
      onchange={(date) => {
        lastDateCommit = date;
        dueError = date === null ? (!isDateEnabled(due) ? 'unavailable' : 'invalid') : undefined;
      }}
    />
  </FormField>
  <FormField
    label={copy('reminder', 'Reminder time')}
    constraint={copy('timeConstraint', 'HH:MM, 24-hour')}
    error={reminderInvalid ? copy('invalidTime', 'Enter a valid time.') : undefined}
  >
    <TimeInput name="at" bind:value={at} onchange={(time) => (reminderInvalid = time === null)} />
  </FormField>
  <FormField label={copy('period', 'Report period')} group>
    <DateRangePicker
      timeZone="UTC"
      bind:value={period}
      {allowOpenEndedAbsoluteRange}
      {dateDisabledReason}
      {isDateEnabled}
      clearLabel={copy('clear', 'Clear range')}
      onchange={() => (rangeApplies += 1)}
      onclear={() => (rangeClears += 1)}
    />
  </FormField>
  <Button type="reset">{copy('reset', 'Reset')}</Button>
</form>
<p data-testid="date-values">{JSON.stringify({ due, at, period })}</p>
<p data-testid="date-commit">{JSON.stringify(lastDateCommit)}</p>
<p hidden data-testid="range-events">{JSON.stringify({ rangeApplies, rangeClears })}</p>
<FormField label={copy('reportDates', 'Report dates')} group>
  <DateRangePicker
    mode="absolute"
    dateOnly
    showYearNavigation
    timeZone="America/New_York"
    bind:value={reportDates}
    validate={(draft) => {
      validatedReportDates = draft;
      return undefined;
    }}
    onchange={() => (reportDateChanges += 1)}
  />
</FormField>
<p hidden data-testid="report-dates">
  {JSON.stringify({
    applied: reportDates,
    validated: validatedReportDates,
    changes: reportDateChanges,
  })}
</p>
<FormField label={copy('maintenanceWindow', 'New York maintenance window')} group>
  <DateRangePicker
    mode="absolute"
    timeZone="America/New_York"
    bind:value={maintenance}
    formatTimeOffset={maintenanceOffset}
    onchange={(range) => (maintenanceChange = range)}
  >
    {#snippet absoluteActions(setDraft)}
      <Button
        onclick={() =>
          setDraft({ type: 'absolute', start: '2026-11-01T01:30', end: '2026-11-01T02:30' })}
      >
        {copy('fallMaintenance', 'Use November maintenance window')}
      </Button>
    {/snippet}
  </DateRangePicker>
</FormField>
<output hidden data-testid="maintenance-window">
  {JSON.stringify({ applied: maintenance, changed: maintenanceChange })}
</output>
{#snippet maintenanceEndpoint(
  label: string,
  date: string,
  time: string,
  error: string | undefined,
  errorId: string,
  edit: (date: string, time: string) => void,
)}
  <div>
    <label>
      {label}
      <input
        type="datetime-local"
        value={date && time ? date + 'T' + time : ''}
        aria-invalid={error ? true : undefined}
        aria-describedby={error ? errorId : undefined}
        oninput={(event) => {
          const [nextDate = '', nextTime = ''] = event.currentTarget.value.split('T');
          edit(nextDate, nextTime);
        }}
      />
    </label>
    <p id={errorId} aria-live="polite">{error ?? ''}</p>
  </div>
{/snippet}
<FormField label={copy('editableMaintenance', 'Edit New York maintenance window')} group>
  <DateRangePicker
    mode="absolute"
    timeZone="America/New_York"
    bind:value={editedMaintenance}
    formatTimeOffset={maintenanceOffset}
    validate={validateEditedMaintenance}
    onchange={(range) => {
      editedMaintenanceChange = range;
      editedMaintenanceApplies += 1;
    }}
  >
    {#snippet absoluteEditor({ draft, setDraft, errors })}
      {@render maintenanceEndpoint(
        copy('maintenanceStart', 'Window starts'),
        draft.startDate,
        draft.startTime,
        errors.startDate ?? errors.startTime,
        maintenanceEditorId + '-start-error',
        (startDate, startTime) => setDraft({ startDate, startTime }),
      )}
      {@render maintenanceEndpoint(
        copy('maintenanceEnd', 'Window ends'),
        draft.endDate,
        draft.endTime,
        errors.endDate ?? errors.endTime,
        maintenanceEditorId + '-end-error',
        (endDate, endTime) => setDraft({ endDate, endTime }),
      )}
    {/snippet}
  </DateRangePicker>
</FormField>
<output hidden data-testid="edited-maintenance-window">
  {JSON.stringify({
    applied: editedMaintenance,
    changed: editedMaintenanceChange,
    changes: editedMaintenanceApplies,
  })}
</output>
<div data-testid="custom-relative-range">
  <FormField label={locale.messages.dates.relative} group>
    <DateRangePicker
      mode="relative"
      timeZone="UTC"
      relativeOptions={[
        { amount: 7, unit: 'day' },
        { amount: 2, unit: 'quarter' },
        { amount: 3, unit: 'quarter' },
      ]}
      customRelativeRangeUnits={{ quarter: ({ count }) => quarters.format(-count, 'quarter') }}
      validate={(draft) =>
        draft.type === 'relative' && draft.unit === 'quarter' && draft.amount > 2
          ? copy('quarterLimit', 'Choose at most two quarters.')
          : undefined}
    >
      {#snippet relativeContent(draft)}
        {#if draft?.unit === 'quarter'}
          <small>
            {locale.messages.dates.last({
              count: draft.amount * 3,
              countText: locale.format.number(draft.amount * 3),
              unit: 'month',
            })}
          </small>
        {/if}
      {/snippet}
    </DateRangePicker>
  </FormField>
</div>
<form
  data-testid="month-form"
  onsubmit={(event) => {
    event.preventDefault();
    monthSubmitted = Object.fromEntries(new FormData(event.currentTarget));
  }}
>
  <FormField
    label={copy('billing', 'Billing month')}
    constraint="YYYY-MM"
    error={monthInvalid ? copy('invalidMonth', 'Enter a month, such as 2026-11') : undefined}
  >
    <DateInput
      name="billing"
      granularity="month"
      bind:value={billing}
      onchange={(month) => {
        lastMonthCommit = month;
        monthCommits += 1;
        monthInvalid = month === null;
      }}
    />
  </FormField>
  <Button type="reset">{copy('revert', 'Revert month')}</Button>
</form>
<p data-testid="month-values">
  {JSON.stringify({ billing, lastMonthCommit, monthCommits, monthSubmitted })}
</p>
<form
  data-testid="formatted-date-form"
  onsubmit={(event) => {
    event.preventDefault();
    formattedSubmission = [...new FormData(event.currentTarget)].map(([key, value]) => [
      key,
      String(value),
    ]);
  }}
>
  <FormField label={copy('reportDates', 'Report dates')}>
    <DateInput
      name="day"
      bind:value={reportDay}
      format="long-localized"
      inputFormat="slashed"
      onchange={(value) => (reportDayCommit = value)}
    />
  </FormField>
  <FormField label={copy('statementMonth', 'Statement month')}>
    <DateInput
      name="month"
      granularity="month"
      format="slashed"
      bind:value={statementMonth}
      onchange={(value) => (statementMonthCommit = value)}
    />
  </FormField>
  <Button type="submit">{copy('submitDates', 'Submit dates')}</Button>
  <!-- Not an output element: a form reset replaces an output's text, and with it the node Svelte updates. -->
  <span hidden data-testid="formatted-date-values">
    {JSON.stringify({
      reportDay,
      statementMonth,
      reportDayCommit,
      statementMonthCommit,
      formattedSubmission,
    })}
  </span>
</form>
<label>
  <input type="checkbox" bind:checked={twelveHourClock} />
  {copy('twelveHourClock', '12-hour display')}
</label>
<form
  data-testid="appointment-form"
  onsubmit={(event) => {
    event.preventDefault();
    appointmentSubmitted = Object.fromEntries(new FormData(event.currentTarget));
  }}
>
  <FormField
    label={copy('clockTime', 'Appointment time')}
    constraint={copy('clockConstraint', 'Enter a time such as 1:05 PM.')}
    error={appointmentCommit === null ? copy('invalidTime', 'Enter a valid time.') : undefined}
  >
    <TimeInput
      name="appointment"
      bind:value={appointment}
      format={twelveHourClock ? '12-hour' : '24-hour'}
      acceptAmPm={!twelveHourClock}
      onchange={(time) => (appointmentCommit = time)}
    />
  </FormField>
  <Button type="submit">{copy('submitTime', 'Submit time')}</Button>
  <Button type="reset">{copy('revertTime', 'Revert time')}</Button>
</form>
<p data-testid="appointment-values">
  {JSON.stringify({ appointment, appointmentCommit, appointmentSubmitted })}
</p>

<form
  data-testid="formatted-picker-form"
  lang="fr-FR"
  onsubmit={(event) => {
    event.preventDefault();
    pickedDaySubmission = new FormData(event.currentTarget).getAll('pickedDay');
  }}
>
  <HieloLocale locale="fr-FR" messages={frenchDateMessages}>
    <FormField label={frenchDateMessages.dates.startDate}>
      <DatePicker
        name="pickedDay"
        bind:value={pickedDay}
        format="long-localized"
        inputFormat="slashed"
        onchange={(value) => (pickedDayCommit = value)}
      />
    </FormField>
  </HieloLocale>
  <Button type="submit">{copy('submitDates', 'Submit dates')}</Button>
  <output hidden={pickedDaySubmission === undefined} data-testid="formatted-picker-values">
    {JSON.stringify({ pickedDay, pickedDayCommit, pickedDaySubmission })}
  </output>
</form>

<form
  data-testid="scoped-date-form"
  lang="ar-SA"
  dir="rtl"
  onsubmit={(event) => event.preventDefault()}
>
  <HieloLocale locale="ar-SA-u-nu-arab" messages={arabicDateMessages}>
    <FormField label={arabicDateMessages.dates.startDate}>
      <DateInput name="scopedDate" value="2026-11-25" format="long-localized" />
    </FormField>
    <FormField label={arabicDateMessages.dates.startTime}>
      <TimeInput name="scopedTime" value="13:30" format="12-hour" />
    </FormField>
  </HieloLocale>
</form>
