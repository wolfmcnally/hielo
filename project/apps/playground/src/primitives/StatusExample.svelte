<script lang="ts">
  import {
    Button,
    EmptyState,
    ErrorState,
    Grid,
    Link,
    LoadingState,
    SpaceBetween,
    StatusIndicator,
    type Announcer,
    type StatusType,
  } from '@wolfmcnally/hielo';

  import { useDemoCopy } from '../../../../docs/examples/locale/demo-copy.js';

  const copy = useDemoCopy('primitives.status');

  let { announcer }: { announcer: Announcer } = $props();
  const types = [
    'success',
    'error',
    'warning',
    'info',
    'pending',
    'in-progress',
    'loading',
    'stopped',
  ] satisfies StatusType[];
  const statusLabels = $derived({
    success: copy('success', 'success'),
    error: copy('error', 'error'),
    warning: copy('warning', 'warning'),
    info: copy('info', 'info'),
    pending: copy('pending', 'pending'),
    'in-progress': copy('progress', 'in progress'),
    loading: copy('loading', 'loading'),
    stopped: copy('stopped', 'stopped'),
  });
  let emphasizeWaiting = $state(false);
  let retries = $state(0);
</script>

<SpaceBetween as="ul" direction="horizontal" align="center" class="row plain-list">
  {#each types as type (type)}
    <li><StatusIndicator {type}>{statusLabels[type]}</StatusIndicator></li>
  {/each}
</SpaceBetween>
<p>
  <label>
    <input type="checkbox" bind:checked={emphasizeWaiting} />
    {copy('emphasize', 'Emphasize waiting states')}
  </label>
</p>
<SpaceBetween direction="horizontal" align="center">
  <StatusIndicator
    type="pending"
    tone={emphasizeWaiting ? 'warning' : undefined}
    iconAriaLabel={copy('pendingState', 'Pending state')}
  >
    {copy('approval', 'Waiting for approval')}
  </StatusIndicator>
  <StatusIndicator
    type="loading"
    tone={emphasizeWaiting ? 'warning' : undefined}
    iconAriaLabel={copy('loadingState', 'Loading state')}
  >
    {copy('fetching', 'Fetching resources')}
  </StatusIndicator>
</SpaceBetween>
<Grid>
  <LoadingState text={copy('loadingStations', 'Loading stations')} />
  <EmptyState
    icon="info"
    labelledByHeading
    heading={copy('noStations', 'No stations')}
    description={copy('addToRecord', 'Add a station to collect weather readings.')}
  >
    {copy('seeReadings', 'See sample readings in the')}
    <Link href="#/files">{copy('fileExamples', 'file examples')}</Link>.
    {#snippet action()}
      <Button
        onclick={() =>
          announcer.announce(
            copy('creationUnavailable', 'Station creation is not part of this example'),
          )}
      >
        {copy('addStation', 'Add station')}
      </Button>
    {/snippet}
  </EmptyState>
  <ErrorState
    message={copy('noResponse', 'The service did not respond.')}
    onRetry={() => {
      retries += 1;
      announcer.announce(
        copy('failedRetry', 'Retry {number} failed').replace('{number}', String(retries)),
      );
    }}
  />
</Grid>
