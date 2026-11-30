<script lang="ts">
  import Select from '../src/lib/choice/Select.svelte';
  import type { ChoiceOption } from '../src/lib/choice/options.js';
  import FormField from '../src/lib/form/FormField.svelte';

  const options: ChoiceOption[] = [
    { value: 'first-id', label: 'Alpha report' },
    { value: 'next-id', label: 'Beta report' },
  ];
  let submitted = $state('');
</script>

{#snippet selectedContent(option: ChoiceOption)}
  <strong>Custom {option.value}</strong>
{/snippet}

<form
  onsubmit={(event) => {
    event.preventDefault();
    submitted = JSON.stringify(Object.fromEntries(new FormData(event.currentTarget)));
  }}
>
  <FormField label="Select report" description="Select a suitable report">
    <Select name="select" {options} selected={options[0]} {selectedContent} />
  </FormField>
  <FormField label="Filter report">
    <Select name="filter" {options} selected={options[0]} filtering="auto" {selectedContent} />
  </FormField>
  <FormField label="Empty report">
    <Select name="empty" {options} {selectedContent} />
  </FormField>
  <button type="submit">Submit</button>
</form>
<output>{submitted}</output>
