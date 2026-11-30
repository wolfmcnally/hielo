<script lang="ts">
  import CalendarGrid from '../src/lib/date/CalendarGrid.svelte';
  import DateInput from '../src/lib/date/DateInput.svelte';
  import TimeInput from '../src/lib/date/TimeInput.svelte';
  import DatePicker from '../src/lib/date/DatePicker.svelte';
  import DateRangePicker from '../src/lib/date/DateRangePicker.svelte';
  import FormField from '../src/lib/form/FormField.svelte';
  import HieloLocale from '../src/lib/locale/HieloLocale.svelte';

  let {
    probe,
    locale,
    startOfWeek,
  }: {
    probe: 'pickers' | 'inputs' | 'restricted' | 'restricted-range' | 'grid';
    locale?: string;
    startOfWeek?: number | undefined;
  } = $props();
</script>

{#if probe === 'pickers'}
  <FormField label="Due date" error="Enter a real date">
    <DatePicker value="2026-11-25" />
  </FormField>
  <FormField label="Report period" group>
    <DateRangePicker
      timeZone="Europe/Paris"
      value={{ type: 'absolute', start: '2026-11-01T00:00', end: '2026-11-07T23:59' }}
    />
  </FormField>
{:else if probe === 'restricted'}
  <FormField label="Disabled date">
    <DatePicker name="disabledDate" value="2026-11-25" disabled />
  </FormField>
  <FormField label="Read-only date">
    <DatePicker name="readonlyDate" value="2026-11-25" readonly />
  </FormField>
{:else if probe === 'restricted-range'}
  <FormField label="Disabled report period" group>
    <DateRangePicker timeZone="Europe/Paris" disabled />
  </FormField>
  <FormField label="Read-only report period" group>
    <DateRangePicker
      timeZone="Europe/Paris"
      value={{ type: 'relative', amount: 1, unit: 'day' }}
      readonly
    />
  </FormField>
{:else if probe === 'inputs'}
  <FormField label="Date">
    <DateInput name="date" value="2026-11-25" readonly />
  </FormField>
  <FormField label="Time">
    <TimeInput name="time" value="09:05" readonly />
  </FormField>
{:else}
  <HieloLocale {locale}>
    <CalendarGrid {startOfWeek} focusDate="2026-11-17" today="2026-11-25" onselect={() => {}} />
  </HieloLocale>
{/if}
