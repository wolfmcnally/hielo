<script lang="ts">
  import ControlGroup from '../src/lib/form/ControlGroup.svelte';
  import FormField from '../src/lib/form/FormField.svelte';
  import Input from '../src/lib/form/Input.svelte';
  import RadioGroup from '../src/lib/form/RadioGroup.svelte';

  let controlId = $state('server-name');
  const options = [{ value: 'standard', label: 'Standard' }];
</script>

<FormField
  label="System name"
  {controlId}
  description="DNS address"
  constraint="Use ASCII"
  characterCountText="12 characters left"
  error="Reserved name"
>
  <Input />
</FormField>
<FormField label="Zone" controlId="" description="Placement">
  <Input />
</FormField>
<FormField label="Access choices" controlId="custom-group" description="Access scope" group>
  <ControlGroup><button type="button">Review</button></ControlGroup>
</FormField>
<FormField label="Primary plan" controlId="plan-choices" description="Choose a plan" group>
  <RadioGroup {options} id="standalone-plan" />
</FormField>
<FormField label="Backup plan" description="Choose a backup" group>
  <RadioGroup {options} />
</FormField>
<FormField label="Fallback plan" controlId="" description="Choose a fallback" group>
  <RadioGroup {options} />
</FormField>
<button type="button" onclick={() => (controlId = 'renamed-server')}>Rename field ID</button>
