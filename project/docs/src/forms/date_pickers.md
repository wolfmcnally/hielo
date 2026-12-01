# DatePicker and DateRangePicker

A single date, typed or chosen on a month's calendar, and an absolute or relative date range in an explicit time zone. Both are built on the same private calendar grid and [DateInput](date_time_input.md); neither uses the other.

Live example: the playground page `#/primitives/dates` (start the playground with `./bin/pnpm run dev`).

## Import

```ts
import { DatePicker, DateRangePicker, type DateRange } from '@wolfmcnally/hielo';
```

## DatePicker

See [DatePicker](date_picker.md).

## DateRangePicker

See [DateRangePicker](date_range_picker.md).

## Example

Excerpts of the playground example, checked against it by the test suite:

```svelte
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
```

```svelte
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
```

Use **Report period** to switch between absolute and relative ranges. Open **Report dates** when the report needs fixed calendar days. Switch the playground language to French and enter `2026-04-31` as the start date, then apply. The picker explains the invalid date in French and keeps the old range. Enter `2026-04-15` and `2026-04-17` and apply again to include both dates. This absolute-only editor shows no range-mode switch or time fields. The report uses whole days in New York.

```svelte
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
```

The relative-only picker is for a rolling report. It offers an application-defined quarter alongside a built-in day option. The example uses a locale-specific `Intl.RelativeTimeFormat` for `quarters` and shows months below a selected quarter draft. Try applying three quarters to see the report limit, then choose two quarters and apply to update the summary.

```svelte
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
```

The **New York maintenance window** shows the offset at each end of a scheduled operation. The March example starts at 01:30 with GMT−05:00 and ends at 03:30 with GMT−04:00. Choose the November maintenance window and apply it to see the offsets reverse. The schedule supplies the instant for its saved 01:30, which occurs twice in November. An edited endpoint without a saved instant shows its wall-clock time alone.

```ts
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
```

```svelte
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
```

The complete example is `project/apps/playground/src/primitives/DateExample.svelte`.

## Keyboard

| Key | Action |
|---|---|
| Arrow Left, Arrow Right | Move one day in the pressed direction. In right-to-left calendars, Left moves to the next day and Right to the previous day. |
| Arrow Up, Arrow Down | The same day of the previous or next week. |
| Home, End | The first or last day of the week, which starts on the locale's first weekday. |
| Page Up, Page Down | The same day of the previous or next month (the last day of a shorter month). |
| Shift + Page Up, Shift + Page Down | The same day of the previous or next year. |
| Enter, Space | Choose the focused day. |
| Enter in a range field | Apply. |
| Escape | Close without choosing; focus returns to the button. |

Month buttons and optional year buttons keep focus so you can press them repeatedly. At either end of years 0001–9999, a month or year action that would leave the calendar's supported dates is unavailable.

The calendar is one tab stop, on the focused day. DatePicker shows one month. The absolute DateRangePicker shows two consecutive months with one set of navigation buttons. Moving between the displayed months keeps both in view. Moving past them brings the focused month into view. When the visible months change, the calendar announces them.

Tabbing out of Start date after typing a valid, available date shows that date's month so you can choose an end date nearby. Focus moves to the next field, and the range stays a draft until you apply it.

## Accessibility

- DatePicker names its grid by its month unless you supply a calendar label. DateRangePicker includes the month in each grid's name. Each day is named by its full date in the locale. Today is marked as the current date. The chosen day or each available day of a chosen range is selected, with distinct styling for the range endpoints.
- An invalid range is explained on the field it concerns, which takes focus: a missing or unreal date, a time outside `00:00` to `23:59`, or an end that is not after its start. The explanation is announced once.

## Edge cases

- The time zone is the application's: the picker does no zone arithmetic and shows the name it is given. A wall-clock time can fall in a daylight-saving gap (America/New_York has no 2026-03-08T02:30) or occur twice; resolving or refusing those is the application's, with the zone it supplied. Store or pass on the zone with any range it applies to.
- An empty absolute range opens on today in `timeZone`, with times from 00:00 to 23:59.
- Days are Gregorian whatever the locale's default calendar: in Thai the month is shown in Gregorian years, in Thai words.
- The calendar uses `startOfWeek` when given a whole number from `0` to `6`. Otherwise it starts on the locale’s first weekday where the browser reports it (`Intl.Locale` week information), and on Sunday where it does not.
- The range has no form name; the application submits its value. Its panel's draft, including a checked relative choice, is never part of an enclosing form's submission.
- The calendar runs from 0001-01-01 to 9999-12-31; days beyond those edges are not shown.
