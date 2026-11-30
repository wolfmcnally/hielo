<script lang="ts">
  import FormField from '../src/lib/form/FormField.svelte';
  import Slider from '../src/lib/form/Slider.svelte';

  let {
    referenceText,
    referenceValues,
    readonly,
    disabled,
    tickMarks,
    min = 1,
    max = 30,
    step,
    controlId,
  }: {
    referenceText?: string | undefined;
    referenceValues?: readonly { value: number; label?: string | undefined }[] | undefined;
    readonly?: boolean | undefined;
    disabled?: boolean | undefined;
    tickMarks?: boolean | undefined;
    min?: number | undefined;
    max?: number | undefined;
    step?: number | undefined;
    controlId?: string | undefined;
  } = $props();
</script>

<form>
  <FormField
    {controlId}
    label="Retention (days)"
    description="Choose a retention period."
    constraint="Between 1 and 30 days."
  >
    <Slider
      {min}
      {max}
      {step}
      value={10}
      name="retention"
      {referenceText}
      {referenceValues}
      {readonly}
      {disabled}
      {tickMarks}
    />
  </FormField>
  <button type="reset">Reset</button>
</form>
