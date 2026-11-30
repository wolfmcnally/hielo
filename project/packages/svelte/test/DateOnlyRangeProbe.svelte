<script lang="ts">
  import DateRangePicker from '../src/lib/date/DateRangePicker.svelte';
  import type { DateRange } from '../src/lib/date/date.js';
  import FormField from '../src/lib/form/FormField.svelte';

  let range = $state<DateRange>({
    type: 'absolute',
    start: '2026-03-08T09:15',
    end: '2026-03-09T13:30',
  });
  let validated = $state<DateRange>();
  let changes = $state(0);

  function validate(candidate: DateRange) {
    validated = candidate;
    return undefined;
  }
</script>

<FormField group label="Report dates">
  <DateRangePicker
    dateOnly
    timeZone="America/New_York"
    bind:value={range}
    dateDisabledReason={(date) => (date === '2026-03-10' ? 'No report for this date' : undefined)}
    {validate}
    onchange={() => (changes += 1)}
  />
</FormField>
<output data-testid="applied-range">{JSON.stringify(range)}</output>
<output data-testid="validated-range">{JSON.stringify(validated)}</output>
<output data-testid="changes">{changes}</output>
