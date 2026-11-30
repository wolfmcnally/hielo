<script lang="ts">
  import FormField from '../src/lib/form/FormField.svelte';
  import RadioGroup from '../src/lib/form/RadioGroup.svelte';

  let {
    value = 'us-east',
    bare = false,
    ...rest
  }: {
    value?: string;
    /** Render the group without a FormField. */
    bare?: boolean;
    direction?: 'vertical' | 'horizontal';
    disabled?: boolean;
    readonly?: boolean;
    ariaControls?: string;
    ariaLabel?: string;
    id?: string;
  } = $props();

  const options = [
    { value: 'us-east', label: 'US East (Virginia)', description: 'Primary region' },
    { value: 'eu-west', label: 'Europe (Ireland)' },
    { value: 'us-west', label: 'US West (Oregon)' },
  ];
</script>

<form>
  {#if bare}
    <RadioGroup {options} {value} {...rest} required />
  {:else}
    <FormField label="Region" description="Choose where data lives" group>
      <RadioGroup {options} {value} {...rest} name="region" required />
    </FormField>
  {/if}
  <button type="submit">Save</button>
  <button type="reset">Reset</button>
</form>
