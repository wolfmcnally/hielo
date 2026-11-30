# DateInput and TimeInput

A date typed as `YYYY-MM-DD` (or a month as `YYYY-MM`) and a time typed as `HH:MM` or with an opt-in day-period marker, such as `1:05 PM` or `午後1:05` in Japanese. Each is a text [Input](text_entry.md) labelled and described by its [FormField](form_field.md). [DatePicker and DateRangePicker](date_pickers.md) use them for typed entry.

Live example: the playground page `#/primitives/dates` (start the playground with `./bin/pnpm run dev`).

## Import

```ts
import { DateInput, TimeInput } from '@wolfmcnally/hielo';
```

## DateInput

See [DateInput](date_input.md).

## TimeInput

See [TimeInput](time_input.md). Select **12-hour display** in the playground to see the Appointment time change format while its valid submitted value stays in 24-hour `HH:MM`.

## Example

Excerpts of the playground example, checked against it by the test suite:

```svelte
<FormField
  label={copy('reminder', 'Reminder time')}
  constraint={copy('timeConstraint', 'HH:MM, 24-hour')}
  error={reminderInvalid ? copy('invalidTime', 'Enter a valid time.') : undefined}
>
  <TimeInput name="at" bind:value={at} onchange={(time) => (reminderInvalid = time === null)} />
</FormField>
```

In the playground, switch the language to Japanese. In **Appointment time** (予約時刻), enter `午後１：０５` and press Enter. The field displays `13:05` and the form submits `13:05`. Turn on **12-hour display** (12時間表示) to display the same time with the Japanese afternoon marker. Type `24:00` and press Tab to see the Japanese field error. Replace it with `午後2:10` and press Enter to clear the error and submit `14:10`.

```svelte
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
```

```svelte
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
```

The final pair of fields in the playground uses Arabic date symbols and day periods while the rest of the page follows the surrounding locale. Nest a [HieloLocale](../foundations/localization.md) around the fields and put the content language and direction on their containing element. Supply the messages and field labels in that language. The localized date displays Arabic digits and the time uses the Arabic day period with Latin clock digits. The date opens in ISO format for editing and also accepts a localized long date. Committed form values are ISO for the date and 24-hour `HH:MM` for the time.

```svelte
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
```

The complete example is `project/apps/playground/src/primitives/DateExample.svelte`.

## Accessibility

- The format shows as the placeholder, which disappears once typing starts; give the field the format as its `constraint`, as the example does, so it stays visible and is read with the input.
- Validation is the application's, as everywhere in the field contract: `onchange` reports `null` for text that is not a date, month or time as the field asks (so a complete day is not a month in a month field), and the application shows its explanation as the field's `error`, which is announced once.

## Edge cases

- A date has a four-digit year from 0001 to 9999; the month and day may be written without their leading zero (`2026-3-5` becomes `2026-03-05`). A day the month does not have, such as `2026-02-30`, is not a date.
- With `granularity="month"`, DateInput takes a month as `YYYY-MM` with the same years; the month may drop its leading zero (`2026-3` becomes `2026-03`), and a full date such as `2026-03-05` is not a month.
- A time runs from `00:00` to `23:59`; `9:05` becomes `09:05`, and `24:00` is not a time.
- Dates are plain calendar dates and times plain wall-clock times, with no time zone: the application decides which zone they are in.
- A form reset returns the text and its bound value to the value it started with. It reports no change, so an error the application shows stays until the application clears it.
