<script lang="ts">
  import FormField from '../src/lib/form/FormField.svelte';
  import Input from '../src/lib/form/Input.svelte';
  import { untrack } from 'svelte';

  let {
    attemptWithoutLabel = false,
    initiallyStretched = false,
  }: {
    attemptWithoutLabel?: boolean;
    initiallyStretched?: boolean;
  } = $props();
  let showSecondary = $state(true);
  let stretch = $state(untrack(() => initiallyStretched));
</script>

{#snippet secondary()}
  {#if attemptWithoutLabel}
    <Input name="no-label" />
  {:else}
    <FormField label="Region" controlId="region" description="Compute region">
      <Input name="region" />
    </FormField>
  {/if}
{/snippet}

<FormField
  label="Host"
  controlId="host"
  description="Public DNS name"
  error="Name is reserved"
  secondaryControl={showSecondary ? secondary : undefined}
  {stretch}
>
  <Input name="host" />
</FormField>
<button type="button" onclick={() => (showSecondary = !showSecondary)}>Toggle secondary</button>
<button type="button" onclick={() => (stretch = !stretch)}>Toggle stretch</button>
