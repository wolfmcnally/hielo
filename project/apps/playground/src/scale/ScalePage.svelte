<!--
  Large collections with virtualization on: a 100,000-row flat table, a deep and a wide local
  tree, and a slow remote cabinet of 60 prefixes that fails every seventh child listing. Each
  shows as a table, a hierarchical table or a tree; Expand all and Collapse all take per-action
  limits; the request log records every listing and how it ended.
-->
<script lang="ts">
  import type { ResourceRecord } from '@wolfmcnally/hielo-core';
  import { ResourceTable, ResourceTree, useHieloLocale } from '@wolfmcnally/hielo';
  import type { Rearrange, TableColumn } from '@wolfmcnally/hielo';
  import { createResourceCollection } from '@wolfmcnally/hielo/state';
  import { untrack } from 'svelte';
  import type { ExpandAllResult, ResourceCollection } from '@wolfmcnally/hielo/state';

  import { createSimulatedSource } from '../simulated-source';
  import type { ObjectValue, RequestLogEntry } from '../simulated-source';
  import { formatSize } from '../table/objects';
  import type { StoredObject } from '../table/objects';
  import { scaleFixtures } from './scale-fixtures';
  import type { ScaleNode } from './scale-fixtures';

  import { useDemoCopy } from '../../../../docs/examples/locale/demo-copy.js';

  import { fillCopy, requestOutcomeText, readingStateLabel } from '../table/collection-copy';

  const t = useDemoCopy('collections');

  const locale = useHieloLocale();

  let { fixture, view }: { fixture: string; view: string } = $props();
  // The page is created per route, so its fixture is fixed.
  const chosen = untrack(() => fixture);

  const virtualization = { height: '480px', overscan: 6 };
  let insetHeader = $state(false);
  const access = {
    searchable: (value: { name: string }) => [value.name],
    property: (value: unknown, property: string) => (value as Record<string, unknown>)[property],
  };

  // Requests, in the order they started, with how each ended.
  let requests = $state<RequestLogEntry[]>([]);
  function log(entry: RequestLogEntry) {
    const at = requests.findIndex((known) => known.id === entry.id);
    requests = at < 0 ? [...requests, { ...entry }] : requests.with(at, { ...entry });
  }

  // The remote cabinet's latency, read by each request as it starts.
  const settings = { delayMs: 400, fail: false, parents: 60, childrenPer: 100, failEvery: 7 };
  let latency = $state(400);
  $effect(() => {
    settings.delayMs = latency;
  });

  let maxRows = $state(2000);
  let maxLoads = $state(10);
  let result = $state<ExpandAllResult>();

  const flatColumns: TableColumn<StoredObject>[] = $derived([
    { id: 'name', header: t('name', 'Name'), value: (value) => value.name, rowHeader: true },
    { id: 'type', header: t('type', 'Type'), value: (value) => value.type },
    {
      id: 'size',
      header: t('size', 'Size'),
      value: (value) => value.size,
      text: (value) => formatSize(value.size, locale.format),
      align: 'end',
    },
    {
      id: 'class',
      header: t('reading-state', 'Reading state'),
      value: (value) => value.readingState,
      text: (value) => readingStateLabel(t, value.readingState),
    },
  ]);
  const nodeColumns: TableColumn<ScaleNode | ObjectValue>[] = $derived([
    { id: 'name', header: t('name', 'Name'), value: (value) => value.name, rowHeader: true },
    {
      id: 'kind',
      header: t('kind', 'Kind'),
      value: (value) => value.kind,
      text: (value) => {
        switch (value.kind) {
          case 'folder':
            return t('folder', 'folder');
          case 'file':
            return t('file', 'file');
          case 'prefix':
            return t('prefix', 'prefix');
          case 'object':
            return t('object', 'Object');
        }
      },
    },
  ]);

  // One controller for the chosen fixture, unpaged for local data.
  const fixtures = scaleFixtures();
  let flatRecords = $state.raw(fixtures.flat100k);
  let localNodes = $state.raw(chosen === 'wide' ? fixtures.wideTree : fixtures.deepTree);
  const flat =
    chosen === 'flat'
      ? createResourceCollection<StoredObject>({
          local: {
            records: () => flatRecords,
            access,
            columns: {
              name: { value: (value) => value.name },
              size: { value: (value) => value.size },
            },
          },
          selection: { mode: 'multiple' },
        })
      : undefined;
  const nodes: ResourceCollection<ScaleNode | ObjectValue> | undefined =
    chosen === 'flat'
      ? undefined
      : chosen === 'remote'
        ? (createResourceCollection<ObjectValue>({
            source: createSimulatedSource(settings, log),
            selection: { mode: 'multiple' },
            query: { initial: { page: { kind: 'cursor', size: 100 } } },
            childPageSize: 100,
          }) as ResourceCollection<ScaleNode | ObjectValue>)
        : (createResourceCollection<ScaleNode>({
            local: {
              records: () => localNodes,
              access,
              columns: { name: { value: (value) => value.name } },
            },
            selection: { mode: 'multiple' },
          }) as ResourceCollection<ScaleNode | ObjectValue>);
  const name = (record: ResourceRecord<ScaleNode | ObjectValue>) => record.value.name;

  // The local trees rearrange in memory: dragging near the region's edge scrolls it, so a drop
  // can reach a folder that was not rendered when the drag began. A move settles after a short
  // delay, as a server's would, and leaves the destination as it was (collapsed or open).
  type Node = ScaleNode | ObjectValue;
  const rearrange: Rearrange<Node> | undefined =
    chosen === 'deep' || chosen === 'wide'
      ? {
          isDestination: (record) => (record.value as ScaleNode).kind === 'folder',
          onMove: async (ids, target) => {
            await new Promise((settled) => setTimeout(settled, 300));
            const moving = new Set(ids);
            localNodes = localNodes.map((record) => {
              if (!moving.has(record.id)) {
                return record;
              }
              const moved: ResourceRecord<ScaleNode> = {
                id: record.id,
                value: record.value,
                ...(record.hasChildren === undefined ? {} : { hasChildren: record.hasChildren }),
              };
              return target === null ? moved : { ...moved, parentId: target };
            });
          },
        }
      : undefined;

  function expandAll() {
    result = nodes?.expandAll({ maxRows, maxLoads });
  }
  function collapseAll() {
    result = undefined;
    nodes?.collapseAll();
  }

  // For the browser suite: removes an object, as a delete elsewhere would, and marks when
  // the page first painted its rows.
  $effect(() => {
    const page = window as unknown as { hieloRemoveObject?: (id: string) => void };
    page.hieloRemoveObject = (id) => {
      flatRecords = flatRecords.filter((record) => record.id !== id);
    };
    requestAnimationFrame(() => performance.mark('hielo-scale-ready'));
    return () => {
      delete page.hieloRemoveObject;
    };
  });
</script>

<h1>{t('large-collections', 'Large collections')}</h1>
<p>
  {t('fixtures', 'Fixtures:')}
  <a href="#/scale/flat/table">{t('hundred-thousand', '100,000 rows')}</a> ·
  <a href="#/scale/deep/tree">{t('deep-tree', 'deep tree')}</a> ·
  <a href="#/scale/deep/treegrid">{t('deep-treegrid', 'deep hierarchical table')}</a> ·
  <a href="#/scale/wide/tree">{t('wide-tree', 'wide tree')}</a> ·
  <a href="#/scale/remote/tree">{t('remote-tree', 'remote tree')}</a> ·
  <a href="#/scale/remote/treegrid">{t('remote-treegrid', 'remote hierarchical table')}</a>
</p>

{#if nodes !== undefined}
  <div class="scale-controls">
    <label>
      {t('row-limit', 'Row limit')} <input type="number" min="0" bind:value={maxRows} />
    </label>
    <label>
      {t('listing-limit', 'Listing limit')} <input type="number" min="0" bind:value={maxLoads} />
    </label>
    <button type="button" class="plain" onclick={expandAll}>{t('expand-all', 'Expand all')}</button>
    <button type="button" class="plain" onclick={collapseAll}>
      {t('collapse-all', 'Collapse all')}
    </button>
    {#if chosen === 'remote'}
      <label>
        {t('latency', 'Latency (ms)')} <input type="number" min="0" bind:value={latency} />
      </label>
    {/if}
    <output data-testid="expand-result">
      {#if result?.refused}
        {t('expand-refused', 'Refused while searching')}
      {:else if result}
        {@const summary = fillCopy(
          t('open-summary', 'Opened {opened}, {rows} rows, {listings} listings'),
          { opened: result.added, rows: result.rows, listings: result.loads },
        )}
        {result.stopped === 'rows'
          ? fillCopy(t('stopped-row-limit', '{summary}, stopped by the row limit'), { summary })
          : result.stopped === 'loads'
            ? fillCopy(t('stopped-listing-limit', '{summary}, stopped by the listing limit'), {
                summary,
              })
            : summary}
      {/if}
    </output>
  </div>
{/if}

{#if flat !== undefined}
  <label>
    <input type="checkbox" bind:checked={insetHeader} />
    {t('inset-header', 'Inset sticky header')}
  </label>
  <ResourceTable
    label={t('objects', 'Objects')}
    collection={flat}
    columns={flatColumns}
    {virtualization}
    stickyHeader
    stickyHeaderOffset={insetHeader ? '2.5rem' : undefined}
  />
{:else if nodes !== undefined && view === 'tree'}
  <ResourceTree
    label={t('large-tree', 'Large tree')}
    collection={nodes}
    itemLabel={name}
    {virtualization}
    {rearrange}
  />
{:else if nodes !== undefined}
  <ResourceTable
    label={t('large-hierarchy', 'Large hierarchy')}
    collection={nodes}
    columns={nodeColumns}
    hierarchical
    {virtualization}
    {rearrange}
  />
{/if}

{#if fixture === 'remote'}
  <h2>{t('requests', 'Requests')}</h2>
  <ol class="scale-log" aria-label={t('requests', 'Requests')}>
    {#each requests as entry (entry.id)}
      <li data-outcome={entry.outcome}>{entry.what}: {requestOutcomeText(t, entry.outcome)}</li>
    {/each}
  </ol>
{/if}

<style>
  .scale-controls {
    display: flex;
    flex-wrap: wrap;
    gap: var(--hielo-space-3);
    align-items: center;
    margin-block: var(--hielo-space-3);
  }

  .scale-controls input {
    width: 6rem;
  }

  .scale-log {
    max-height: 12rem;
    overflow: auto;
    font-size: var(--hielo-font-size-1);
  }
</style>
