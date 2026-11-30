<!--
  A RadioGroup whose name changes after mount: a standalone group renamed, then left unnamed, and
  a captioned group given an ariaLabel. Each invalid change refuses into its boundary's fallback.
-->
<script lang="ts">
  import { ErrorBoundary, FormField, RadioGroup } from '@wolfmcnally/hielo';

  const options = [
    { value: 'asc', label: 'Ascending' },
    { value: 'desc', label: 'Descending' },
  ];
  let standalone = $state<string | undefined>('Sort direction');
  let captioned = $state<string | undefined>();
  let controlId = $state('probe-direction');
</script>

{#snippet refusal(error: unknown)}
  <p class="probe-refusal">{(error as Error).message}</p>
{/snippet}

<div class="probe-standalone">
  <ErrorBoundary fallback={refusal}>
    <RadioGroup ariaLabel={standalone} name="direction" {options} />
  </ErrorBoundary>
  <button type="button" onclick={() => (standalone = 'Sort order direction')}>Rename</button>
  <button type="button" onclick={() => (standalone = undefined)}>Clear the name</button>
</div>
<div class="probe-fragment">
  <a href={'#' + controlId}>Jump to the direction choices</a>
  <button type="button" onclick={() => (controlId = 'probe-direction-renamed')}>
    Rename the direction ID
  </button>
  <FormField group label="Direction choices" {controlId}>
    <RadioGroup name="fragment-direction" {options} />
  </FormField>
</div>
<div class="probe-captioned">
  <ErrorBoundary fallback={refusal}>
    <FormField group label="Direction">
      <RadioGroup ariaLabel={captioned} name="captioned" {options} />
    </FormField>
  </ErrorBoundary>
  <button type="button" onclick={() => (captioned = 'Sort direction')}>
    Name the captioned group
  </button>
</div>
