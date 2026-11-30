<!--
  SpaceBetween, Box and Grid in a region whose width a slider sets, so the Grid reflows without
  the window changing, and a twelve-column Grid whose items span, offset, push and pull; then
  the same layouts written as plain elements with the layout classes, as a page that Svelte
  does not render would write them.
-->
<script lang="ts">
  import {
    Box,
    Button,
    Grid,
    gridItemClass,
    SpaceBetween,
    TableBody,
    TableBodyCell,
    TableHead,
    TableHeaderCell,
    TableRoot,
    TableRow,
    TextContent,
  } from '@wolfmcnally/hielo';

  import { useDemoCopy } from '../../../../docs/examples/locale/demo-copy.js';

  const copy = useDemoCopy('primitives.layout');

  let width = $state(40);
  let responsiveWidth = $state(54);
  let rightToLeft = $state(true);
  const cards = $derived([
    copy('stations', 'Weather stations'),
    copy('readings', 'Readings'),
    copy('versions', 'Versions'),
    copy('replicas', 'Replicas'),
    copy('lifecycle', 'Lifecycle'),
    copy('access', 'Access'),
  ]);
  const columns = $derived([
    copy('name', 'Name'),
    copy('region', 'Region'),
    copy('readingState', 'Reading state'),
    copy('size', 'Size'),
    copy('modified', 'Last modified'),
    copy('owner', 'Owner'),
    copy('tags', 'Tags'),
  ]);
  const rows = $derived([
    [
      'harbour-logs',
      'eu-north-1',
      copy('raw', 'Raw'),
      '18.2 GB',
      '2026-11-01 08:40',
      'ops',
      'logs',
    ],
    [
      'dock-assets',
      'us-west-2',
      copy('deepFrozen', 'Deep-frozen'),
      '4.7 GB',
      '2026-10-28 17:05',
      'web',
      'cdn',
    ],
  ]);
</script>

<div class="width">
  <label for="layout-width">{copy('width', 'Region width')}</label>
  <input id="layout-width" type="range" min="16" max="40" step="1" bind:value={width} />
  <output for="layout-width">{width}rem</output>
</div>

<div class="region" style:width="{width}rem" data-testid="layout-region">
  <SpaceBetween>
    <Grid data-testid="layout-grid">
      {#each cards as card (card)}
        <Box padding={4} class="card">{card}</Box>
      {/each}
    </Grid>
    <Grid minColumnWidth="12rem" data-testid="layout-table-grid">
      <div data-testid="layout-table-cell">
        <TableRoot label={copy('wide', 'Wide station table')}>
          <TableHead>
            <TableRow>
              {#each columns as column (column)}
                <TableHeaderCell>{column}</TableHeaderCell>
              {/each}
            </TableRow>
          </TableHead>
          <TableBody>
            {#each rows as row (row[0])}
              <TableRow>
                {#each row as value, index (index)}
                  <TableBodyCell>{value}</TableBodyCell>
                {/each}
              </TableRow>
            {/each}
          </TableBody>
        </TableRoot>
      </div>
      <Box padding={4} class="card">{copy('beside', 'Beside the table')}</Box>
    </Grid>
    <SpaceBetween
      direction="horizontal"
      align="center"
      data-hielo-density="compact"
      data-testid="layout-compact"
    >
      <Button>{copy('compact', 'Compact')}</Button>
      <Button>{copy('row', 'Row')}</Button>
    </SpaceBetween>
    <Grid gap="none" minColumnWidth="10rem" data-testid="layout-flush-grid">
      {#each [copy('running', 'Running'), copy('stopped', 'Stopped'), copy('pending', 'Pending'), copy('failed', 'Failed')] as state (state)}
        <Box padding={3} class="card">{state}</Box>
      {/each}
    </Grid>
    <Grid minColumnWidth="30rem" data-testid="layout-outer-grid">
      <Grid style="--hielo-grid-column-min: 6rem" data-testid="layout-inner-grid">
        {#each ['N', 'NE', 'E', 'SE', 'S', 'SW', 'W', 'NW'] as point (point)}
          <Box class="card">{point}</Box>
        {/each}
      </Grid>
      <Box padding={4} class="card">{copy('outer', 'Outer')}</Box>
      <Box padding={4} class="card">{copy('grid', 'Grid')}</Box>
    </Grid>
    <Grid twelveColumns data-testid="layout-twelve-grid">
      <Box padding={3} class="card">{copy('overview', 'Overview')}</Box>
      <Box padding={3} class="card {gridItemClass({ span: 8 })}">
        {copy('requests', 'Requests')}
      </Box>
      <Box padding={3} class="card {gridItemClass({ span: 4 })}">{copy('errors', 'Errors')}</Box>
      <Box padding={3} class="card {gridItemClass({ span: 6, offset: 3 })}">
        {copy('latency', 'Latency')}
      </Box>
      <Box padding={3} class="card {gridItemClass({ span: 4, push: 8 })}">
        {copy('alarms', 'Alarms')}
      </Box>
      <Box padding={3} class="card {gridItemClass({ span: 8, pull: 4 })}">
        {copy('traffic', 'Traffic')}
      </Box>
    </Grid>
  </SpaceBetween>
</div>

{#snippet floatText()}
  <span>{copy('latest', 'Latest sync')}</span>
  <span>{copy('upToDate', 'All files are up to date.')}</span>
{/snippet}

<h3>{copy('components', 'With the components')}</h3>
<SpaceBetween direction="horizontal" align="center" size={3} data-testid="layout-component-row">
  <Button>{copy('upload', 'Upload')}</Button>
  <Button>{copy('download', 'Download')}</Button>
  <Box as="span" color="secondary">{copy('twoReadings', 'Two readings')}</Box>
</SpaceBetween>
<p data-testid="layout-inline-block">
  {copy('versioning', 'Versioning is')}
  <Box as="span" display="inline-block" padding={{ block: 2, inline: 3 }} class="tag">
    {copy('on', 'on')}
  </Box>
  {copy('forStation', 'for this station.')}
</p>
<p>
  {copy('activeResources', 'Three active resources.')}
  <Box as="span" display="none">{copy('archivedResources', 'Two archived resources.')}</Box>
</p>
<div class="float-example" data-testid="layout-float-component-start">
  <Box float="start" class="float-label">{copy('status', 'Status')}</Box>
  {@render floatText()}
</div>
<div class="float-example" data-testid="layout-float-component-end">
  <Box float="end" class="float-label">{copy('status', 'Status')}</Box>
  {@render floatText()}
</div>
<div class="float-example" data-testid="layout-float-default">
  <Box class="float-label">{copy('status', 'Status')}</Box>
  {@render floatText()}
</div>

<SpaceBetween size={3} data-testid="layout-box-typography">
  <Box as="h4" fontSize={3} fontWeight="strong">{copy('latest', 'Latest sync')}</Box>
  <Box as="p" fontSize={2} style="font-weight: 350">
    {copy('upToDate', 'All files are up to date.')}
  </Box>
  <Box as="span" style="font-weight: 750">{copy('status', 'Status')}</Box>
  <TextContent>
    <h4>{copy('lifecycle', 'Lifecycle')}</h4>
    <p>
      {copy('versioning', 'Versioning is')}
      <strong>{copy('on', 'on')}</strong>
      {copy('forStation', 'for this station.')}
    </p>
  </TextContent>
</SpaceBetween>

<h3>{copy('classes', 'With the classes')}</h3>
<div
  class="hielo-space-between hielo-space-between--horizontal hielo-space-between--size-3 hielo-space-between--align-center"
  data-testid="layout-class-row"
>
  <Button>{copy('upload', 'Upload')}</Button>
  <Button>{copy('download', 'Download')}</Button>
  <span class="hielo-box hielo-box--secondary">{copy('twoReadings', 'Two readings')}</span>
</div>
<p class="hielo-box hielo-box--padding-block-3 hielo-box--font-size-1">
  {copy('paddingText', 'A paragraph with block padding in the smallest font size.')}
</p>
{#each ['start', 'end'] as side (side)}
  <div class="float-example" data-testid="layout-float-plain-{side}">
    <div class="hielo-box hielo-box--float-{side} float-label">{copy('status', 'Status')}</div>
    {@render floatText()}
  </div>
{/each}
<div class="hielo-grid" style="--hielo-grid-column-min: 10rem" data-testid="layout-class-grid">
  <div>{copy('north', 'North')}</div>
  <div>{copy('south', 'South')}</div>
  <div>{copy('east', 'East')}</div>
  <div>{copy('west', 'West')}</div>
</div>

<h3>{copy('edges', 'Twelve-column edges')}</h3>
<div class="edges">
  <Grid twelveColumns style="width: 600.5px" data-testid="layout-twelve-flow">
    <div class={gridItemClass({ span: 4, push: 8 })}>
      <button type="button">{copy('shifted', 'Shifted')}</button>
    </div>
    <div class={gridItemClass({ span: 4 })}>
      <button type="button">{copy('following', 'Following')}</button>
    </div>
    <div class={gridItemClass({ span: 8, offset: 6 })}>{copy('clamped', 'Clamped offset')}</div>
    <div class={gridItemClass({ span: 6 })}>{copy('unshifted', 'Unshifted')}</div>
    <div class={gridItemClass({ span: 6, push: 10 })}>{copy('overflowing', 'Overflowing')}</div>
    <div class={gridItemClass({ span: 6, push: 3, pull: 1 })}>
      {copy('pushPull', 'Push and pull')}
    </div>
  </Grid>
  <Grid twelveColumns gap="none" style="width: 600px" data-testid="layout-twelve-flush">
    <div class={gridItemClass({ span: 3, offset: 3 })}>{copy('flush', 'Flush')}</div>
  </Grid>
  <Grid twelveColumns dir="rtl" style="width: 600px" data-testid="layout-twelve-rtl">
    <div class={gridItemClass({ span: 4, offset: 2 })}>
      <span dir="ltr">{copy('ownDirection', 'Own direction')}</span>
    </div>
    <div class={gridItemClass({ span: 4, push: 2 })}>{copy('pushed', 'Pushed')}</div>
  </Grid>
  <div style="font-size: 20px">
    <Grid twelveColumns style="width: 600px; --hielo-space-4: 1em" data-testid="layout-twelve-em">
      <div class={gridItemClass({ span: 6, offset: 3 })} style="font-size: 10px">
        {copy('smallType', 'Small type')}
      </div>
    </Grid>
  </div>
  <Grid twelveColumns size={2} style="width: 600px" data-testid="layout-twelve-outer">
    <div class={gridItemClass({ span: 6, offset: 3 })} data-testid="layout-twelve-wrapper">
      <Grid twelveColumns size={6} data-testid="layout-twelve-inner">
        <div class={gridItemClass({ span: 6 })}>{copy('inner', 'Inner')}</div>
        <div class={gridItemClass({ span: 6 })}>{copy('grid', 'Grid')}</div>
      </Grid>
    </div>
  </Grid>
  <h3>{copy('responsiveSpans', 'Responsive spans and direction')}</h3>
  <div class="width">
    <label for="layout-responsive-width">
      {copy('responsiveWidth', 'Responsive grid width')}
    </label>
    <input
      id="layout-responsive-width"
      type="range"
      min="28"
      max="60"
      bind:value={responsiveWidth}
    />
    <output for="layout-responsive-width">{responsiveWidth}rem</output>
  </div>
  <label>
    <input type="checkbox" bind:checked={rightToLeft} />
    {copy('rightToLeft', 'Right-to-left grid')}
  </label>
  <Grid
    twelveColumns
    dir={rightToLeft ? 'rtl' : 'ltr'}
    data-testid="layout-responsive-outer"
    style="inline-size: min(100%, {responsiveWidth}rem)"
  >
    <div
      class={gridItemClass({ span: { medium: 8, wide: 7 } })}
      data-testid="layout-responsive-wrapper"
    >
      <Grid twelveColumns gap="none" data-testid="layout-responsive-inner">
        <button
          type="button"
          class="responsive-demo-button {gridItemClass({ span: { medium: 6 } })}"
        >
          {copy('requests', 'Requests')}
        </button>
        <button
          type="button"
          class="responsive-demo-button {gridItemClass({ span: { medium: 6 } })}"
        >
          {copy('errors', 'Errors')}
        </button>
      </Grid>
    </div>
    <button
      type="button"
      class="responsive-demo-button {gridItemClass({ span: { medium: 4, wide: 5 } })}"
    >
      {copy('traffic', 'Traffic')}
    </button>
    <div class={gridItemClass({ span: { medium: 8, wide: 9 }, offset: 6 })}>
      {copy('latency', 'Latency')}
    </div>
  </Grid>
</div>

<style>
  .responsive-demo-button {
    min-block-size: 2rem;
  }

  /* The overflowing shift scrolls here, not the page. */
  .edges {
    display: grid;
    overflow-x: auto;
    justify-items: start;
    gap: var(--hielo-space-4);
  }

  .edges :global(.hielo-grid > *) {
    outline: 1px solid var(--hielo-color-border);
  }

  .width {
    display: inline-flex;
    gap: var(--hielo-space-3);
    align-items: center;
  }

  .region {
    max-width: 100%;
    margin-block: var(--hielo-space-4);
    padding: var(--hielo-space-4);
    border: 1px dashed var(--hielo-color-border);
    border-radius: var(--hielo-radius-1);
  }

  .region :global(.card) {
    border: 1px solid var(--hielo-color-border);
    border-radius: var(--hielo-radius-1);
    background: var(--hielo-color-surface-raised);
  }

  p :global(.tag) {
    border: 1px solid var(--hielo-color-border);
    border-radius: var(--hielo-radius-1);
  }

  .float-example {
    display: flow-root;
    inline-size: 15rem;
    max-inline-size: 100%;
    margin-block: var(--hielo-space-3);
  }

  .float-example :global(.float-label) {
    inline-size: 5.5rem;
    block-size: 2.75rem;
    background: var(--hielo-color-surface-raised);
  }

  .float-example > span {
    display: inline-block;
    inline-size: 6.75rem;
  }

  .float-example > span:last-child {
    inline-size: 11.5rem;
  }

  h3 {
    margin-block: var(--hielo-space-4) var(--hielo-space-3);
    font-size: var(--hielo-font-size-2);
  }
</style>
