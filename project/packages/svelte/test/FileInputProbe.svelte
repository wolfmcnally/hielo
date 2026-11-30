<script lang="ts">
  import FileInput from '../src/lib/file/FileInput.svelte';
  import FormField from '../src/lib/form/FormField.svelte';

  let { triggerText }: { triggerText?: string | undefined } = $props();
</script>

<form>
  <FormField label="Report attachment" constraint="PDF files" error="Attach the report">
    <FileInput name="report" accept="application/pdf" required multiple {triggerText} />
  </FormField>
</form>
