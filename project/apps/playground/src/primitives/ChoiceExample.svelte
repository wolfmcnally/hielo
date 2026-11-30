<!--
  The choice controls: a Select with groups, a repeated label and a disabled option's reason; a
  Multiselect over simulated server results; an Autosuggest with simulated loading and failure;
  an Autosuggest that offers the typed text itself; a TokenGroup with a limit; a custom picker composed from OptionList; a virtualized
  OptionList of a thousand build agents; a Multiselect of sites long enough to page through;
  and a windowed Select of a thousand hosts between a header and a footer.
-->
<script lang="ts">
  import {
    Autosuggest,
    Button,
    Form,
    FormField,
    Input,
    Multiselect,
    OptionList,
    Select,
    TokenGroup,
    type ChoiceEntry,
    type ChoiceMatchRange,
    type ChoiceOption,
    type ChoiceStatus,
  } from '@wolfmcnally/hielo';

  import { useDemoCopy } from '../../../../docs/examples/locale/demo-copy.js';
  import { createChoiceRequests } from '@wolfmcnally/hielo/state';
  import type { ChoicePage, ChoiceRequest } from '@wolfmcnally/hielo/state';

  const copy = useDemoCopy('primitives.choice');

  const stations: ChoiceOption[] = [
    { value: 'cafe', label: '☕ Café / CAFE\u0301' },
    { value: 'north', label: 'North station', description: 'Cafe service' },
  ];

  const sensorModels = $derived<ChoiceEntry[]>([
    {
      label: copy('recent', 'Recently used'),
      options: [{ value: 'pocket-3', label: 'Pocket 3', description: '2 × Pt100, 1 Hz' }],
    },
    {
      label: copy('general', 'Field sensors'),
      options: [
        {
          value: 'ridge-5-us',
          label: 'Ridge 5',
          description: copy('eastSensors', 'US East, 4 × Pt100'),
        },
        {
          value: 'ridge-5-eu',
          label: 'Ridge 5',
          description: copy('europeSensors', 'Europe, 4 × Pt100'),
        },
        {
          value: 'ridge-pro',
          label: 'Ridge Pro',
          disabled: true,
          disabledReason: copy('unoffered', 'Not offered in this region'),
        },
      ],
    },
    {
      label: copy('fastSensors', 'Fast sensors'),
      options: [{ value: 'beacon-5', label: 'Beacon 5', description: '8 × Pt100, 20 Hz' }],
    },
  ]);
  let sensor = $state<ChoiceOption>();
  let bulkSensors = $state<readonly ChoiceOption[]>([
    { value: 'pocket-3', label: 'Pocket 3' },
    { value: 'ridge-5-us', label: 'Ridge 5 (US)' },
  ]);
  let bulkChanges = $state(0);
  let sensorStatus = $state<ChoiceStatus>();
  let sensorDisabled = $state(false);

  function refreshSensorAccess() {
    sensorStatus = 'error';
    setTimeout(() => (sensorDisabled = true), 1000);
  }

  function reloadSensorCatalog() {
    sensorStatus = 'error';
    setTimeout(() => (sensorStatus = undefined), 1000);
  }

  // People by username, from a simulated directory that refreshes as the text changes and
  // gains a member a minute after it opens; any other typed name can be used as it is.
  const joiner: ChoiceOption = { value: 'kim', label: 'Kim Ito' };
  let joined = $state(false);
  const people = $derived<ChoiceEntry[]>([
    {
      label: copy('team', 'Team'),
      options: [
        { value: 'ana', label: 'Ana Lima', description: copy('platform', 'Platform') },
        { value: 'sam', label: 'Sam Okafor' },
        { value: 'samira', label: 'Samira Haddad' },
        ...(joined ? [joiner] : []),
      ],
    },
    {
      label: copy('former', 'Former'),
      options: [
        { value: 'lee', label: 'L. Park', disabled: true, disabledReason: copy('left', 'Left') },
      ],
    },
  ]);
  $effect(() => {
    const timer = setTimeout(() => (joined = true), 60_000);
    return () => clearTimeout(timer);
  });
  let assignee = $state('');
  let assigneeStatus = $state<ChoiceStatus>();
  let assigned = $state<ChoiceOption>();
  $effect(() => {
    void assignee;
    assigneeStatus = 'loading';
    const timer = setTimeout(() => (assigneeStatus = undefined), 150);
    return () => clearTimeout(timer);
  });

  const pagedRegions = [
    { value: 'eu-west-1', label: 'Europe (Ireland)' },
    { value: 'eu-west-2', label: 'Europe (London)' },
    { value: 'eu-west-3', label: 'Europe (Paris)' },
    { value: 'us-west-2', label: 'US West (Oregon)' },
  ];
  let failNextRegionPage = true;

  async function loadPagedRegions(
    { text, cursor }: ChoiceRequest,
    signal: AbortSignal,
  ): Promise<ChoicePage> {
    await new Promise((resolve) => setTimeout(resolve, 350));
    signal.throwIfAborted();
    const query = text.trim().toLowerCase();
    const matches = pagedRegions.filter(({ label }) => label.toLowerCase().includes(query));
    if (cursor === undefined) {
      return { options: matches.slice(0, 2), ...(matches.length > 2 ? { nextCursor: '2' } : {}) };
    }
    if (failNextRegionPage) {
      failNextRegionPage = false;
      throw new Error('Simulated continuation failure');
    }
    // Deliberately overlap the page boundary, as a moving directory may do.
    return { options: matches.slice(Number(cursor) - 1) };
  }

  // Tags come from a simulated server that filters by the typed text.
  const allTags = ['env:prod', 'env:staging', 'team:storage', 'team:compute', 'cost:shared'];
  const tagOption = (tag: string): ChoiceOption => ({ value: tag, label: tag });
  let tags = $state<readonly ChoiceOption[]>([tagOption('env:prod')]);
  let continueAfterTagChoice = $state(false);
  let finishTagContinuation: (() => void) | undefined;
  const tagRequests = createChoiceRequests({
    limit: 5,
    createAbortHandle: () => new AbortController(),
    async load({ text, cursor }) {
      if (cursor !== undefined) {
        return new Promise<ChoicePage>((resolve) => {
          finishTagContinuation = () => resolve({ options: [tagOption('team:network')] });
        });
      }
      await new Promise((resolve) => setTimeout(resolve, 150));
      return {
        options: allTags.filter((tag) => tag.includes(text.trim())).map(tagOption),
        ...(text === '' ? { nextCursor: 'more-tags' } : {}),
      };
    },
  });
  let tagState = $state.raw(tagRequests.state);
  $effect(() => {
    const unsubscribe = tagRequests.subscribe((state) => {
      tagState = state;
    });
    tagRequests.refresh();
    return () => {
      unsubscribe();
      tagRequests.dispose();
    };
  });
  const tagResults = $derived(tagState.options);
  const tagStatus = $derived(
    tagState.status === 'loading' ||
      tagState.status === 'error' ||
      tagState.status === 'loading-more'
      ? tagState.status
      : undefined,
  );

  function filterTags(text: string) {
    tagRequests.setQuery(text);
  }
  function continueOnTagChange() {
    if (continueAfterTagChoice) {
      continueAfterTagChoice = false;
      tagRequests.loadMore();
    }
  }
  function completeTagContinuation() {
    finishTagContinuation?.();
    finishTagContinuation = undefined;
  }

  // Regions load after each change of the text; the next load can be made to fail.
  const regions = $derived<ChoiceOption[]>([
    { value: 'eu-west-1', label: copy('ireland', 'Europe (Ireland)') },
    { value: 'eu-central-1', label: copy('frankfurt', 'Europe (Frankfurt)') },
    { value: 'us-east-1', label: copy('virginia', 'US East (Virginia)') },
  ]);
  let region = $state('');
  let settledRegionQuery = $state<string | null>(null);
  const regionResults = $derived.by(() => {
    const query = settledRegionQuery;
    if (query === null) return [];
    const search = query.toLocaleLowerCase();
    return regions.filter(({ label }) => label.toLocaleLowerCase().includes(search));
  });
  let regionStatus = $state<ChoiceStatus>();
  let failNext = $state(false);
  let regionTimer: ReturnType<typeof setTimeout> | undefined;
  function loadRegions(text: string) {
    clearTimeout(regionTimer);
    regionStatus = 'loading';
    settledRegionQuery = null;
    regionTimer = setTimeout(() => {
      if (failNext) {
        failNext = false;
        regionStatus = 'error';
        return;
      }
      settledRegionQuery = text;
      regionStatus = undefined;
    }, 300);
  }
  $effect(() => loadRegions(region));

  let submitted = $state('');
  function submit(event: SubmitEvent & { currentTarget: HTMLFormElement }) {
    event.preventDefault();
    submitted = new URLSearchParams(
      new FormData(event.currentTarget) as unknown as string[][],
    ).toString();
  }

  const labelOptions = $derived([
    { id: 'l1', label: 'draft', description: copy('setByYou', 'Set by you') },
    { id: 'l2', label: 'draft', description: copy('setByRule', 'Set by a rule') },
    { id: 'l3', label: 'locked', disabled: true },
    { id: 'l4', label: 'archive' },
    { id: 'l5', label: 'review' },
  ]);
  let dismissedLabels = $state<string[]>([]);
  const labels = $derived(labelOptions.filter(({ id }) => !dismissedLabels.includes(id)));

  const owners = $derived<ChoiceOption[]>([
    { value: 'owner-1', label: 'Ana Silva', description: copy('storage', 'Storage') },
    { value: 'owner-2', label: 'Bo Chen', description: copy('ownerCompute', 'Compute') },
    { value: 'owner-3', label: 'Bo Chen', description: copy('billing', 'Billing') },
    {
      value: 'owner-4',
      label: 'Dee Patel',
      disabled: true,
      disabledReason: copy('leave', 'On leave'),
    },
  ]);
  let ownerQuery = $state('');
  let owner = $state<string | undefined>('owner-2');
  let ownerStatus = $state<ChoiceStatus>();
  const ownerEntries = $derived(
    ownerStatus === undefined
      ? owners.filter((entry) =>
          entry.label.toLocaleLowerCase().includes(ownerQuery.toLocaleLowerCase()),
        )
      : [],
  );
  $effect(() => {
    if (ownerStatus === 'loading') {
      const timer = setTimeout(() => (ownerStatus = undefined), 300);
      return () => clearTimeout(timer);
    }
  });

  // A thousand build agents in four pools, the last Windows agent retired: a list that
  // renders only the options in view.
  const agents = $derived<ChoiceEntry[]>(
    ['Linux', 'macOS', 'Windows', 'ARM'].map((pool, g) => ({
      label: copy('pool', '{pool} pool').replace('{pool}', () => pool),
      options: Array.from({ length: 250 }, (_, i) => {
        const value = `agent-${g * 250 + i + 1}`;
        const label = copy('agentName', '{pool} agent {number}')
          .replace('{pool}', () => pool)
          .replace('{number}', String(i + 1));
        return value === 'agent-750'
          ? { value, label, disabled: true, disabledReason: copy('retired', 'Retired') }
          : { value, label };
      }),
    })),
  );
  let agentDirectoryRefreshed = $state(false);
  const agentDirectory = $derived<ChoiceEntry[]>(
    agentDirectoryRefreshed
      ? [
          { value: 'agent', label: copy('buildAgent', 'Build agent') },
          ...agents.flatMap((entry, index) =>
            index === 2 && 'options' in entry
              ? [
                  { ...entry, options: entry.options.slice(0, -5) },
                  { label: copy('recent', 'Recently used'), options: entry.options.slice(-5) },
                ]
              : [entry],
          ),
        ]
      : agents,
  );
  // Thirty sites without filtering, more than fit in one page of the dropdown.
  const sites = $derived<ChoiceOption[]>(
    Array.from({ length: 30 }, (_, i) => ({
      value: `site-${i + 1}`,
      label: copy('site', 'Site {number}').replace('{number}', String(i + 1)),
    })),
  );
  const inlineSites = $derived<ChoiceOption[]>([
    ...sites.slice(0, 2),
    { value: 'ridge', label: 'NorthRidgeEnvironmentalMonitoringStation' },
  ]);
  let chosenSiteValues = $state<string[]>([]);
  const chosenSites = $derived(
    chosenSiteValues.map((value) => sites.find((site) => site.value === value)!),
  );
  // A thousand hosts, a hundred per name from alpha to juliet: typing j reaches juliet-001,
  // nine hundred options down, which the windowed list has not rendered.
  const hosts: ChoiceOption[] = [
    'alpha',
    'bravo',
    'charlie',
    'delta',
    'echo',
    'foxtrot',
    'golf',
    'hotel',
    'india',
    'juliet',
  ].flatMap((name) =>
    Array.from({ length: 100 }, (_, i) => {
      const label = `${name}-${String(i + 1).padStart(3, '0')}`;
      return { value: label, label };
    }),
  );
  let headerSitesReversed = $state(false);
  const headerSites = $derived(headerSitesReversed ? [...sites].reverse() : sites);
  let host = $state<ChoiceOption>();
  // The inventory refresh swaps the first and last hosts and adds a heading above Bravo.
  let refreshed = $state(false);
  const hostResults = $derived<ChoiceEntry[]>(
    refreshed
      ? [
          hosts.at(-1)!,
          ...hosts.slice(1, 100),
          { label: 'Bravo', options: hosts.slice(100, 200) },
          ...hosts.slice(200, -1),
          hosts[0]!,
        ]
      : hosts,
  );
  function refreshHosts() {
    setTimeout(() => (refreshed = true), 1000);
  }
  let agent = $state<string | undefined>();
  // Reloading empties the list for a moment, as a refreshed catalogue would.
  let agentsLoaded = $state(true);
  function reloadAgents() {
    agentsLoaded = false;
    setTimeout(() => (agentsLoaded = true), 500);
  }
  let agentsReordered = $state(false);
  function reorderAgents() {
    setTimeout(() => (agentsReordered = true), 1000);
  }
</script>

<Form method="get" onsubmit={submit}>
  <FormField
    label={copy('sensorModel', 'Sensor model')}
    description={copy('pick', 'Pick by keyboard or pointer.')}
  >
    <Select
      name="sensor"
      options={sensorModels}
      bind:selected={sensor}
      status={sensorStatus}
      disabled={sensorDisabled}
      onretry={() => (sensorStatus = undefined)}
    >
      {#snippet dropdownHeader()}<small>
          {copy('sensorCatalog', 'Sensor catalog')}
        </small>{/snippet}
      {#snippet dropdownFooter()}<small>{copy('varies', 'Models vary by region.')}</small>{/snippet}
      {#snippet optionContent(option: ChoiceOption)}
        {#if option.disabled}<small>{copy('unavailable', 'Unavailable')}</small>{/if}
      {/snippet}
    </Select>
  </FormField>
  <FormField
    label={copy('tags', 'Tags')}
    description={copy('serverResults', 'Results come from the server as you type.')}
  >
    <Multiselect
      name="tags"
      options={tagResults}
      settledQuery={tagState.status === 'ready' ? tagState.text : null}
      bind:selected={tags}
      filtering="manual"
      enableSelectAll
      status={tagStatus}
      onfilter={filterTags}
      onchange={continueOnTagChange}
      tokenLimit={3}
    >
      {#snippet dropdownHeader()}<small>
          {copy('environmentTags', 'Environment tags')}
        </small>{/snippet}
      {#snippet dropdownFooter()}<small>
          {copy('chooseTags', 'Choose any number of tags.')}
        </small>{/snippet}
      {#snippet optionContent(option: ChoiceOption)}
        {#if option.value === 'cost:shared'}<small>{copy('common', 'Common')}</small>{/if}
      {/snippet}
    </Multiselect>
  </FormField>
  <FormField
    label={copy('region', 'Region')}
    description={copy('regionSearch', 'Type to search; the value is the region code.')}
  >
    <Autosuggest
      name="region"
      bind:value={region}
      options={regionResults}
      settledQuery={settledRegionQuery}
      filtering="manual"
      status={regionStatus}
      emptyText={copy('regionEmpty', 'No regions match. Enter a code such as <region-code>.')}
      onretry={() => loadRegions(region)}
    />
  </FormField>
  <FormField
    label={copy('archived', 'Frozen samples')}
    description={copy('disabledSubmit', 'Disabled: submits nothing.')}
  >
    <Select
      name="archived"
      disabled
      options={[{ value: 'deep-frozen', label: copy('deepFrozen', 'Deep-frozen') }]}
      selected={{ value: 'deep-frozen', label: copy('deepFrozen', 'Deep-frozen') }}
    />
  </FormField>
  {#snippet actions()}
    <Button onclick={() => (failNext = true)}>
      {copy('failNext', 'Fail the next region load')}
    </Button>
    <Button onclick={() => setTimeout(() => loadRegions(region), 1000)}>
      {copy('retryRegionsLater', 'Retry the region load in one second')}
    </Button>
    <Button type="reset">{copy('reset', 'Reset')}</Button>
    <Button type="submit" variant="primary">{copy('launch', 'Launch')}</Button>
  {/snippet}
</Form>
<Button onclick={sensorDisabled ? () => (sensorDisabled = false) : refreshSensorAccess}>
  {sensorDisabled
    ? copy('restoreSensorAccess', 'Restore sensor access')
    : copy('refreshSensorAccess', 'Refresh sensor access')}
</Button>
<Button onclick={reloadSensorCatalog}>
  {copy('reloadSensorCatalog', 'Recover the sensor catalog in one second')}
</Button>
<Button
  disabled={tagState.status !== 'ready' || tagState.nextCursor === undefined}
  onclick={() => (continueAfterTagChoice = true)}
>
  {copy('loadMore', 'Load more after next tag choice')}
</Button>
<Button disabled={tagStatus !== 'loading-more'} onclick={completeTagContinuation}>
  {copy('completeContinuation', 'Complete tag continuation')}
</Button>
<p>
  {copy('sensorStatus', 'Sensor:')}
  <span data-testid="choice-sensor">{sensor?.value ?? ''}</span>
</p>
<p>{copy('submitted', 'Submitted:')} <span data-testid="choice-submitted">{submitted}</span></p>

<Form onsubmit={(event) => event.preventDefault()}>
  <FormField label={copy('sensorCatalog', 'Sensor catalog')}>
    <Multiselect
      name="sensors"
      options={sensorModels}
      bind:selected={bulkSensors}
      filtering="auto"
      enableSelectAll
      virtualization={{ height: '60px', overscan: 0 }}
      onchange={() => (bulkChanges += 1)}
    >
      {#snippet dropdownHeader()}<h4>{copy('general', 'Field sensors')}</h4>{/snippet}
    </Multiselect>
  </FormField>
  <output hidden data-testid="bulk-sensor-changes">{bulkChanges}</output>
</Form>

<h3>{copy('assignee', 'Assignee')}</h3>
<FormField
  label={copy('assignee', 'Assignee')}
  description={copy('assigneeHelp', "A teammate's username, or anyone else's name.")}
>
  <Autosuggest
    bind:value={assignee}
    options={people}
    status={assigneeStatus}
    enteredTextLabel={(text) => copy('useText', 'Use "{text}"').replace('{text}', () => text)}
    onselect={(option) => (assigned = option)}
  >
    {#snippet dropdownHeader()}
      <h4>{copy('team', 'Team')}</h4>
      <Button type="button" onclick={() => (joined = true)}>
        {copy('refreshTeam', 'Refresh team directory')}
      </Button>
    {/snippet}
    {#snippet optionLabel(option: ChoiceOption)}<strong>{option.label}</strong>
      <small>@{option.value}</small>{/snippet}
  </Autosuggest>
</FormField>
<p>
  {copy('assigned', 'Assigned:')}
  <span data-testid="choice-assigned">{JSON.stringify(assigned ?? null)}</span>
</p>

<h3 id="choice-labels-title">{copy('labels', 'Labels')}</h3>
<TokenGroup
  items={labels}
  label={copy('labels', 'Labels')}
  limit={3}
  outerPadding
  ondismiss={(id) => dismissedLabels.push(id)}
/>

<h3 id="choice-owner-title">{copy('ownerPicker', 'Owner picker')}</h3>
<div class="choice-owner-picker">
  <FormField label={copy('findOwner', 'Find owner')}>
    <Input bind:value={ownerQuery} autocomplete="off" />
  </FormField>
  <OptionList
    ariaLabelledby="choice-owner-title"
    entries={ownerEntries}
    bind:value={owner}
    status={ownerStatus}
    onretry={() => (ownerStatus = 'loading')}
  />
  <Button onclick={() => (ownerStatus = 'error')}>
    {copy('failOwnerLookup', 'Fail owner lookup')}
  </Button>
  <p>{copy('owner', 'Owner:')} <span data-testid="choice-owner">{owner ?? ''}</span></p>
</div>

<h3 id="choice-agent-title">{copy('buildAgent', 'Build agent')}</h3>
<OptionList
  ariaLabelledby="choice-agent-title"
  entries={agentsLoaded
    ? agentsReordered
      ? [...agents.slice(1), ...agents.slice(0, 1)]
      : agents
    : []}
  status={agentsLoaded ? undefined : 'loading'}
  virtualization={{ height: '16rem' }}
  bind:value={agent}
/>
<Button onclick={reloadAgents}>{copy('reloadAgents', 'Reload agents')}</Button>
<Button onclick={reorderAgents}>{copy('agentRefresh', 'Refresh agent directory')}</Button>
<p>{copy('agent', 'Agent:')} <span data-testid="choice-agent">{agent ?? ''}</span></p>

<FormField label={copy('buildAgent', 'Build agent')}>
  <Autosuggest
    options={agentDirectory}
    virtualization={{ height: '16rem' }}
    emptyText={copy('agentEmpty', 'No build agents match. Enter an agent code.')}
    enteredTextLabel={(text) => copy('useText', 'Use "{text}"').replace('{text}', () => text)}
  >
    {#snippet dropdownFooter()}
      <Button
        type="button"
        onclick={() => setTimeout(() => (agentDirectoryRefreshed = true), 1000)}
      >
        {copy('agentRefresh', 'Refresh agent directory')}
      </Button>
    {/snippet}
  </Autosuggest>
</FormField>

<FormField
  label={copy('sites', 'Sampling sites')}
  description={copy('pageKeys', 'Page Up and Page Down move by the visible list height.')}
>
  <Multiselect
    options={sites}
    bind:selected={
      () => chosenSites, (selected) => (chosenSiteValues = selected.map(({ value }) => value))
    }
  />
</FormField>
<FormField label={copy('windowedSites', 'Windowed sampling sites')}>
  <Multiselect options={sites} virtualization={{ height: '176px', overscan: 2 }} />
</FormField>
<FormField label={copy('closeOnSelectSites', 'Sampling sites with immediate close')}>
  <Multiselect options={sites} filtering="auto" closeOnSelect />
</FormField>

<div class="choice-inline-sites">
  <FormField label={copy('labelInline', 'Sites with inline tokens')}>
    <Multiselect options={inlineSites} selected={inlineSites} inlineTokens />
  </FormField>
</div>

{#snippet sitePickerHeader()}
  <h3>{copy('sites', 'Sampling sites')}</h3>
  <Button
    type="button"
    aria-pressed={headerSitesReversed}
    onclick={() => (headerSitesReversed = !headerSitesReversed)}
  >
    {copy('reverseSiteOrder', 'Reverse site order')}
  </Button>
{/snippet}

<FormField label={copy('primarySite', 'Primary sampling site')}>
  <Select
    options={headerSites}
    virtualization={{ height: '176px' }}
    dropdownHeader={sitePickerHeader}
  />
</FormField>
<FormField label={copy('backupSites', 'Backup sampling sites')}>
  <Multiselect
    options={headerSites}
    filtering="auto"
    virtualization={{ height: '176px' }}
    dropdownHeader={sitePickerHeader}
  />
</FormField>

<FormField
  label={copy('host', 'Host')}
  description={copy('nearView', 'Only the hosts in and near view are rendered.')}
>
  <Select options={hostResults} bind:selected={host} virtualization={{ height: '20rem' }}>
    {#snippet dropdownHeader()}<small>{copy('fleet', 'Fleet hosts')}</small>{/snippet}
    {#snippet dropdownFooter()}<small>
        {copy('hostCount', '1,000 hosts in this account.')}
      </small>{/snippet}
  </Select>
</FormField>
<Button onclick={refreshHosts}>{copy('refreshHosts', 'Refresh hosts in a second')}</Button>
<p>{copy('hostStatus', 'Host:')} <span data-testid="choice-host">{host?.value ?? ''}</span></p>

<FormField label={copy('pagedRegions', 'Paged regions')}>
  <Autosuggest loadOptions={loadPagedRegions} />
</FormField>

<FormField label={copy('stationMatch', 'Station match')}>
  <Autosuggest
    options={stations}
    enteredTextLabel={(text) => copy('useText', 'Use "{text}"').replace('{text}', () => text)}
  >
    {#snippet optionMatch(option: ChoiceOption, ranges: readonly ChoiceMatchRange[])}
      {#each ranges as [start, end], index (start)}{option.label.slice(
          ranges[index - 1]?.[1] ?? 0,
          start,
        )}<mark>{option.label.slice(start, end)}</mark>{/each}{option.label.slice(
        ranges.at(-1)?.[1],
      )}
    {/snippet}
  </Autosuggest>
</FormField>

<FormField label={copy('decoratedStation', 'Decorated station')}>
  <Autosuggest
    options={stations}
    enteredTextLabel={(text) => copy('useText', 'Use "{text}"').replace('{text}', () => text)}
  >
    {#snippet optionLabel(option: ChoiceOption)}
      <strong>{option.label}</strong> <small>{option.value.toUpperCase()}</small>
    {/snippet}
  </Autosuggest>
</FormField>

<style>
  .choice-inline-sites {
    max-inline-size: 12rem;
  }

  .choice-owner-picker {
    display: grid;
    gap: var(--hielo-space-3);
    max-width: 24rem;
  }
</style>
