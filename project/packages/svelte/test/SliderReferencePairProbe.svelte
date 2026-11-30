<script lang="ts">
  import FormField from '../src/lib/form/FormField.svelte';
  import Slider from '../src/lib/form/Slider.svelte';
</script>

<FormField controlId="volume" label="Volume">
  <Slider referenceText="Fifty is half." />
</FormField>
<FormField controlId="volume-reference" label="Volume reference">
  <Slider referenceText="Ten is quiet." />
</FormField>
