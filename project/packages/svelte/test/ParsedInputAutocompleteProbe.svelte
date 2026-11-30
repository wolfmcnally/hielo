<script lang="ts">
  import DateInput from '../src/lib/date/DateInput.svelte';
  import TimeInput from '../src/lib/date/TimeInput.svelte';
  import FormField from '../src/lib/form/FormField.svelte';
</script>

<form>
  <FormField label="Start time" controlId="start" description="Local office time">
    <TimeInput name="start" value="08:00" autocomplete="on" />
  </FormField>
  <FormField label="End time" controlId="end">
    <TimeInput name="end" value="17:00" />
  </FormField>
  <FormField label="Locked time" controlId="locked">
    <TimeInput name="locked" value="12:00" autocomplete="on" readonly />
  </FormField>
  <FormField label="Date" controlId="day">
    <DateInput name="day" value="2026-11-25" />
  </FormField>
</form>
