<!--
  Navigation and detail views: a resource's path as breadcrumbs, its details in a split panel
  beside the list (whose size this page remembers across reloads), key-value pairs with copy and
  with groups, tabs with an action beside them, expandable sections (one with a header
  description and an action beside its heading) and a help drawer.
-->
<script lang="ts">
  import {
    BreadcrumbGroup,
    Button,
    ColumnLayout,
    Container,
    Drawer,
    ExpandableSection,
    Header,
    KeyValuePairs,
    Link,
    LoadingState,
    Popover,
    SpaceBetween,
    SplitPanel,
    StatusIndicator,
    Tabs,
    useHieloLocale,
  } from '@wolfmcnally/hielo';

  import { useDemoCopy } from '../../../../docs/examples/locale/demo-copy.js';

  const copy = useDemoCopy('primitives.details');
  const locale = useHieloLocale();
  const notes = $derived(copy('notes', 'Notes'));

  const resources = [
    { name: 'frost-ridge', region: 'north-bay', stationId: 'wx:station:frost-ridge' },
    { name: 'coastal-mast', region: 'east-moor', stationId: 'wx:station:coastal-mast' },
  ];

  let selected = $state(resources[0]!);
  let ruleCount = $state(0);
  let showRuleInfo = $state(false);
  let helpOpen = $state(false);
  let helpButton = $state<HTMLButtonElement>();
  let panelOpen = $state(true);
  // The application owns preferences separately for the resource details and help panels.
  const INLINE_WIDTH_KEY = 'hielo-playground-split-size';
  const STACKED_HEIGHT_KEY = 'hielo-playground-split-stacked-height';
  const options =
    typeof window === 'undefined' ? undefined : new URLSearchParams(window.location.search);
  let autoStack = $state(options?.has('auto-stack') ?? false);
  const stackBelow = $derived(autoStack ? 640 : undefined);
  const drawerChrome = options?.has('drawer-chrome') ? 180 : undefined;
  const drawerEdgeOption = options?.get('drawer-edge');
  const drawerEdge =
    drawerEdgeOption === 'top' || drawerEdgeOption === 'bottom' ? drawerEdgeOption : undefined;
  const remoteHelp = options?.has('drawer-loading');
  let helpState = $state<'idle' | 'loading' | 'error' | 'retrying' | 'ready'>('idle');
  const helpPending = $derived(helpState === 'loading' || helpState === 'retrying');

  $effect(() => {
    if (!remoteHelp) return;
    if (!helpOpen) {
      helpState = 'idle';
      return;
    }
    const attempt = helpState;
    if (attempt !== 'loading' && attempt !== 'retrying') return;
    // Simulate a failed first request and a successful retry.
    const timer = window.setTimeout(() => {
      helpState = attempt === 'loading' ? 'error' : 'ready';
    }, 1800);
    return () => window.clearTimeout(timer);
  });

  const backdropOption = options?.get('drawer-backdrop');
  let footerClose = $state(options?.get('drawer-close') === 'footer');
  const helpBackdrop =
    backdropOption === 'dim' || backdropOption === 'modal' ? backdropOption : undefined;
  const PLACEMENT_KEY = 'hielo-playground-split-placement';
  const HELP_PLACEMENT_KEY = 'hielo-playground-help-placement';
  let inlineWidth = $state(Number(readPreference(INLINE_WIDTH_KEY)) || 360);
  let stackedHeight = $state(Number(readPreference(STACKED_HEIGHT_KEY)) || 360);
  let stackDetails = $state(readPreference(PLACEMENT_KEY) === 'block-end');
  let dockHelpAtStart = $state(readPreference(HELP_PLACEMENT_KEY) === 'start');
  function readPreference(key: string) {
    try {
      return localStorage.getItem(key);
    } catch {
      return null;
    }
  }
  function writePreference(key: string, value: string) {
    try {
      localStorage.setItem(key, value);
    } catch {
      // Storage may be unavailable. The current page still keeps the preference.
    }
  }
  function resizeDetails(size: number) {
    if (stackDetails) stackedHeight = size;
    else inlineWidth = size;
  }
  $effect(() => writePreference(INLINE_WIDTH_KEY, String(inlineWidth)));
  $effect(() => writePreference(STACKED_HEIGHT_KEY, String(stackedHeight)));
  $effect(() => writePreference(PLACEMENT_KEY, stackDetails ? 'block-end' : 'inline-end'));
  $effect(() => writePreference(HELP_PLACEMENT_KEY, dockHelpAtStart ? 'start' : 'end'));

  const stationsHref = '#/details/network/stations';
  const path = $derived([
    { text: copy('home', 'Home'), href: '#/details' },
    { text: copy('network', 'Network'), href: '#/details/network' },
    {
      text: copy('northernStations', 'Stations in the northern network'),
      href: stationsHref,
    },
    { text: selected.region, href: `#/details/network/stations/${selected.region}` },
    {
      text: copy('readings', 'Readings'),
      href: `#/details/network/stations/${selected.region}/readings`,
    },
    { text: selected.name, href: `#/details/network/stations/${selected.region}/${selected.name}` },
  ]);

  // The application owns this route. Every other href keeps ordinary link navigation.
  function followStations(href: string | null, event: MouseEvent) {
    const anchor = event.currentTarget;
    if (
      href !== stationsHref ||
      event.defaultPrevented ||
      event.button !== 0 ||
      event.altKey ||
      event.ctrlKey ||
      event.metaKey ||
      event.shiftKey ||
      !(anchor instanceof HTMLAnchorElement) ||
      (anchor.target !== '' && anchor.target.toLowerCase() !== '_self') ||
      anchor.hasAttribute('download')
    ) {
      return;
    }
    event.preventDefault();
    window.location.hash = href;
  }
</script>

{#snippet access()}
  <ColumnLayout style="max-width: 20rem" data-testid="details-access">
    <span>{copy('private', 'Private')}</span>
    <span>{copy('encrypted', 'Encrypted')}</span>
  </ColumnLayout>
{/snippet}

{#snippet stationIdInfo()}
  <Popover
    triggerText={copy('aboutStationId', 'About Station ID')}
    header={copy('stationId', 'Station ID')}
  >
    <p>{copy('stationIdPurpose', 'Use this ID to identify the station.')}</p>
  </Popover>
{/snippet}

{#snippet overview()}
  <KeyValuePairs
    minColumnWidth="9rem"
    items={[
      { label: copy('name', 'Name'), value: selected.name },
      { label: copy('region', 'Region'), value: selected.region },
      {
        label: copy('stationId', 'Station ID'),
        value: selected.stationId,
        copy: true,
        info: stationIdInfo,
      },
      { label: copy('access', 'Access'), value: access },
    ]}
  />
{/snippet}
{#snippet tags()}
  <Header level={3} headingId="station-tags-heading">{copy('stationTags', 'Station tags')}</Header>
  <KeyValuePairs
    ariaLabelledby="station-tags-heading"
    ariaLabel={copy('tagList', 'Tag list')}
    headingLevel={4}
    minColumnWidth="9rem"
    items={[
      { label: copy('environment', 'Environment'), value: 'production', copy: true },
      {
        title: copy('ownership', 'Ownership'),
        items: [
          { label: copy('team', 'Team'), value: 'platform' },
          { label: copy('costCentre', 'Cost centre'), value: '4410', copy: true },
        ],
      },
      {
        items: [{ label: copy('retention', 'Retention'), value: '90 days', copy: true }],
      },
    ]}
  />
{/snippet}
{#snippet events()}<p>{copy('noEvents', 'No events.')}</p>{/snippet}

<div
  class="details-frame"
  style:--_help-chrome-height={drawerChrome ? `${drawerChrome}px` : undefined}
>
  {#if drawerChrome}
    <div class="help-page-chrome" aria-hidden="true">
      {copy('stations', 'Weather stations')}
    </div>
  {/if}
  <SpaceBetween>
    <BreadcrumbGroup items={path} onfollow={(item, event) => followStations(item.href, event)} />
    <Link
      href={stationsHref}
      onclick={(event) => followStations(event.currentTarget.getAttribute('href'), event)}
    >
      {copy('northernStations', 'Stations in the northern network')}
    </Link>
    <Header level={1}>
      {copy('stations', 'Weather stations')}
      {#snippet actions()}
        <Button bind:element={helpButton} onclick={() => (helpOpen = !helpOpen)}>
          {copy('help', 'Help')}
        </Button>
      {/snippet}
    </Header>
    <label>
      <input type="checkbox" bind:checked={dockHelpAtStart} />
      {copy('dockHelp', 'Put help at the inline start')}
    </label>
    <label>
      <input type="checkbox" bind:checked={footerClose} />
      {copy('helpFooter', 'Show a footer in Help')}
    </label>
    <label>
      <input type="checkbox" bind:checked={stackDetails} />
      {copy('stackDetails', 'Stack the details panel')}
    </label>
    <label>
      <input type="checkbox" bind:checked={autoStack} />
      {copy('autoStack', 'Stack details automatically in a narrow region')}
    </label>
    <SplitPanel
      header={copy('stationDetails', 'Station details')}
      bind:open={panelOpen}
      bind:size={() => (stackDetails ? stackedHeight : inlineWidth), resizeDetails}
      placement={stackDetails ? 'block-end' : undefined}
      {stackBelow}
    >
      {#snippet headerInfo()}<span>{selected.region}</span>{/snippet}
      {#snippet headerDescription()}{copy('configuration', 'Configuration for {name}').replace(
          '{name}',
          () => selected.name,
        )}{/snippet}
      {#snippet headerActions()}
        <Button onclick={() => (helpOpen = true)}>{copy('guidance', 'Panel guidance')}</Button>
      {/snippet}
      <ul class="details-list">
        {#each resources as resource (resource.name)}
          <li>
            <Button
              onclick={() => {
                selected = resource;
                panelOpen = true;
              }}
            >
              {resource.name}
            </Button>
          </li>
        {/each}
      </ul>
      {#snippet panel()}
        <SpaceBetween>
          <Tabs
            ariaLabel={copy('station', 'Station')}
            panelPadding="none"
            tabs={[
              { id: 'overview', label: copy('overview', 'Overview'), content: overview },
              { id: 'metrics', label: copy('metrics', 'Metrics'), content: events, disabled: true },
              { id: 'tags', label: copy('tags', 'Tags'), content: tags },
            ]}
          >
            {#snippet actions()}<Button>{copy('refresh', 'Refresh')}</Button>{/snippet}
          </Tabs>
          <ExpandableSection header={notes} ariaLabel={`${notes} (${selected.name})`}>
            <!-- Unbound, so only the page's own field holds what is typed. -->
            <label>{copy('note', 'Note')} <input /></label>
          </ExpandableSection>
        </SpaceBetween>
      {/snippet}
    </SplitPanel>
  </SpaceBetween>
</div>

<div class="rules-frame" data-testid="rules-frame">
  <ExpandableSection header={copy('rules', 'Retention rules')}>
    {#snippet headerCounter()}({ruleCount}){/snippet}
    {#snippet headerInfo()}
      <Button aria-pressed={showRuleInfo} onclick={() => (showRuleInfo = !showRuleInfo)}>
        {copy('learn', 'Learn more')}
      </Button>
    {/snippet}
    {#snippet headerSecondaryContent()}
      <Button onclick={() => (ruleCount = 0)}>{copy('resetRules', 'Reset')}</Button>
    {/snippet}
    {#snippet headerDescription()}
      {copy('rulesDescription', 'Older readings are deleted by these rules.')}
      {#if showRuleInfo}
        {copy('rulesInfo', 'These rules apply to all stations.')}
      {/if}
    {/snippet}
    {#snippet headerActions()}
      <Button onclick={() => (ruleCount += 1)}>{copy('addRule', 'Add rule')}</Button>
    {/snippet}
    <Container data-testid="rules-body-container">
      <ul class="details-list">
        {#each Array.from({ length: ruleCount }, (_, index) => index + 1) as number (number)}<li>
            {copy('rule', 'Rule {number}').replace('{number}', String(number))}
          </li>{/each}
      </ul>
      <label>{copy('ruleName', 'Rule name')} <input /></label>
    </Container>
  </ExpandableSection>
</div>

{#snippet stackOverview()}<div>{selected.region}</div>{/snippet}

<div class="station-stack" data-testid="station-stack">
  <Container>
    {#snippet header()}<Header level={2}>
        {copy('stationDetails', 'Station details')}
      </Header>{/snippet}
    <div>{selected.name}</div>
  </Container>
  <Container style="border-block-start: 1px solid var(--hielo-color-border)">
    <Tabs
      ariaLabel={copy('station', 'Station')}
      keyboardActivationMode="manual"
      tabs={[
        { id: 'overview', label: copy('overview', 'Overview'), content: stackOverview },
        { id: 'metrics', label: copy('metrics', 'Metrics'), content: events, disabled: true },
        { id: 'readings', label: copy('readings', 'Readings'), content: events },
      ]}
    />
  </Container>
</div>

{#snippet loadableGuidance()}
  <SpaceBetween>
    <div role="status" aria-atomic="true">
      {#if helpPending}
        <LoadingState />
      {:else if helpState === 'error'}
        <StatusIndicator type="error">
          {locale.messages.states.loadFailedAnnouncement}
        </StatusIndicator>
      {:else if helpState === 'ready'}
        {copy('selectStation', 'Select a station to see its details beside the list.')}
      {/if}
    </div>
    <Button
      aria-disabled={helpPending}
      onclick={() => (helpState = helpState === 'error' ? 'retrying' : 'loading')}
    >
      {helpState === 'error' || helpState === 'retrying'
        ? locale.messages.states.retry
        : copy('learn', 'Learn more')}
    </Button>
  </SpaceBetween>
{/snippet}

{#snippet helpFooter()}
  <p>
    <strong>{copy('stationId', 'Station ID')}</strong>
    <bdi>{selected.stationId}</bdi>
  </p>
{/snippet}

{#snippet closeHelp(close: () => void)}
  <Button onclick={close}>{locale.messages.dialogs.close}</Button>
{/snippet}

<Drawer
  header={copy('help', 'Help')}
  bind:open={helpOpen}
  placement={drawerEdge ?? (dockHelpAtStart ? 'start' : undefined)}
  stickyOffset={drawerChrome}
  contentInset={drawerChrome ? 'none' : undefined}
  backdrop={helpBackdrop}
  role={footerClose ? 'region' : undefined}
  ariaLabel={footerClose ? copy('guidance', 'Panel guidance') : undefined}
  closePlacement={footerClose ? 'footer' : undefined}
  closeAction={footerClose ? closeHelp : undefined}
  footer={footerClose ? helpFooter : undefined}
  returnFocus={() => helpButton}
>
  {#if remoteHelp}
    {@render loadableGuidance()}
  {:else}
    {#if drawerChrome}
      <div class="help-reading-space">
        <p>{copy('selectStation', 'Select a station to see its details beside the list.')}</p>
        <ul>
          {#each resources as resource (resource.stationId)}
            <li>{resource.stationId}</li>
          {/each}
        </ul>
      </div>
    {:else}
      <p>{copy('selectStation', 'Select a station to see its details beside the list.')}</p>
    {/if}
    {#if panelOpen && !footerClose}
      <Button
        onclick={() => {
          panelOpen = false;
          helpOpen = false;
        }}
      >
        {copy('closeStationDetails', 'Close station details')}
      </Button>
    {/if}
    <Button>{copy('learn', 'Learn more')}</Button>
  {/if}
</Drawer>

<style>
  .help-page-chrome {
    display: none;
  }

  @media (width > 600px) {
    .details-frame {
      padding-block-start: var(--_help-chrome-height, 0px);
    }

    .help-page-chrome {
      block-size: var(--_help-chrome-height);
      position: fixed;
      inset-block-start: 0;
      inset-inline: 0;
      z-index: 9;
      display: grid;
      align-content: end;
      box-sizing: border-box;
      padding: var(--hielo-space-4);
      border-block-end: 1px solid var(--hielo-color-border);
      background: var(--hielo-color-surface);
      pointer-events: none;
    }
  }

  .help-reading-space {
    box-sizing: border-box;
    min-block-size: 28rem;
    padding: var(--hielo-space-3);
    background: var(--hielo-color-surface);
  }

  .details-frame {
    max-width: 100%;
  }

  .rules-frame {
    max-width: 40rem;
  }

  .station-stack {
    max-inline-size: 40rem;
    margin-block-start: var(--hielo-space-5);
    border: 1px solid var(--hielo-color-border);
    border-radius: var(--hielo-radius-2);
    background: var(--hielo-color-surface);
  }

  .details-list {
    display: grid;
    gap: var(--hielo-space-2);
    margin: 0;
    padding: 0;
    list-style: none;
  }
</style>
