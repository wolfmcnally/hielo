<script lang="ts">
  import Autosuggest from '../src/lib/choice/Autosuggest.svelte';
  import Multiselect from '../src/lib/choice/Multiselect.svelte';
  import type { PickerStatus } from '../src/lib/choice/options.js';
  import Select from '../src/lib/choice/Select.svelte';
  import FormField from '../src/lib/form/FormField.svelte';

  export type Control = 'Select' | 'Multiselect' | 'Autosuggest';

  let {
    control,
    bare = false,
    status,
  }: {
    control: Control;
    bare?: boolean;
    status?: PickerStatus;
  } = $props();

  const options = [{ value: 'eu', label: 'Europe' }];
</script>

{#snippet one()}
  {#if control === 'Select'}
    <Select {options} />
  {:else if control === 'Multiselect'}
    <Multiselect {options} />
  {:else}
    <Autosuggest
      {options}
      {status}
      value={status === 'loading-more' ? 'eur' : undefined}
      enteredTextLabel={(text) => `Use ${text}`}
    />
  {/if}
{/snippet}

{#if bare}
  {@render one()}
{:else}
  <FormField label="Region" description="Where it runs" error="Choose a region">
    {@render one()}
  </FormField>
{/if}
