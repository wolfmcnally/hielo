<!--
  A form built from every form control. Without scripts it submits natively (a GET to the same
  page); with scripts the application validates on submit and shows what the form would send.
-->
<script lang="ts">
  import {
    Button,
    Checkbox,
    ControlGroup,
    Form,
    FormField,
    Header,
    Input,
    RadioGroup,
    Slider,
    Textarea,
    Toggle,
  } from '@wolfmcnally/hielo';

  import { useDemoCopy } from '../../../../docs/examples/locale/demo-copy.js';

  let {
    hideReplicaFill = false,
    showReplicaReferences = false,
  }: { hideReplicaFill?: boolean; showReplicaReferences?: boolean } = $props();

  const copy = useDemoCopy('primitives.form');

  const regions = $derived([
    { value: 'eu-west', label: copy('ireland', 'Europe (Ireland)') },
    {
      value: 'us-east',
      label: copy('virginia', 'US East (Virginia)'),
      description: copy('lowest', 'Lowest cost'),
    },
    { value: 'ap-south', label: copy('mumbai', 'Asia Pacific (Mumbai)'), disabled: true },
  ]);

  const replicationModes = $derived([
    { value: 'async', label: copy('async', 'Asynchronous replication') },
    { value: 'sync', label: copy('sync', 'Synchronous replication') },
    { value: 'off', label: copy('policyDisabled', 'Replicas disabled by policy'), disabled: true },
  ]);

  const replicationDetails: Record<string, string> = $derived({
    async: copy('asyncDetail', 'Writes return at once; replicas catch up within seconds.'),
    sync: copy('syncDetail', 'Every write waits until its replica has it.'),
  });

  // The middle option is chosen, so the arrow keys meet a disabled radio either way.
  const storageClasses = $derived([
    { value: 'deep-frozen', label: copy('deepFrozen', 'Deep-frozen') },
    { value: 'raw', label: copy('raw', 'Raw') },
    { value: 'archive', label: copy('archive', 'Archive') },
  ]);

  // A compact choice with no visible caption, named by its ariaLabel; nothing is chosen yet.
  const sortOrders = $derived([
    { value: 'name', label: copy('name', 'Name') },
    { value: 'size', label: copy('size', 'Size') },
    { value: 'modified', label: copy('modified', 'Last modified') },
  ]);

  let replication = $state('async');
  const replicaReferences = $derived([
    { value: 1, label: copy('replicaMinimum', 'Minimum allowed by policy') },
    { value: 3 },
    { value: 5, label: copy('replicaMaximum', 'Maximum allowed by policy') },
  ]);

  let storageLocked = $state(true);
  let replicas = $state(3);
  let replicaWrites = $state(0);
  let committedReplicas = $state<number | undefined>();
  let showReplicaGuidance = $state(false);

  let name = $state('');
  let notes = $state('');
  let region = $state<string | undefined>('eu-west');
  let locking = $state(false);
  let publicAccess = $state(true);
  // Not a whole number of weeks from 1: the slider settles it on its step, to 29.
  let retention = $state(30);
  let invalidName = $state(false);
  let submitted = $state('');
  let prefix = $state('logs/');
  let committedPrefix = $state('logs/');

  const nameWarning = $derived(
    name.startsWith('test')
      ? copy('testWarning', 'Test stations are removed after a week.')
      : undefined,
  );

  function submit(event: SubmitEvent & { currentTarget: HTMLFormElement }) {
    event.preventDefault();
    invalidName = !/^[a-z0-9-]{3,63}$/.test(name);
    submitted = invalidName
      ? ''
      : new URLSearchParams(new FormData(event.currentTarget) as unknown as string[][]).toString();
  }
</script>

<Form
  aria-labelledby="station-form-heading"
  method="get"
  onsubmit={submit}
  onreset={() => (invalidName = false)}
  error={invalidName
    ? copy('formError', 'Fix the highlighted field to add the station.')
    : undefined}
  errorIconAriaLabel={copy('submissionBlocked', 'Submission blocked')}
>
  {#snippet header()}
    <Header level={2} headingId="station-form-heading">{copy('addStation', 'Add station')}</Header>
  {/snippet}
  <FormField
    label={copy('station', 'Station')}
    description={copy('unique', 'Unique within your account.')}
    constraint={copy('nameConstraint', '3 to 63 lowercase letters, digits or hyphens.')}
    error={invalidName
      ? copy('nameError', 'Use 3 to 63 lowercase letters, digits or hyphens')
      : undefined}
    warning={nameWarning}
  >
    <Input name="name" bind:value={name} autocomplete="off" />
  </FormField>
  <FormField label={copy('notes', 'Notes')} constraint={copy('optional', 'Optional.')}>
    <Textarea name="notes" bind:value={notes} />
  </FormField>
  <FormField group controlId="station-region-choices" label={copy('region', 'Region')}>
    <RadioGroup name="region" options={regions} bind:value={region} />
  </FormField>
  <FormField
    group
    label={copy('protection', 'Protection')}
    description={copy('canChange', 'Both can be changed later.')}
  >
    <ControlGroup>
      <Checkbox
        name="versioning"
        value="on"
        checked
        label={copy('keepVersions', 'Keep every version')}
      />
      <Checkbox
        name="locking"
        value="on"
        bind:checked={locking}
        label={copy('lockObjects', 'Lock objects against deletion')}
      />
    </ControlGroup>
  </FormField>
  <FormField
    label={copy('public', 'Public access')}
    description={copy('anyone', 'Anyone with a link can read objects.')}
  >
    <Toggle name="public" bind:checked={publicAccess} />
  </FormField>
  <FormField
    label={copy('retention', 'Retention (days)')}
    description={copy('weeks', 'In whole weeks.')}
  >
    <Slider name="retention" min={1} max={365} step={7} bind:value={retention} />
  </FormField>
  {#snippet actions()}
    <Button type="reset">{copy('reset', 'Reset')}</Button>
    <Button type="submit" variant="primary">{copy('addStation', 'Add station')}</Button>
  {/snippet}
</Form>
<p>
  {copy('values', 'Values:')}
  <span data-testid="form-values">
    {JSON.stringify({ name, notes, region, locking, publicAccess, retention })}
  </span>
</p>
<p>{copy('submitted', 'Submitted:')} <span data-testid="form-submitted">{submitted}</span></p>

<Form>
  <FormField group label={copy('replication', 'Replication mode')}>
    <RadioGroup
      name="replication"
      options={replicationModes}
      bind:value={replication}
      direction="horizontal"
      ariaControls="replication-detail"
    />
  </FormField>
  <p id="replication-detail">{replicationDetails[replication]}</p>
  <FormField
    group
    label={copy('readingState', 'Reading state')}
    description={copy('retentionPolicy', "Set by the account's retention policy.")}
  >
    <RadioGroup name="storage" options={storageClasses} value="raw" readonly={storageLocked} />
  </FormField>
  <FormField
    label={copy('replicaCount', 'Replica count')}
    description={copy('retentionPolicy', "Set by the account's retention policy.")}
  >
    <Slider
      name="replicas"
      min={1}
      max={5}
      bind:value={
        () => replicas,
        (value) => {
          replicas = value;
          replicaWrites += 1;
        }
      }
      readonly={storageLocked}
      tickMarks
      hideFillLine={hideReplicaFill}
      referenceValues={showReplicaReferences ? replicaReferences : undefined}
      onchange={(value) => (committedReplicas = value)}
    />
  </FormField>
  <FormField group label={copy('public', 'Public access')}>
    <ControlGroup direction="auto">
      <Checkbox label={copy('raw', 'Raw')} />
      <Checkbox label={copy('archive', 'Archive')} />
    </ControlGroup>
  </FormField>
  <Checkbox bind:checked={storageLocked} label={copy('locked', 'Locked by policy')} />
  <Button onclick={() => (replicas = 5)}>{copy('maxPolicy', 'Apply the policy maximum')}</Button>
  <FormField group label={copy('replicaRegions', 'Replica regions')}>
    <ControlGroup direction="horizontal" joined>
      <Checkbox name="replica" value="eu" label={copy('replicateEurope', 'Replicate to Europe')} />
      <Checkbox name="replica" value="us" label={copy('replicateUs', 'Replicate to US')} />
      <Checkbox
        name="replica"
        value="ap"
        label={copy('replicateAsia', 'Replicate to Asia Pacific')}
      />
      {#snippet action()}
        <Button type="button" onclick={() => (showReplicaGuidance = true)}>
          {copy('replicaHelp', 'Replica help')}
        </Button>
      {/snippet}
    </ControlGroup>
  </FormField>
  {#if showReplicaGuidance}
    <p>{copy('replicaGuidance', 'Choose the regions that should keep a copy of your data.')}</p>
  {/if}
  {#snippet actions()}
    <Button type="reset">{copy('restore', 'Restore defaults')}</Button>
  {/snippet}
</Form>
<p>
  {copy('replicas', 'Replicas:')} <span data-testid="replicas-value">{replicas}</span>{copy(
    'written',
    ', written',
  )}
  <span data-testid="replicas-writes">{replicaWrites}</span>
  {copy('timesCommitted', 'times; last committed:')}
  <span data-testid="replicas-committed">{committedReplicas ?? copy('none', 'none')}</span>
</p>

<Form method="get" aria-label={copy('replicaRegions', 'Replica regions')}>
  <FormField
    group
    inlineLabel
    controlId="compact-regions"
    label={copy('compactRegions', 'Destination regions')}
    description={copy(
      'replicaGuidance',
      'Choose the regions that should keep a copy of your data.',
    )}
    warning={copy('compactRegionWarning', 'Regional charges may apply.')}
  >
    {#snippet info()}
      <a href="#compact-region-guidance">{copy('replicaHelp', 'Replica help')}</a>
    {/snippet}
    <ControlGroup direction="horizontal">
      <Checkbox
        name="destination"
        value="eu"
        label={copy('replicateEurope', 'Replicate to Europe')}
        description={copy('lowest', 'Lowest cost')}
        checked
      />
      <Checkbox name="destination" value="us" label={copy('replicateUs', 'Replicate to US')} />
      <Checkbox
        name="destination"
        value="ap"
        label={copy('replicateAsia', 'Replicate to Asia Pacific')}
        checked
        disabled
      />
    </ControlGroup>
  </FormField>
  <p id="compact-region-guidance">
    {copy('canChange', 'Both can be changed later.')}
  </p>
  {#snippet actions()}
    <Button type="reset">{copy('compactRegionReset', 'Reset destinations')}</Button>
    <Button type="submit" variant="primary">
      {copy('compactRegionSubmit', 'Save destinations')}
    </Button>
  {/snippet}
</Form>

<Form>
  <FormField
    label={copy('prefix', 'Object prefix')}
    description={copy('prefixDetail', 'Lists only objects whose keys start with it.')}
    inlineLabel
  >
    <Input
      name="prefix"
      bind:value={prefix}
      clearLabel={copy('clearPrefix', 'Clear prefix')}
      onchange={() => (committedPrefix = prefix)}
    />
  </FormField>
</Form>
<p>
  {copy('prefixStatus', 'Prefix:')} <span data-testid="prefix-value">{prefix}</span>{copy(
    'lastCommitted',
    '; last committed:',
  )}
  <span data-testid="prefix-committed">{committedPrefix}</span>
</p>

<Form>
  <FormField
    label={copy('stationPolicy', 'Station policy')}
    description={copy('json', 'A JSON document.')}
  >
    <Textarea name="policy" rows={6} resize="none" spellcheck={false} />
  </FormField>
</Form>

<Form>
  <FormField
    label={copy('summary', 'Summary')}
    description={copy('resize', 'Drag the corner to make it wider or taller.')}
  >
    <Textarea name="summary" resize="both" />
  </FormField>
</Form>

<Form>
  <RadioGroup
    id="sort-order"
    ariaLabel={copy('sort', 'Sort order')}
    name="sort"
    options={sortOrders}
    direction="horizontal"
    required
  />
  <Button type="reset" aria-controls="sort-order">{copy('clearSort', 'Clear sort order')}</Button>
</Form>
