<!--
  A table whose application owns its query, selection and preferences. The owner accepts each
  proposal, declines it, or applies it late (the query and selection after 200 ms, the
  preferences after 600 ms, as a slow store would), so the table's behaviour under each owner
  can be seen. One column id holds a space and quotes, which ids may. The Tags column's cells
  hold a widget made focusable with tabindex, a hidden button and a Pin button that becomes
  enabled in place, as consumer cell content may.
-->
<script lang="ts">
  import type {
    CollectionPreferences,
    CollectionQuery,
    FilterExpression,
    SelectionState,
  } from '@wolfmcnally/hielo-core';
  import {
    ResourceTable,
    type FilterProperty,
    type TableColumn,
    useHieloLocale,
  } from '@wolfmcnally/hielo';
  import type { CollectionRow } from '@wolfmcnally/hielo/state';

  import { formatSize, objectRecords } from './objects';
  import type { StoredObject } from './objects';

  import { useDemoCopy } from '../../../../docs/examples/locale/demo-copy.js';

  const t = useDemoCopy('collections');

  const locale = useHieloLocale();

  const records = objectRecords(45);
  const SIZE = 'size "in bytes"';
  const columns: TableColumn<StoredObject>[] = $derived([
    { id: 'name', header: t('name', 'Name'), value: (v) => v.name },
    { id: 'type', header: t('type', 'Type'), value: (v) => v.type },
    {
      id: SIZE,
      header: t('size', 'Size'),
      value: (v) => v.size,
      text: (v) => formatSize(v.size, locale.format),
    },
    { id: 'tags', header: t('tags', 'Tags'), value: (v) => v.type, sortable: false, cell: tags },
  ]);
  let pins = $state(false);
  // Off by default: the table then declares no filters, though an applied one still shows.
  let declareFilters = $state(false);
  const typeFilter: FilterProperty[] = $derived([
    {
      property: 'type',
      label: t('type', 'Type'),
      kind: 'option',
      options: ['csv', 'json', 'log', 'parquet', 'png'].map((t) => ({ value: t, label: t })),
    },
  ]);

  let owner = $state<'accept' | 'decline' | 'delay'>('accept');
  let query = $state.raw<CollectionQuery>({ page: { kind: 'offset', index: 1, size: 10 } });
  let selection = $state.raw<SelectionState>({ selected: new Set() });
  let preferences = $state.raw<CollectionPreferences | undefined>(undefined);
  let reported = $state<string>();
  let proposedQuery = $state.raw<CollectionQuery>();

  function propose(apply: () => void, lateMs: number) {
    if (owner === 'accept') {
      apply();
    } else if (owner === 'delay') {
      setTimeout(apply, lateMs);
    }
  }

  const groupType = (value: string) => ({
    kind: 'compare' as const,
    property: 'type',
    operator: '=' as const,
    value,
  });
  function groupedFilter(sibling: string): FilterExpression {
    return {
      kind: 'or',
      operands: [
        { kind: 'and', operands: [groupType('csv')] },
        { kind: 'or', operands: [groupType('csv'), groupType(sibling)] },
      ],
    };
  }
  const repeatedGroups: FilterExpression = {
    kind: 'or',
    operands: [
      { kind: 'and', operands: [groupType('csv')] },
      { kind: 'or', operands: [groupType('png')] },
      { kind: 'and', operands: [groupType('csv')] },
    ],
  };

  const deepGroup: FilterExpression = {
    kind: 'or',
    operands: [groupType('csv'), groupType('png')],
  };
  const nestedGroups: FilterExpression = {
    kind: 'or',
    operands: [
      { kind: 'and', operands: [deepGroup, groupType('log'), deepGroup] },
      groupType('csv'),
    ],
  };

  const flatGroupCandidates: FilterExpression = {
    kind: 'or',
    operands: [groupType('csv'), groupType('png'), groupType('csv')],
  };
  const separatedGroupCandidates: FilterExpression = {
    kind: 'or',
    operands: [groupType('csv'), { kind: 'and', operands: [groupType('json')] }, groupType('png')],
  };

  function applyExternalFilter(filter: FilterExpression) {
    query = { ...query, filter, page: { kind: 'offset', index: 1, size: query.page?.size ?? 10 } };
  }

  // Not a flat list of comparisons, so the table shows it as one Custom filter token: the
  // objects that are png or csv.
  const customFilter: FilterExpression = {
    kind: 'not',
    operand: {
      kind: 'and',
      operands: [
        { kind: 'compare', property: 'type', operator: '!=', value: 'png' },
        { kind: 'compare', property: 'type', operator: '!=', value: 'csv' },
      ],
    },
  };
</script>

<h1>{t('controlled-objects', 'Controlled objects')}</h1>
<nav aria-label={t('examples', 'Examples')}>
  <a href="#/">{t('home', 'Home')}</a>
  <a href="#/table">{t('local-objects', 'Local objects')}</a>
</nav>
<fieldset>
  <legend>{t('owner', 'Owner')}</legend>
  <label>
    <input type="radio" bind:group={owner} value="accept" />
    {t('accept-changes', 'Accept changes')}
  </label>
  <label>
    <input type="radio" bind:group={owner} value="decline" />
    {t('decline-changes', 'Decline changes')}
  </label>
  <label>
    <input type="radio" bind:group={owner} value="delay" />
    {t('delay-changes', 'Apply changes late')}
  </label>
</fieldset>
<label><input type="checkbox" bind:checked={pins} /> {t('enable-pins', 'Enable pins')}</label>
<button
  type="button"
  class="plain"
  onclick={() =>
    (query = {
      ...query,
      filter: customFilter,
      page: { kind: 'offset', index: 1, size: query.page?.size ?? 10 },
    })}
>
  {t('apply-custom-filter', 'Apply a custom filter')}
</button>
<button type="button" class="plain" onclick={() => applyExternalFilter(groupedFilter('png'))}>
  {t('apply-group-filter', 'Apply a grouped filter')}
</button>
<button
  type="button"
  class="plain"
  onclick={() => setTimeout(() => applyExternalFilter(groupedFilter('json')), 1000)}
>
  {t('schedule-group', 'Schedule grouped update')}
</button>
<button
  type="button"
  class="plain"
  onclick={() => setTimeout(() => applyExternalFilter(customFilter), 1000)}
>
  {t('schedule-custom', 'Schedule custom update')}
</button>
<button type="button" class="plain" onclick={() => applyExternalFilter(nestedGroups)}>
  {t('nested-groups', 'Apply nested groups')}
</button>
<button type="button" class="plain" onclick={() => applyExternalFilter(repeatedGroups)}>
  {t('repeated-groups', 'Apply repeated groups')}
</button>
<button
  type="button"
  class="plain"
  onclick={() =>
    applyExternalFilter({
      kind: 'or',
      operands: [{ kind: 'and', operands: [groupType('csv')] }, groupType('png')],
    })}
>
  {t('mixed-group-filter', 'Apply a mixed grouped filter')}
</button>
<button type="button" class="plain" onclick={() => applyExternalFilter(flatGroupCandidates)}>
  {t('flat-group-candidates', 'Apply flat group candidates')}
</button>
<button type="button" class="plain" onclick={() => applyExternalFilter(separatedGroupCandidates)}>
  {t('separated-group-candidates', 'Apply separated group candidates')}
</button>
<label>
  <input type="checkbox" bind:checked={declareFilters} />
  {t('declare-type', 'Declare a Type filter')}
</label>

{#snippet tags(row: CollectionRow<StoredObject>)}
  <span class="tag" role="button" tabindex="0">{row.record.value.type}</span>
  <button type="button" class="plain" hidden>{t('hidden', 'Hidden')}</button>
  <button type="button" class="plain pin" disabled={!pins}>{t('pin', 'Pin')}</button>
{/snippet}

<ResourceTable
  keyboardNavigation
  label={t('controlled-objects', 'Controlled objects')}
  {records}
  {columns}
  filters={declareFilters ? typeFilter : undefined}
  groupCreation
  multiSort="menu"
  pageSizes={[10, 20]}
  selection={{ mode: 'single' }}
  query={{ value: () => query }}
  onQueryChange={(next) => {
    proposedQuery = next;
    propose(() => (query = next), 200);
  }}
  selected={{ value: () => selection }}
  onSelectionChange={(next) => propose(() => (selection = next), 200)}
  preferences={{ value: () => preferences }}
  onPreferencesChange={(next) => {
    reported = JSON.stringify(next);
    propose(() => (preferences = next), 600);
  }}
/>

<p>
  {t('applied-query', 'Applied query:')}
  <code data-testid="applied-query">{JSON.stringify(query)}</code>
</p>
<p hidden>
  <code data-testid="submitted-query">{JSON.stringify(proposedQuery)}</code>
</p>
<p>
  {t('reported-preferences', 'Last reported preferences:')}
  <code data-testid="reported">{reported ?? t('none', 'none')}</code>
</p>
