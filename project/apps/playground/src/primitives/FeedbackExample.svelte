<script lang="ts">
  import {
    Alert,
    Badge,
    Button,
    CopyToClipboard,
    ErrorBoundary,
    Flashbar,
    ProgressBar,
    SpaceBetween,
    type CopyToClipboardProps,
    type FlashbarItem,
  } from '@wolfmcnally/hielo';

  import { useDemoCopy } from '../../../../docs/examples/locale/demo-copy.js';

  type NoticeKind = 'success' | 'error' | 'sync' | 'quota';
  type Notice =
    { id: string; kind: NoticeKind; number: number } | { id: 'welcome'; kind: 'welcome' };

  const copy = useDemoCopy('primitives.feedback');

  let count = 0;
  let notices = $state<Notice[]>([{ id: 'welcome', kind: 'welcome' }]);

  const definitions = $derived<
    Record<Notice['kind'], { type: FlashbarItem['type']; header: string; content: string }>
  >({
    welcome: {
      type: 'info',
      header: copy('monitoring', 'Storm monitoring is on'),
      content: copy('monitoringDetail', 'Ridge sensors report to the field station.'),
    },
    success: {
      type: 'success',
      header: copy('readingsReceived', 'Readings received {number}'),
      content: copy('allReported', 'All stations reported.'),
    },
    error: {
      type: 'error',
      header: copy('readingRejected', 'Reading rejected {number}'),
      content: copy('denied', 'Access denied.'),
    },
    sync: {
      type: 'info',
      header: copy('syncStarted', 'Sync started {number}'),
      content: copy('copying', 'Copying radar readings.'),
    },
    quota: {
      type: 'warning',
      header: copy('recorder', 'Recorder nearly full {number}'),
      content: copy('percent', '92% used.'),
    },
  });

  const items = $derived<FlashbarItem[]>(
    notices.map((notice) => {
      const { type, header, content } = definitions[notice.kind];
      const dismiss = () => (notices = notices.filter(({ id }) => id !== notice.id));
      return {
        id: notice.id,
        type,
        header: 'number' in notice ? header.replace('{number}', String(notice.number)) : header,
        content,
        onDismiss: dismiss,
        ...(notice.kind === 'error'
          ? {
              details: copy('stationDenied', 'The station is not authorized to submit readings.'),
              action: { label: copy('retry', 'Retry'), onClick: dismiss },
            }
          : {}),
      };
    }),
  );

  function raise(...kinds: NoticeKind[]) {
    const added = kinds.map((kind) => ({ kind, number: ++count, id: `n${count}` }));
    notices = [...added, ...notices];
  }

  let progress = $state(40);
  let copyValue = $state('wx:reading:north-ridge:2026-11-27');
  type CopyResult = Parameters<NonNullable<CopyToClipboardProps['onCopyResult']>>[0];
  let copyResults = $state.raw<CopyResult[]>([]);
  const lastCopy = $derived(copyResults.at(-1));
  let readingCopy = $state<HTMLSpanElement>();
  let reportReadingId = $state<HTMLInputElement>();

  function handleCopyResult(result: CopyResult) {
    copyResults = [...copyResults, result];
    const active = document.activeElement;
    if (active instanceof HTMLButtonElement && readingCopy?.contains(active)) {
      reportReadingId?.focus();
    }
  }

  let showSyncNotice = $state(false);
  let syncInProgress = $state(false);
  let showSyncNoticeControl = $state<HTMLInputElement>();
  let syncNotice = $state<HTMLDivElement>();

  function dismissSyncNotice() {
    if (syncNotice?.contains(document.activeElement)) showSyncNoticeControl?.focus();
    showSyncNotice = false;
  }

  let broken = $state(false);
  let reportChartGroup = $state(false);
  let chartReports = $state<string[]>([]);
  const twoLines = 'line one\nline two';
  const chartFailure = new Error('The temperature chart failed to draw');

  function fail(): never {
    throw chartFailure;
  }

  function recordChartFailure(handler: string, error: unknown, id?: string) {
    queueMicrotask(() => {
      chartReports = [...chartReports, `${handler}/${id ?? ''}/${error === chartFailure}`];
    });
  }
</script>

<SpaceBetween>
  <SpaceBetween direction="horizontal" align="center">
    <Button onclick={() => raise('success')}>
      {copy('raiseSuccess', 'Raise success')}
    </Button>
    <Button onclick={() => raise('error')}>
      {copy('raiseError', 'Raise error')}
    </Button>
    <Button onclick={() => raise('sync', 'quota')}>{copy('raiseTwo', 'Raise two')}</Button>
    <Button onclick={() => (notices = [...notices].reverse())}>
      {copy('reverse', 'Reverse order')}
    </Button>
  </SpaceBetween>
  <Flashbar {items} collapsible class="storm-notifications" />

  <Alert type="warning" header={copy('frostAlerts', 'Frost alerts are off')}>
    {copy('frostWarnings', 'Frost warnings will not be sent.')}
    {#snippet action()}<Button>{copy('turnOn', 'Turn on')}</Button>{/snippet}
  </Alert>

  <SpaceBetween direction="horizontal" align="center">
    <Badge id="feedback-draft-badge">{copy('draft', 'Draft')}</Badge>
    <Badge tone="info">12</Badge>
    <Badge tone="success">{copy('active', 'Active')}</Badge>
    <Badge tone="warning">{copy('expiring', 'Expiring')}</Badge>
    <Badge tone="error">{copy('failed', 'Failed')}</Badge>
  </SpaceBetween>

  <ProgressBar
    value={progress}
    label={copy('freezing', 'Freezing samples')}
    description={copy('progress', '3 of 8 samples')}
  />
  <ProgressBar
    value={100}
    status="success"
    label={copy('frozen', 'Freezing complete')}
    resultText={copy('samplesFrozen', '8 samples frozen')}
  />
  <SpaceBetween direction="horizontal" align="center">
    <Button onclick={() => (progress = Math.min(100, progress + 15))}>
      {copy('advance', 'Advance')}
    </Button>
    <Button onclick={() => (progress = 0)}>{copy('restart', 'Restart')}</Button>
  </SpaceBetween>

  <SpaceBetween direction="horizontal" align="center">
    <span bind:this={readingCopy}>
      <CopyToClipboard
        text={copyValue}
        copyLabel={copy('copyReadingId', 'Copy reading ID')}
        onCopyResult={handleCopyResult}
      />
    </span>
    <CopyToClipboard
      variant="inline"
      text="wx:station:1234"
      displayText={copy('station', 'Station 1234')}
      copyLabel={copy('copyStationId', 'Copy station ID')}
    />
    <CopyToClipboard text={twoLines} copyLabel={copy('copyLines', 'Copy two lines')} />
    <CopyToClipboard text="archive" copyLabel={copy('copyArchive', 'Copy archive')} disabled />
    <CopyToClipboard
      text="draft"
      copyLabel={copy('copyDraft', 'Copy draft')}
      disabled
      disabledReason={copy('publishFirst', 'Publish the draft before copying')}
    />
    <CopyToClipboard
      variant="inline"
      text="report-id"
      displayText={copy('reportId', 'Report ID')}
      copyLabel={copy('copyReport', 'Copy report ID')}
      disabled
      disabledReason={copy('requestAccess', 'Request access to the report')}
    />
  </SpaceBetween>
  <div data-testid="copy-checksum" style="inline-size: 12rem; max-inline-size: 100%;">
    <CopyToClipboard
      variant="inline"
      text="9f2c7d41a8b0e3656a1df459c7820bfe3e569a70bd2f184c57e086b3a9c241df"
    />
  </div>
  <label for="feedback-copy-value">
    {copy('value', 'Value to copy')} <input id="feedback-copy-value" bind:value={copyValue} />
  </label>
  <div data-copy-results={JSON.stringify(copyResults)}>
    <label>
      {copy('reportReadingId', 'Reading ID in report')}
      <input bind:this={reportReadingId} />
    </label>
    {#if lastCopy}
      <p>
        {lastCopy.status === 'copied'
          ? copy(
              'copyReadyForReport',
              'Reading ID {id} is ready to paste into the report.',
            ).replace('{id}', () => lastCopy.text)
          : copy('copyEnterInReport', 'Enter the reading ID in the report manually.')}
      </p>
    {/if}
  </div>

  <label>
    <input type="checkbox" bind:checked={broken} />
    {copy('breakChart', 'Break the temperature chart')}
  </label>
  <label>
    <input type="checkbox" bind:checked={reportChartGroup} />
    {copy('reportChartGroup', 'Report failures from the chart group')}
  </label>
  <ErrorBoundary
    boundaryId="chart-group"
    suppressNested={reportChartGroup}
    onError={(error, id) => recordChartFailure('group', error, id)}
  >
    {#snippet fallback(error, reset)}
      <div data-testid="chart-group-fallback">
        {#if error instanceof Error}<p>{error.message}</p>{/if}
        <Button onclick={reset}>{copy('retry', 'Retry')}</Button>
      </div>
    {/snippet}
    <ErrorBoundary
      boundaryId="temperature-chart"
      suppressible
      onError={(error, id) => recordChartFailure('chart', error, id)}
    >
      <p data-testid="usage-chart">
        {copy('chart', 'Temperature chart:')}
        {broken ? fail() : '−4 °C'}
      </p>
    </ErrorBoundary>
  </ErrorBoundary>
  {#if chartReports.length > 0}
    <p data-testid="chart-boundary-reports">{chartReports.join(', ')}</p>
  {/if}

  <SpaceBetween direction="horizontal" align="center">
    <label>
      <input type="checkbox" bind:this={showSyncNoticeControl} bind:checked={showSyncNotice} />
      {copy('showSyncNotice', 'Show sync notice')}
    </label>
    <label>
      <input type="checkbox" bind:checked={syncInProgress} />
      {copy('syncInProgress', 'Sync in progress')}
    </label>
  </SpaceBetween>
  {#if showSyncNotice}
    <div bind:this={syncNotice}>
      <Alert
        type={syncInProgress ? 'in-progress' : 'info'}
        onDismiss={dismissSyncNotice}
        dismissDisabled={syncInProgress}
      >
        {copy('syncNotice', 'Radar readings sync')}
      </Alert>
    </div>
  {/if}
</SpaceBetween>

<style>
  :global(.storm-notifications) {
    max-inline-size: 48rem;
  }

  @media (forced-colors: none) {
    :global(.storm-notifications) {
      --hielo-color-status-error: #941e55;
    }

    :global([data-hielo-theme='dark'] .storm-notifications) {
      --hielo-color-status-error: #ff9bc4;
    }
  }

  @supports (background-color: light-dark(black, white)) {
    :global(#feedback-draft-badge) {
      --draft-badge-fill: light-dark(#63358a, #d9b5f5);
      color-scheme: var(--hielo-color-scheme);
      color: var(--hielo-color-surface);
      background-color: var(--draft-badge-fill);
      border-color: var(--draft-badge-fill);
    }
  }
</style>
