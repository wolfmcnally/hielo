<script lang="ts">
  import DateRangePicker from '../src/lib/date/DateRangePicker.svelte';
  import FormField from '../src/lib/form/FormField.svelte';

  let { mode }: { mode: 'absolute' | 'relative' | undefined } = $props();
</script>

<FormField label="Report period" group>
  <DateRangePicker
    {mode}
    timeZone="Europe/Paris"
    value={{ type: 'relative', amount: 7, unit: 'day' }}
    readonly
  />
</FormField>
