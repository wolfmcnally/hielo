<script lang="ts">
  import DateInput from '../src/lib/date/DateInput.svelte';
  import DatePicker from '../src/lib/date/DatePicker.svelte';
  import FormField from '../src/lib/form/FormField.svelte';
  import HieloLocale from '../src/lib/locale/HieloLocale.svelte';
</script>

<form>
  <FormField label="Delivery date" controlId="delivery-date" constraint="Use YYYY-MM-DD">
    <DatePicker name="delivery" placeholder="2026-11-25" />
  </FormField>
  <FormField label="Default picker" controlId="default-date">
    <DatePicker name="default" />
  </FormField>
  <FormField label="Date without a hint" controlId="empty-date">
    <DateInput name="no-hint" placeholder="" />
  </FormField>
  <HieloLocale messages={{ dates: { monthFormat: 'AAAA-MM' } }}>
    <FormField label="Billing month" controlId="month-date">
      <DateInput name="billing" granularity="month" />
    </FormField>
  </HieloLocale>
</form>
