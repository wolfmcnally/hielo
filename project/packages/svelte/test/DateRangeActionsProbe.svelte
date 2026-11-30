<script lang="ts">
  import DateRangePicker from '../src/lib/date/DateRangePicker.svelte';
  import type { DateRange } from '../src/lib/date/date.js';
  import FormField from '../src/lib/form/FormField.svelte';
  import Button from '../src/lib/primitives/Button.svelte';

  let range = $state<DateRange>({
    type: 'absolute',
    start: '2026-11-20T07:00',
    end: '2026-11-22T21:00',
  });
  let validated = $state<DateRange>();
  let changes = $state(0);
  const dateDisabledReason = (date: string) =>
    date === '2026-12-05' ? 'That day is unavailable' : undefined;

  function validate(candidate: DateRange) {
    validated = candidate;
    return undefined;
  }
</script>

<FormField group label="Report period">
  <DateRangePicker
    timeZone="Asia/Kathmandu"
    bind:value={range}
    {dateDisabledReason}
    {validate}
    onchange={() => (changes += 1)}
  >
    {#snippet absoluteActions(setDraft)}
      <Button
        onclick={() =>
          setDraft({
            type: 'absolute',
            start: '2026-12-08T09:15',
            end: '2026-12-09T18:30',
          })}
      >
        Use saved dates
      </Button>
      <Button
        onclick={() =>
          setDraft({
            type: 'absolute',
            start: '2026-12-05T09:15',
            end: '2026-12-06T18:30',
          })}
      >
        Use unavailable dates
      </Button>
    {/snippet}
  </DateRangePicker>
</FormField>
<output data-testid="applied-range">{JSON.stringify(range)}</output>
<output data-testid="validated-range">{JSON.stringify(validated)}</output>
<output data-testid="changes">{changes}</output>
