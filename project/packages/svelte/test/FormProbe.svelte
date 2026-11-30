<script lang="ts">
  import Checkbox from '../src/lib/primitives/Checkbox.svelte';
  import ControlGroup from '../src/lib/form/ControlGroup.svelte';
  import Form from '../src/lib/form/Form.svelte';
  import FormField from '../src/lib/form/FormField.svelte';
  import HieloLocale from '../src/lib/locale/HieloLocale.svelte';
  import Input from '../src/lib/form/Input.svelte';
  import RadioGroup from '../src/lib/form/RadioGroup.svelte';
  import Slider from '../src/lib/form/Slider.svelte';
  import Textarea from '../src/lib/form/Textarea.svelte';
  import Toggle from '../src/lib/form/Toggle.svelte';

  export type Bare = 'Input' | 'Textarea' | 'RadioGroup' | 'Toggle' | 'Slider' | 'ControlGroup';

  let {
    probe,
    bare,
    description,
    withInfo,
    withActions,
    withSecondaryActions,
    formatValue,
    constraint,
    characterCountText,
    error,
    errorIconAriaLabel,
    warning,
  }: {
    probe:
      | 'form'
      | 'input'
      | 'renamed'
      | 'groups'
      | 'slider'
      | 'bare'
      | 'input-in-group'
      | 'radios-in-single';
    bare?: Bare;
    description?: string;
    withInfo?: boolean;
    withActions?: boolean;
    withSecondaryActions?: boolean;
    formatValue?: (value: number) => string;
    constraint?: string;
    characterCountText?: string;
    error?: string;
    errorIconAriaLabel?: string;
    warning?: string;
  } = $props();

  // A JavaScript caller's own name for a text control, which the types refuse.
  const renamed = { 'aria-label': 'Other', 'aria-labelledby': 'elsewhere' } as object;

  const options = [
    { value: 'eu', label: 'Europe' },
    { value: 'us', label: 'United States', description: 'Lowest latency here' },
  ];
</script>

{#snippet info()}<button type="button">Field help</button>{/snippet}

{#if probe === 'form'}
  {#snippet actions()}<button type="submit">Save</button>{/snippet}
  {#snippet secondaryActions()}<button type="reset">Reset</button>{/snippet}
  <HieloLocale locale="de-DE" messages={{ fields: { error: 'Fehler' } }}>
    <Form
      id="edit"
      method="get"
      {error}
      {errorIconAriaLabel}
      actions={withActions ? actions : undefined}
      secondaryActions={withSecondaryActions ? secondaryActions : undefined}
    >
      <FormField label="Name"><Input name="name" value="a" /></FormField>
    </Form>
  </HieloLocale>
{:else if probe === 'input'}
  <FormField
    label="Name"
    info={withInfo ? info : undefined}
    {description}
    {constraint}
    {characterCountText}
    {error}
    {warning}
  >
    <Input name="name" value="a" />
  </FormField>
{:else if probe === 'renamed'}
  <FormField label="Name">
    <Input {...renamed} />
  </FormField>
  <FormField label="Notes">
    <Textarea {...renamed} />
  </FormField>
{:else if probe === 'slider'}
  <FormField label="Ratio">
    <Slider name="ratio" min={0} max={0.3} step={0.1} value={0.31} {formatValue} />
  </FormField>
  <HieloLocale locale="de-DE">
    <FormField label="Anteil">
      <Slider name="anteil" min={0} max={0.3} step={0.1} value={0.3} />
    </FormField>
  </HieloLocale>
{:else if probe === 'groups'}
  <FormField
    group
    label="Region"
    info={withInfo ? info : undefined}
    description="Where data lives"
    {error}
  >
    <RadioGroup {options} value="us" name="region" required />
  </FormField>
  <FormField group label="Features" description="Optional extras" {warning}>
    <ControlGroup><Checkbox label="Versioning" /></ControlGroup>
  </FormField>
{:else if probe === 'input-in-group'}
  <FormField group label="Name"><Input /></FormField>
{:else if probe === 'radios-in-single'}
  <FormField label="Region"><RadioGroup {options} /></FormField>
{:else if bare === 'Input'}
  <Input />
{:else if bare === 'Textarea'}
  <Textarea />
{:else if bare === 'RadioGroup'}
  <RadioGroup options={[]} />
{:else if bare === 'Toggle'}
  <Toggle />
{:else if bare === 'Slider'}
  <Slider />
{:else}
  <ControlGroup>x</ControlGroup>
{/if}
