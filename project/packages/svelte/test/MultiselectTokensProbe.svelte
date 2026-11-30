<script lang="ts">
  import Multiselect from '../src/lib/choice/Multiselect.svelte';
  import FormField from '../src/lib/form/FormField.svelte';

  let {
    hideTokens,
    inlineTokens,
    disabled,
  }: { hideTokens?: boolean; inlineTokens?: boolean; disabled?: boolean } = $props();
  const options = [
    { value: 'first-id', label: 'Alpha' },
    { value: 'next-id', label: 'Beta' },
  ];
  let submitted = $state('');
</script>

<form
  onsubmit={(event) => {
    event.preventDefault();
    submitted = JSON.stringify(new FormData(event.currentTarget).getAll('reports'));
  }}
>
  <FormField label="Reports">
    <Multiselect
      {options}
      {disabled}
      {hideTokens}
      {inlineTokens}
      selected={options}
      name="reports"
      tokenLimit={1}
    />
  </FormField>
  <button type="submit">Submit</button>
  <button type="reset">Reset</button>
</form>
<output>{submitted}</output>
