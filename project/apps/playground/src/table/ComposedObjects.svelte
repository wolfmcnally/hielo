<!--
  A view the application composes itself: its own local controller, built from column
  definitions, with Hielo's search, filter and pagination parts above a list of its own.
-->
<script lang="ts">
  import type { FilterExpression } from '@wolfmcnally/hielo-core';
  import { untrack } from 'svelte';
  import {
    columnData,
    Pagination,
    PropertyFilter,
    TextFilter,
    type FilterProperty,
    type TableColumn,
    useHieloLocale,
  } from '@wolfmcnally/hielo';
  import { createResourceCollection } from '@wolfmcnally/hielo/state';

  import { formatSize, objectRecords } from './objects';
  import type { StoredObject } from './objects';

  import { useDemoCopy } from '../../../../docs/examples/locale/demo-copy.js';

  import { readingStateOptions } from './collection-copy';

  const t = useDemoCopy('collections');

  const locale = useHieloLocale();

  const records = objectRecords();
  const columns: TableColumn<StoredObject>[] = $derived([
    { id: 'name', header: t('name', 'Name'), value: (v) => v.name },
    { id: 'type', header: t('type', 'Type'), value: (v) => v.type },
    { id: 'size', header: t('size', 'Size'), value: (v) => v.size },
    {
      id: 'readingState',
      header: t('reading-state', 'Reading state'),
      value: (v) => v.readingState,
    },
  ]);
  const filters: FilterProperty[] = $derived([
    {
      property: 'type',
      label: t('type', 'Type'),
      kind: 'option',
      options: ['csv', 'json', 'log', 'parquet', 'png'].map((t) => ({ value: t, label: t })),
    },
    { property: 'size', label: t('size-bytes', 'Size in bytes'), kind: 'number' },
    {
      property: 'readingState',
      label: t('reading-state', 'Reading state'),
      kind: 'option',
      options: readingStateOptions(t),
    },
  ]);

  const collection = createResourceCollection({
    local: { records: () => records, ...columnData(untrack(() => columns)) },
    query: { initial: { page: { kind: 'offset', index: 1, size: 10 } } },
  });
  $effect(() => collection.connect());

  let groupPresentation = $state<'expanded' | 'collapsed' | 'read-only'>('expanded');
  const smallCsv: FilterExpression = {
    kind: 'and',
    operands: [
      { kind: 'compare', property: 'type', operator: '=', value: 'csv' },
      { kind: 'compare', property: 'size', operator: '<', value: 250_000 },
    ],
  };
  const reportsOrSmallCsv: FilterExpression = {
    kind: 'or',
    operands: [{ kind: 'text', text: 'report' }, smallCsv],
  };

  const groupedPreset: FilterExpression = {
    kind: 'or',
    operands: [
      {
        kind: 'and',
        operands: [
          {
            kind: 'or',
            operands: [
              { kind: 'compare', property: 'type', operator: '=', value: 'csv' },
              { kind: 'compare', property: 'type', operator: '=', value: 'png' },
            ],
          },
          { kind: 'compare', property: 'size', operator: '<', value: 250_000 },
        ],
      },
      {
        kind: 'or',
        operands: [{ kind: 'compare', property: 'type', operator: '=', value: 'json' }],
      },
    ],
  };

  function applyPreset(filter: FilterExpression): void {
    collection.setQuery({
      ...collection.query,
      filter,
      page: { kind: 'offset', index: 1, size: 10 },
    });
  }
</script>

<h1>{t('composed-objects', 'Composed objects')}</h1>
<nav aria-label={t('examples', 'Examples')}>
  <a href="#/">{t('home', 'Home')}</a>
  <a href="#/table">{t('local-objects', 'Local objects')}</a>
  <a href="#/table/authored-filters">{t('authored-filter-controls', 'Authored filter controls')}</a>
</nav>

<div class="composed-toolbar">
  <label>
    {t('filter-group-presentation', 'Filter group presentation')}
    <select bind:value={groupPresentation}>
      <option value="expanded">{t('filter-group-expanded', 'Expanded')}</option>
      <option value="collapsed">{t('filter-group-collapsed', 'Collapsed')}</option>
      <option value="read-only">{t('filter-group-read-only', 'Read-only')}</option>
    </select>
  </label>
  <TextFilter {collection} label={t('search-objects', 'Search objects')} />
  <PropertyFilter
    {collection}
    properties={filters}
    label={t('filter-objects', 'Filter objects')}
    groupCreation
    {groupPresentation}
  />
  <button type="button" class="plain" onclick={() => applyPreset(groupedPreset)}>
    {t('filter-group-preset', 'Apply nested type and size groups')}
  </button>
  <!-- A filter the application sets on a property the filter does not offer. -->
  <button
    type="button"
    class="plain"
    onclick={() =>
      applyPreset({
        kind: 'and',
        operands: [
          { kind: 'compare', property: 'name', operator: 'contains', value: 'report' },
          { kind: 'compare', property: 'type', operator: '=', value: 'png' },
        ],
      })}
  >
    {t('filter-report', 'Filter png names containing report')}
  </button>
  <button type="button" class="plain" onclick={() => applyPreset(reportsOrSmallCsv)}>
    {t('reports-or-small-csv', 'Reports or small CSV files')}
  </button>
  <button type="button" class="plain" onclick={() => applyPreset(smallCsv)}>
    {t('small-csv-only', 'Small CSV files only')}
  </button>
</div>
<p>
  {t('filter-expression', 'Filter expression:')}
  <code id="filter-expression">{JSON.stringify(collection.query.filter ?? null)}</code>
</p>
<ul class="composed-list" aria-label={t('objects', 'Objects')}>
  {#each collection.rows as row (row.record.id)}
    <li>{row.record.value.name} · {formatSize(row.record.value.size, locale.format)}</li>
  {/each}
</ul>
<Pagination {collection} label={t('objects-pages', 'Objects pages')} />

<style>
  .composed-toolbar {
    display: flex;
    flex-wrap: wrap;
    align-items: center;
    gap: var(--hielo-space-3);
  }

  .composed-list {
    padding-left: var(--hielo-space-5);
  }
</style>
