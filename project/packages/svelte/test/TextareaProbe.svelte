<script lang="ts">
  import FormField from '../src/lib/form/FormField.svelte';
  import Textarea from '../src/lib/form/Textarea.svelte';

  let {
    resize,
    spellcheck,
  }: { resize?: 'vertical' | 'none' | 'horizontal' | 'both'; spellcheck?: boolean } = $props();
</script>

<FormField label="Station policy" description="JSON." error="Not valid JSON">
  <Textarea
    name="policy"
    placeholder="Paste a policy"
    required
    value="allow"
    {resize}
    {spellcheck}
  />
</FormField>
