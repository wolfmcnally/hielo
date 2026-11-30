<script lang="ts">
  import Autosuggest from '../src/lib/choice/Autosuggest.svelte';
  import Multiselect from '../src/lib/choice/Multiselect.svelte';
  import Select from '../src/lib/choice/Select.svelte';
  import type { ChoiceOption } from '../src/lib/choice/options.js';
  import FormField from '../src/lib/form/FormField.svelte';

  const options: ChoiceOption[] = [
    { value: 'first-id', label: 'Alpha report', description: 'First option' },
    { value: 'locked-id', label: 'Beta report', disabled: true, disabledReason: 'No access' },
  ];
  let submitted = $state('');
</script>

{#snippet optionLabel(option: ChoiceOption)}
  <strong>{option.disabled ? 'Blocked display' : 'Custom display'}</strong>
{/snippet}

<form
  onsubmit={(event) => {
    event.preventDefault();
    submitted = JSON.stringify(Object.fromEntries(new FormData(event.currentTarget)));
  }}
>
  <FormField label="Select report">
    <Select name="select" {options} {optionLabel} />
  </FormField>
  <FormField label="Choose reports">
    <Multiselect name="multi" {options} {optionLabel} />
  </FormField>
  <FormField label="Find reports">
    <Autosuggest name="search" {options} {optionLabel} />
  </FormField>
  <button type="submit">Submit</button>
</form>
<output>{submitted}</output>
