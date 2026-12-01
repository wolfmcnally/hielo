<!--
  The objects collection as cards, over the application's own controller (local records, or the
  simulated remote source with a switch that makes requests fail), with search, a property
  filter, selection, preferences and paging; then one item card on its own.
-->
<script lang="ts">
  import type { CollectionPreferences, ResourceId } from '@wolfmcnally/hielo-core';
  import { untrack } from 'svelte';
  import {
    Button,
    Cards,
    columnData,
    Dialog,
    ItemCard,
    Link,
    useHieloLocale,
    type CardsProps,
    type FilterProperty,
    type TableColumn,
  } from '@wolfmcnally/hielo';
  import {
    createResourceCollection,
    type CollectionRow,
    type ResourceCollection,
  } from '@wolfmcnally/hielo/state';

  import { createObjectSource, type ObjectSourceSettings } from '../table/object-source';
  import {
    READING_STATE_LABELS,
    formatSize,
    objectRecords,
    type StoredObject,
  } from '../table/objects';

  import { useDemoCopy } from '../../../../docs/examples/locale/demo-copy.js';

  import { fillCopy, readingStateLabel, readingStateOptions } from '../table/collection-copy';

  const t = useDemoCopy('collections');

  let { variant }: { variant: 'local' | 'remote' | 'single' } = $props();

  const locale = useHieloLocale();
  const records = objectRecords();
  const dataSections: TableColumn<StoredObject>[] = $derived([
    { id: 'name', header: t('name', 'Name'), value: (v) => v.name, cell: objectLink },
    { id: 'type', header: t('type', 'Type'), value: (v) => v.type },
    {
      id: 'size',
      header: t('size', 'Size'),
      value: (v) => v.size,
      text: (v) => formatSize(v.size, locale.format),
    },
    {
      id: 'readingState',
      header: t('reading-state', 'Reading state'),
      value: (v) => v.readingState,
      text: (v) => READING_STATE_LABELS[v.readingState],
    },
  ]);
  // The controller searches the original storage names. Cards also use display text for stale rows.
  const sections = $derived(
    dataSections.map((section) =>
      section.id === 'readingState'
        ? { ...section, text: (value: StoredObject) => readingStateLabel(t, value.readingState) }
        : section,
    ),
  );
  const filters: FilterProperty[] = $derived([
    {
      property: 'type',
      label: t('type', 'Type'),
      kind: 'option',
      options: ['csv', 'json', 'log', 'parquet', 'png'].map((t) => ({ value: t, label: t })),
    },
    {
      property: 'readingState',
      label: t('reading-state', 'Reading state'),
      kind: 'option',
      options: readingStateOptions(t),
    },
  ]);

  // Saved preferences seed the page size; the query owns it from then on.
  let saved: CollectionPreferences = $state({
    version: 1,
    pageSize: 6,
    columns: [
      { id: 'name', visible: true },
      { id: 'type', visible: true },
      { id: 'size', visible: true },
      { id: 'readingState', visible: true },
    ],
  });
  const fixtureOptions = untrack(() =>
    typeof window === 'undefined'
      ? new URLSearchParams()
      : new URLSearchParams(window.location.search),
  );
  const customResults = fixtureOptions.has('custom-results');
  const resultAnnouncement: CardsProps<StoredObject>['resultAnnouncement'] = customResults
    ? ({ reason, matchingCount, shownCount, page }) =>
        fillCopy(
          t('accepted-results', 'Accepted {reason}: {matches} matches, {shown} shown, page {page}'),
          {
            reason,
            matches: matchingCount ?? t('unknown', 'unknown'),
            shown: shownCount,
            page: page ?? t('unknown', 'unknown'),
          },
        )
    : undefined;
  const settings: ObjectSourceSettings = $state({
    delayMs: 300,
    fail: false,
    hold: false,
    counts: !fixtureOptions.has('unknown-count'),
  });
  // The page is created once, for the variant it opened with.
  const remote = untrack(() => variant === 'remote');
  const mode = untrack(() => (variant === 'single' ? 'single' : 'multiple'));
  const first = untrack(() => ({
    initial: { page: { kind: 'offset' as const, index: 1, size: saved.pageSize ?? 6 } },
  }));
  const locked = (id: ResourceId): boolean => collection.record(id)?.value.locked === true;
  const source = remote ? createObjectSource(records, 'offset', settings) : undefined;
  const collection: ResourceCollection<StoredObject> =
    source === undefined
      ? createResourceCollection({
          local: { records: () => records, ...columnData(untrack(() => dataSections)) },
          query: first,
          selection: { mode },
          isDisabled: locked,
        })
      : createResourceCollection({
          source,
          query: first,
          selection: { mode },
          isDisabled: locked,
        });

  const cardsPerRow = [
    { minWidth: 500, cards: 3 },
    { minWidth: 360, cards: 2 },
    { minWidth: 620, cards: 4 },
  ];
  let customLayout = $state(false);
  let stickyHeader = $state(false);
  let pinned = $state(false);
  const activateItemCard = fixtureOptions.has('item-card-activation');
  let reportTrigger = $state<HTMLButtonElement>();
  let reportOpen = $state(false);
  let reportOpenCount = $state(0);

  function openReport() {
    reportOpenCount += 1;
    reportOpen = true;
  }

  function openReportFromSurface(event: MouseEvent & { currentTarget: EventTarget & HTMLElement }) {
    if (
      event.defaultPrevented ||
      event.button !== 0 ||
      event.detail === 0 ||
      event.altKey ||
      event.ctrlKey ||
      event.metaKey ||
      event.shiftKey
    ) {
      return;
    }
    const card = event.currentTarget;
    for (const target of event.composedPath()) {
      if (target === card) break;
      // These are the controls this example renders, including the card's native selection input.
      if (target instanceof Element && target.matches('a, button, input')) return;
    }
    const selection = card.ownerDocument.getSelection();
    if (
      selection &&
      !selection.isCollapsed &&
      (card.contains(selection.anchorNode) || card.contains(selection.focusNode))
    ) {
      return;
    }
    reportTrigger?.focus();
    openReport();
  }

  let flush = $state({ header: false, content: false, footer: false });
  let opened = $state<string>();
</script>

{#snippet objectLink(row: CollectionRow<StoredObject>)}
  <Link href="#/cards">{row.record.value.name}</Link>
{/snippet}

<h1>
  {variant === 'remote'
    ? t('remote-cards', 'Remote objects as cards')
    : t('objects-as-cards', 'Objects as cards')}
</h1>
<nav aria-label={t('examples', 'Examples')}>
  <a href="#/">{t('home', 'Home')}</a>
  <a href={variant === 'remote' ? '#/cards' : '#/cards/remote'}>
    {variant === 'remote'
      ? t('local-cards', 'Local objects as cards')
      : t('remote-cards', 'Remote objects as cards')}
  </a>
</nav>

{#if variant === 'remote'}
  <p>
    <label>
      <input type="checkbox" bind:checked={settings.fail} />
      {t('fail-requests', 'Fail requests')}
    </label>
    {#if customResults}
      <label>
        <input type="checkbox" bind:checked={settings.hold} />
        {t('hold-requests', 'Hold requests')}
      </label>
      <Button onclick={() => source?.release()}>{t('release-requests', 'Release requests')}</Button>
      <output data-testid="accepted-card-search">{collection.query.text}</output>
    {/if}
  </p>
{/if}

<p>
  <label>
    <input type="checkbox" bind:checked={stickyHeader} />
    {t('sticky-cards', 'Sticky cards toolbar')}
  </label>
  <label>
    <input type="checkbox" bind:checked={customLayout} />
    {t('cards-per-row', 'Set cards per row')}
  </label>
</p>

<section aria-labelledby="cards-title">
  <h2 id="cards-title">{t('objects', 'Objects')}</h2>
  <Cards
    {collection}
    label={t('objects', 'Objects')}
    {sections}
    {filters}
    {resultAnnouncement}
    showTextSearch={fixtureOptions.has('hide-text-search') ? false : undefined}
    showPreferences={fixtureOptions.has('hide-preferences') ? false : undefined}
    paginationOpenEnd={remote && fixtureOptions.has('open-end') ? true : undefined}
    entireCardClickable={fixtureOptions.has('entire-card-clickable')}
    cardsPerRow={customLayout ? cardsPerRow : undefined}
    {stickyHeader}
    stickyHeaderOffset="2rem"
    preferences={{ initial: saved }}
    onPreferencesChange={(next) => (saved = next)}
    pageSizes={[6, 12, 24]}
    cardDisabledReason={(record) =>
      record.value.locked ? t('card-legal-hold', 'Under a legal hold') : undefined}
  >
    {#snippet cardActions(row)}
      <Button onclick={() => (opened = row.record.value.name)}>{t('open', 'Open')}</Button>
    {/snippet}
  </Cards>
  <p>
    {t('saved-page-size', 'Saved page size:')}
    <output data-testid="cards-saved">{saved.pageSize}</output>
  </p>
  {#if opened}<p>{fillCopy(t('opened-item', 'Opened {name}'), { name: opened })}</p>{/if}
</section>

<section aria-labelledby="card-title">
  <h2 id="card-title">{t('one-item-card', 'One item card')}</h2>
  <fieldset>
    <legend>{t('card-padding', 'Remove card padding')}</legend>
    <label>
      <input type="checkbox" bind:checked={flush.header} />
      {t('card-padding-header', 'Header')}
    </label>
    <label>
      <input type="checkbox" bind:checked={flush.content} />
      {t('card-padding-content', 'Content')}
    </label>
    <label>
      <input type="checkbox" bind:checked={flush.footer} />
      {t('card-padding-footer', 'Footer')}
    </label>
  </fieldset>
  <div class="single">
    <ItemCard
      onclick={activateItemCard ? openReportFromSurface : undefined}
      headerPadding={flush.header ? 'none' : 'normal'}
      contentPadding={flush.content ? 'none' : 'normal'}
      footerPadding={flush.footer ? 'none' : 'normal'}
      sections={[
        { id: 'type', header: t('type', 'Type'), content: 'csv' },
        { id: 'size', header: t('size', 'Size'), content: formatSize(18_200, locale.format) },
        {
          id: 'class',
          header: t('reading-state', 'Reading state'),
          content: t('raw', 'Raw'),
        },
      ]}
      selection={{
        type: 'checkbox',
        checked: pinned,
        label: t('pin-report', 'Pin report-001.csv'),
        onToggle: () => (pinned = !pinned),
      }}
    >
      {#snippet media()}
        <div
          class="inventory-preview"
          role="img"
          aria-label={t('inventory-preview', 'Inventory increased on each of the last three days')}
        >
          <span></span><span></span><span></span>
        </div>
      {/snippet}
      {#snippet title()}
        {#if activateItemCard}
          <Button bind:element={reportTrigger} aria-haspopup="dialog" onclick={openReport}>
            report-001.csv
          </Button>
        {:else}
          report-001.csv
        {/if}
      {/snippet}
      {#snippet description()}{t('daily-inventory', 'Daily inventory report')}{/snippet}
      {#snippet actions()}
        {#if activateItemCard}
          <Link href="data:text/csv,name%2Csize%0Areport-001.csv%2C18200" download="report-001.csv">
            {t('download', 'Download')}
          </Link>
        {:else}
          <Button>{t('download', 'Download')}</Button>
        {/if}
      {/snippet}
      <p class="note">{t('generated-inventory', 'Generated from the object inventory.')}</p>
      {#snippet footer()}{t('last-modified', 'Last modified on 1 November 2026.')}{/snippet}
    </ItemCard>
  </div>
  {#if activateItemCard}
    <Dialog
      bind:open={reportOpen}
      header={fillCopy(t('opened-item', 'Opened {name}'), { name: 'report-001.csv' })}
    >
      <p data-testid="item-card-report" data-open-count={reportOpenCount}>
        {t('generated-inventory', 'Generated from the object inventory.')}
      </p>
    </Dialog>
  {/if}
</section>

<style>
  .single {
    max-width: 22rem;
  }

  .inventory-preview {
    display: flex;
    align-items: end;
    gap: var(--hielo-space-2);
    block-size: 4rem;
    padding: var(--hielo-space-2);
    background: var(--hielo-color-surface);
    border: 1px solid var(--hielo-color-border);
    border-radius: var(--hielo-radius-2);
  }

  .inventory-preview > span {
    flex: 1;
    background: var(--hielo-color-accent);
  }

  .inventory-preview > span:nth-child(1) {
    block-size: 35%;
  }

  .inventory-preview > span:nth-child(2) {
    block-size: 65%;
  }

  .inventory-preview > span:nth-child(3) {
    block-size: 100%;
  }

  .note {
    margin: 0;
    color: var(--hielo-color-text-secondary);
  }
</style>
