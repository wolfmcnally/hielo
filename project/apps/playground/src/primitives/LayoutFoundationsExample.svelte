<!--
  A weather station's settings page built from ContentLayout, Header, Container, ColumnLayout and Divider,
  in a region whose width a slider sets, so the columns reflow without the window changing; then
  the same page written as plain elements with the layout classes, as a page that Svelte does not
  render would write it; then a scrolling activity panel whose sticky Headers stay in view.
  Containers show side media with tall media, fitted scrolling content, and a fitted preview
  whose header and footer can be omitted.
-->
<script lang="ts">
  import {
    Box,
    Button,
    ColumnLayout,
    Container,
    ContentLayout,
    Divider,
    Header,
    SpaceBetween,
    TextContent,
  } from '@wolfmcnally/hielo';

  import { useDemoCopy } from '../../../../docs/examples/locale/demo-copy.js';

  const copy = useDemoCopy('primitives.layoutFoundations');

  let width = $state(52);
  let overlapHeader = $state(false);
  let insetPage = $state(false);
  let flushHeader = $state(false);
  let flushContent = $state(false);
  let flushFooter = $state(false);
  let mediaWidth = $state('');
  let sideRtl = $state(false);
  let showPreviewHeader = $state(true);
  let showPreviewFooter = $state(true);
  // A tall picture (2:3), sized to fill the media column on both axes.
  const picture =
    'data:image/svg+xml,' +
    encodeURIComponent(
      '<svg xmlns="http://www.w3.org/2000/svg" width="200" height="300"><rect width="200" height="300" fill="#2f6f5e"/><circle cx="100" cy="110" r="45" fill="#f2d5b8"/></svg>',
    );
  const settings = $derived([
    [copy('region', 'Region'), 'eu-north-1'],
    [copy('readingState', 'Reading state'), copy('raw', 'Raw')],
    [copy('size', 'Size'), '18.2 GB'],
    [copy('owner', 'Owner'), 'ops'],
    [copy('versioning', 'Versioning'), copy('enabled', 'Enabled')],
    [copy('encryption', 'Encryption'), 'AES-256'],
  ]);
  let stickyActivity = $state(true);
  let activityOffset = $state('calc(0.25rem + 4px)');
  const events = Array.from({ length: 12 }, (_, index) => index + 1);
</script>

<div class="width">
  <label for="foundations-width">{copy('pageWidth', 'Page width')}</label>
  <input id="foundations-width" type="range" min="16" max="52" step="1" bind:value={width} />
  <output for="foundations-width">{width}rem</output>
</div>

<div class="region" style:width="{width}rem" data-testid="foundations-region">
  <h3>{copy('components', 'With the components')}</h3>
  <ContentLayout data-testid="foundations-components">
    {#snippet header()}
      <Header level={4} headingId="foundations-title" class="station-header-surface">
        {copy('stationSettings', 'Station settings')}
        {#snippet description()}{copy(
            'stationAccess',
            'Readings and access for harbour-station',
          )}{/snippet}
        {#snippet actions()}<Button>{copy('edit', 'Edit')}</Button><Button>
            {copy('delete', 'Delete')}
          </Button>{/snippet}
      </Header>
    {/snippet}
    <Container>
      {#snippet header()}<Header level={5}>{copy('general', 'General')}</Header>{/snippet}
      <SpaceBetween>
        <ColumnLayout columns={4} dividers>
          {#each settings as [name, value] (name)}
            <div><Box color="secondary">{name}</Box>{value}</div>
          {/each}
        </ColumnLayout>
        <Divider />
        <p>{copy('revisions', 'Versioning keeps every revision of every object.')}</p>
      </SpaceBetween>
      {#snippet footer()}<Button>{copy('saveSettings', 'Save settings')}</Button>{/snippet}
    </Container>
  </ContentLayout>

  <div class="padding-controls">
    <label>
      <input type="checkbox" bind:checked={flushHeader} />
      {copy('flushHeader', 'Flush header')}
    </label>
    <label>
      <input type="checkbox" bind:checked={flushContent} />
      {copy('flushContent', 'Flush content')}
    </label>
    <label>
      <input type="checkbox" bind:checked={flushFooter} />
      {copy('flushFooter', 'Flush footer')}
    </label>
  </div>
  <Container
    data-testid="foundations-container-padding"
    headerPadding={flushHeader ? 'none' : 'normal'}
    contentPadding={flushContent ? 'none' : 'normal'}
    footerPadding={flushFooter ? 'none' : 'normal'}
  >
    {#snippet media()}<p class="media">{copy('stationOverview', 'Station overview')}</p>{/snippet}
    {#snippet header()}<Header level={5}>
        {copy('stationPolicy', 'Station policy')}
      </Header>{/snippet}
    <p>{copy('policyActive', 'Policy status: active')}</p>
    {#snippet footer()}<Button>{copy('savePolicy', 'Save policy')}</Button>{/snippet}
  </Container>

  <div class="padding-controls">
    <label>{copy('mediaWidth', 'Side media width')} <input bind:value={mediaWidth} /></label>
    <label><input type="checkbox" bind:checked={sideRtl} /> {copy('rtl', 'Right to left')}</label>
  </div>
  <Container
    data-testid="foundations-container-side"
    dir={sideRtl ? 'rtl' : undefined}
    mediaPosition="side"
    mediaWidth={mediaWidth || undefined}
    headerPadding={flushHeader ? 'none' : 'normal'}
    contentPadding={flushContent ? 'none' : 'normal'}
    footerPadding={flushFooter ? 'none' : 'normal'}
  >
    {#snippet media()}<img
        class="cover"
        src={picture}
        alt={copy('sitePicture', 'Harbour weather station')}
      />{/snippet}
    {#snippet header()}<Header level={5}>{copy('harbourSite', 'Harbour site')}</Header>{/snippet}
    <p>{copy('racksUsed', 'Two racks in use.')}</p>
    {#snippet footer()}<Button>{copy('openSite', 'Open site')}</Button>{/snippet}
  </Container>

  <div
    class="fitted hielo-container-query"
    style:inline-size={`min(100%, ${width}rem)`}
    data-testid="foundations-container-fitted-box"
  >
    <Container
      data-testid="foundations-container-fitted"
      mediaPosition="side"
      mediaWidth="6rem"
      fitHeight
      contentPadding="none"
    >
      {#snippet media()}<img
          class="cover"
          src={picture}
          alt={copy('sitePicture', 'Harbour weather station')}
        />{/snippet}
      {#snippet header()}<Header level={5}>
          {copy('rackActivity', 'Rack activity')}
        </Header>{/snippet}
      <ul>
        {#each events as event (event)}<li>
            {copy('uploaded', 'Object {number} uploaded').replace('{number}', String(event))}
          </li>{/each}
      </ul>
      {#snippet footer()}<Button>{copy('exportActivity', 'Export activity')}</Button>{/snippet}
    </Container>
  </div>

  <div class="padding-controls" data-testid="foundations-preview-controls">
    <label>
      <input type="checkbox" bind:checked={showPreviewHeader} />
      {copy('showPreviewHeader', 'Show preview header')}
    </label>
    <label>
      <input type="checkbox" bind:checked={showPreviewFooter} />
      {copy('showPreviewFooter', 'Show preview footer')}
    </label>
  </div>
  <div class="fitted hielo-container-query" style:inline-size={`min(100%, ${width}rem)`}>
    {#snippet previewHeader()}<Header level={5}>
        {copy('harbourSite', 'Harbour site')}
      </Header>{/snippet}
    {#snippet previewFooter()}<Button>{copy('openSite', 'Open site')}</Button>{/snippet}
    <Container
      data-testid="foundations-container-preview"
      mediaPosition="side"
      mediaWidth="6rem"
      fitHeight
      header={showPreviewHeader ? previewHeader : undefined}
      footer={showPreviewFooter ? previewFooter : undefined}
      headerPadding={flushHeader ? 'none' : 'normal'}
      footerPadding={flushFooter ? 'none' : 'normal'}
    >
      {#snippet media()}<img
          class="cover preview-picture"
          src={picture}
          alt={copy('sitePicture', 'Harbour weather station')}
        />{/snippet}
    </Container>
  </div>

  <h3>{copy('classes', 'With the classes')}</h3>
  <div class="hielo-content-layout" data-testid="foundations-classes">
    <div class="hielo-content-layout__header">
      <div class="hielo-header station-header-surface">
        <div class="hielo-header__title-group">
          <h4 id="foundations-title-classes" class="hielo-header__heading">
            {copy('stationSettings', 'Station settings')}
          </h4>
          <p class="hielo-header__description">
            {copy('stationAccess', 'Readings and access for harbour-station')}
          </p>
        </div>
        <div class="hielo-header__actions">
          <Button>{copy('edit', 'Edit')}</Button><Button>{copy('delete', 'Delete')}</Button>
        </div>
      </div>
    </div>
    <div class="hielo-content-layout__body">
      <div class="hielo-container">
        <div class="hielo-container__header">
          <div class="hielo-header">
            <div class="hielo-header__title-group">
              <h5 class="hielo-header__heading">{copy('general', 'General')}</h5>
            </div>
          </div>
        </div>
        <div class="hielo-container__body">
          <div class="hielo-space-between">
            <div
              class="hielo-grid hielo-column-layout hielo-column-layout--columns-4 hielo-column-layout--dividers"
            >
              {#each settings as [name, value] (name)}
                <div>
                  <div class="hielo-box hielo-box--secondary">{name}</div>
                  {value}
                </div>
              {/each}
            </div>
            <hr class="hielo-divider" />
            <p>{copy('revisions', 'Versioning keeps every revision of every object.')}</p>
          </div>
        </div>
        <div class="hielo-container__footer">
          <Button>{copy('saveSettings', 'Save settings')}</Button>
        </div>
      </div>
    </div>
  </div>

  <div class="padding-controls">
    <label>
      <input type="checkbox" bind:checked={overlapHeader} />
      {copy('overlapHeader', 'Overlap header and content')}
    </label>
    <label>
      <input type="checkbox" bind:checked={insetPage} />
      {copy('insetPage', 'Inset page content')}
    </label>
  </div>

  <ContentLayout
    maxContentWidth="30rem"
    overlap={overlapHeader}
    padding={insetPage ? 'inset' : 'none'}
    data-testid="foundations-placement"
  >
    {#snippet notifications()}<p>
        {copy('maintenance', 'Scheduled storage maintenance')}
      </p>{/snippet}
    {#snippet breadcrumbs()}<nav aria-label={copy('stationPath', 'Station path')}>
        <a href="#/table">{copy('storage', 'Storage')}</a>
      </nav>{/snippet}
    {#snippet header()}<Header level={4}>{copy('usage', 'Usage by station')}</Header>{/snippet}
    {#snippet secondaryHeader()}
      <Header level={5} fontSize={3} data-testid="foundations-heading-size">
        {copy('monthly', 'Monthly totals')}
      </Header>
    {/snippet}
    <p>26</p>
  </ContentLayout>
</div>

<div style:inline-size="min(100%, {width}rem)">
  <h3>{copy('editorialTitle', 'Field notes')}</h3>
  <ColumnLayout
    minColumnWidth="20rem"
    style="max-inline-size: 120ch; overflow-wrap: anywhere"
    data-testid="foundations-editorial"
  >
    <TextContent>
      <h4>{copy('editorialReadings', 'Review readings')}</h4>
      <p>
        {copy(
          'editorialReadingsBody',
          'The harbour station uploads readings each hour. Check neighboring records before correcting a reading.',
        )}
        <a href="#/table">{copy('editorialReadingsLink', 'Browse readings')}</a>
      </p>
    </TextContent>
    <TextContent>
      <h4>{copy('editorialArchive', 'Find archived files')}</h4>
      <p>
        {copy(
          'editorialArchiveBody',
          'The archive keeps the original files by station and month. Use the file browser to find the source for a reading.',
        )}
        <a href="#/files">{copy('editorialArchiveLink', 'Open the archive')}</a>
      </p>
    </TextContent>
  </ColumnLayout>
</div>

<div class="padding-controls">
  <label>
    <input type="checkbox" bind:checked={stickyActivity} />
    {copy('stickyActivity', 'Sticky activity header')}
  </label>
  <label>{copy('activityOffset', 'Activity offset')} <input bind:value={activityOffset} /></label>
</div>

<!-- Each scrollport is a named focus stop, so the keyboard can scroll it. The archive panel sits
     inside the offset Header, whose offset it must not inherit. -->
<!-- svelte-ignore a11y_no_noninteractive_tabindex -->
<div
  class="scrollport activity-scrollport"
  role="region"
  aria-labelledby="foundations-activity"
  tabindex="0"
  data-testid="foundations-sticky"
>
  <Header
    level={4}
    headingId="foundations-activity"
    sticky={stickyActivity}
    stickyOffset={activityOffset}
    data-testid="foundations-activity-header"
  >
    {copy('activity', 'Activity')}
    {#snippet secondaryContent()}
      <!-- svelte-ignore a11y_no_noninteractive_tabindex -->
      <div
        class="scrollport archive"
        role="region"
        aria-labelledby="foundations-archived"
        tabindex="0"
        data-testid="foundations-sticky-nested"
      >
        <Header
          level={5}
          headingId="foundations-archived"
          sticky
          data-testid="foundations-archived-header"
        >
          {copy('archived', 'Archived')}
        </Header>
        {#each events as event (event)}<p>
            {copy('uploadedArchive', 'Object {number} uploaded to the archive').replace(
              '{number}',
              String(event),
            )}
          </p>{/each}
      </div>
    {/snippet}
  </Header>
  {#each events as event (event)}<p>
      {copy('uploaded', 'Object {number} uploaded').replace('{number}', String(event))}
    </p>{/each}
</div>

<!-- svelte-ignore a11y_no_noninteractive_tabindex -->
<div
  class="container-scrollport hielo-container-query"
  role="region"
  aria-label={copy('rackActivity', 'Rack activity')}
  tabindex="0"
  data-testid="container-sticky-scrollport"
>
  <Container stickyHeader stickyHeaderOffset="1.5rem" mediaPosition="side" mediaWidth="6rem">
    {#snippet media()}<img
        class="cover"
        src={picture}
        alt={copy('sitePicture', 'Harbour weather station')}
      />{/snippet}
    {#snippet header()}
      <SpaceBetween size={2}>
        <Header level={4}>{copy('rackActivity', 'Rack activity')}</Header>
        <p>{copy('stationAccess', 'Readings and access for harbour-station')}</p>
        <div>
          <Button data-testid="container-sticky-action">
            {copy('exportActivity', 'Export activity')}
          </Button>
        </div>
      </SpaceBetween>
    {/snippet}
    <SpaceBetween>
      <div>
        <Button data-testid="container-sticky-body-action">
          {copy('edit', 'Edit')}
        </Button>
      </div>
      {#each events.slice(0, 4) as event (event)}
        <p>{copy('uploaded', 'Object {number} uploaded').replace('{number}', String(event))}</p>
      {/each}
      <!-- svelte-ignore a11y_no_noninteractive_tabindex -->
      <div
        class="container-scrollport container-scrollport--nested"
        role="region"
        aria-label={copy('archived', 'Archived')}
        tabindex="0"
        data-testid="container-sticky-nested"
      >
        <Container stickyHeader>
          {#snippet header()}<Header level={5}>{copy('archived', 'Archived')}</Header>{/snippet}
          <SpaceBetween>
            {#each events as event (event)}
              <p>
                {copy('uploaded', 'Object {number} uploaded').replace('{number}', String(event))}
              </p>
            {/each}
          </SpaceBetween>
        </Container>
      </div>
      {#each events.slice(4) as event (event)}
        <p>{copy('uploaded', 'Object {number} uploaded').replace('{number}', String(event))}</p>
      {/each}
    </SpaceBetween>
  </Container>
</div>

<div class="fitted">
  <Container
    fitHeight
    stickyHeader
    stickyHeaderOffset="1.5rem"
    headerPadding="none"
    data-testid="container-sticky-fitted"
  >
    {#snippet header()}<Header level={4}>
        {copy('stationPolicy', 'Station policy')}
      </Header>{/snippet}
    <SpaceBetween>
      {#each events as event (event)}
        <p>{copy('uploaded', 'Object {number} uploaded').replace('{number}', String(event))}</p>
      {/each}
    </SpaceBetween>
    {#snippet footer()}<Button>{copy('savePolicy', 'Save policy')}</Button>{/snippet}
  </Container>
</div>

<SpaceBetween direction="horizontal" align="center" data-testid="foundations-divider-row">
  <span>{copy('regionStatus', 'Region: {region}').replace('{region}', 'eu-north-1')}</span>
  <Divider orientation="vertical" />
  <span>{copy('readingStatus', 'Reading state: Raw')}</span>
</SpaceBetween>

<style>
  .width {
    display: inline-flex;
    gap: var(--hielo-space-3);
    align-items: center;
  }

  .padding-controls {
    display: flex;
    flex-wrap: wrap;
    gap: var(--hielo-space-3);
  }

  .media {
    background: var(--hielo-color-surface-hover);
  }

  .cover {
    display: block;
    inline-size: 100%;
    block-size: 100%;
    object-fit: cover;
  }

  .fitted {
    block-size: 14rem;
  }

  .container-scrollport {
    block-size: 18rem;
    max-inline-size: 42rem;
    overflow: auto;
    border: 1px solid var(--hielo-color-border);
  }

  .container-scrollport--nested {
    block-size: 9rem;
  }

  .preview-picture {
    block-size: 20rem;
  }

  .region {
    --hielo-grid-column-min: 8rem;
    max-width: 100%;
    margin-block: var(--hielo-space-4);
    padding: var(--hielo-space-4);
    border: 1px dashed var(--hielo-color-border);
    border-radius: var(--hielo-radius-1);
  }

  .region :global(.station-header-surface) {
    padding: var(--hielo-space-4);
    border: 1px solid var(--hielo-color-border);
    border-radius: var(--hielo-radius-1);
    background-color: var(--hielo-color-surface);
    color: var(--hielo-color-text);
  }

  .scrollport {
    max-block-size: 12rem;
    overflow: auto;
    margin-block: var(--hielo-space-4);
    padding-inline: var(--hielo-space-4);
    border: 1px solid var(--hielo-color-border);
    scroll-padding-block-start: 4rem;
  }

  .activity-scrollport::before {
    content: '';
    display: block;
    block-size: 1.5rem;
  }

  .archive {
    max-block-size: 5rem;
    margin-block: 0;
    scroll-padding-block-start: 2rem;
  }

  h3 {
    margin-block: var(--hielo-space-4) var(--hielo-space-3);
    font-size: var(--hielo-font-size-2);
  }

  p {
    margin: 0;
  }
</style>
