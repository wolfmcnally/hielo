<script lang="ts">
  import DateRangePicker from '../src/lib/date/DateRangePicker.svelte';
  import type { DateRange } from '../src/lib/date/date.js';
  import FormField from '../src/lib/form/FormField.svelte';

  let { validate }: { validate: (range: DateRange) => string | undefined } = $props();
  let range = $state<DateRange>({
    type: 'absolute',
    start: '2026-11-20T00:00',
    end: '2026-11-22T23:59',
  });
  let changes = $state(0);
</script>

<FormField label="Report period" group>
  <DateRangePicker timeZone="UTC" bind:value={range} {validate} onchange={() => (changes += 1)} />
</FormField>
<output data-testid="applied-range">{JSON.stringify(range)}</output>
<output data-testid="changes">{changes}</output>
