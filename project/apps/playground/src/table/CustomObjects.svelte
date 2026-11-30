<!--
  A table the application composes itself from Hielo's table primitives, over its own local
  controller: sortable column headers, a selection column and the objects' names as row
  headers. A switch renders the same table as a native table or as a keyboard grid.
-->
<script lang="ts">
  import { untrack } from 'svelte';
  import { toggleSort } from '@wolfmcnally/hielo-core';
  import {
    Box,
    columnData,
    Pagination,
    TableBody,
    TableBodyCell,
    TableHead,
    TableHeaderCell,
    TableRoot,
    TableRow,
    useHieloLocale,
    type TableColumn,
    type TableRootProps,
  } from '@wolfmcnally/hielo';
  import { createResourceCollection } from '@wolfmcnally/hielo/state';

  import { formatSize, objectRecords } from './objects';
  import type { StoredObject } from './objects';

  import { useDemoCopy } from '../../../../docs/examples/locale/demo-copy.js';

  import { fillCopy } from './collection-copy';

  const t = useDemoCopy('collections');

  const locale = useHieloLocale();

  const records = objectRecords(40);
  const locked = new Set(records.filter((r) => r.value.locked).map((r) => r.id));
  const columns: (TableColumn<StoredObject> & { columnIndex: number })[] = $derived([
    { id: 'name', columnIndex: 2, header: t('name', 'Name'), value: (v) => v.name },
    { id: 'type', columnIndex: 4, header: t('type', 'Type'), value: (v) => v.type },
    { id: 'size', columnIndex: 7, header: t('size', 'Size'), value: (v) => v.size, align: 'end' },
  ]);

  const collection = createResourceCollection({
    local: { records: () => records, ...columnData(untrack(() => columns)) },
    selection: { mode: 'multiple' },
    isDisabled: (id) => locked.has(id),
    query: { initial: { page: { kind: 'offset', index: 1, size: 10 } } },
  });
  $effect(() => collection.connect());

  let mode = $state<'native' | 'grid'>('native');
  // The page is a window of the whole set: the root counts every matching object and the
  // header row (-1 if the total were unknown), and each row states its position in that set,
  // in either mode.
  const paging = $derived(collection.query.page);
  const offset = $derived(
    paging?.kind === 'offset' ? ((collection.pageIndex ?? 1) - 1) * paging.size : 0,
  );
  const matching = $derived(collection.counts.matchingCount);
  // The native table shows four of seven logical columns, including selection.
  // The grid uses the physical count.
  const gridProps = $derived<Pick<TableRootProps, 'grid' | 'rowCount' | 'columnCount'>>({
    grid: mode === 'grid',
    rowCount: matching === undefined ? -1 : matching + 1,
    columnCount: mode === 'grid' ? columns.length + 1 : 7,
  });

  const sort = $derived(collection.query.sort ?? []);
  function sortBy(columnId: string) {
    const next = toggleSort(sort, columnId);
    const page = collection.query.page;
    collection.setQuery({
      ...collection.query,
      sort: next,
      ...(page?.kind === 'offset' ? { page: { ...page, index: 1 } } : {}),
    });
  }
  const directionOf = (columnId: string) => {
    const primary = sort[0];
    return primary?.columnId !== columnId
      ? undefined
      : primary.direction === 'asc'
        ? 'ascending'
        : 'descending';
  };
  // The objects' names stay in view when the table scrolls sideways.
  const nameSticky = { side: 'start', offset: 0, edge: true } as const;
  const cellOf = (column: TableColumn<StoredObject>, value: StoredObject) =>
    column.id === 'size' ? formatSize(value.size, locale.format) : String(column.value(value));
</script>

<h1>{t('custom-objects-table', 'Custom objects table')}</h1>
<nav aria-label={t('examples', 'Examples')}>
  <a href="#/">{t('home', 'Home')}</a>
  <a href="#/table">{t('local-objects', 'Local objects')}</a>
</nav>
<fieldset>
  <legend>{t('keyboard-model', 'Keyboard model')}</legend>
  <label>
    <input type="radio" name="custom-mode" bind:group={mode} value="native" />
    {t('native-table', 'Native table')}
  </label>
  <label>
    <input type="radio" name="custom-mode" bind:group={mode} value="grid" />
    {t('grid', 'Grid')}
  </label>
</fieldset>

<TableRoot label={t('custom-objects', 'Custom objects')} {...gridProps} multiselectable>
  <TableHead>
    <TableRow kind="header" rowIndex={1}>
      <TableHeaderCell kind="select" columnIndex={1}>
        <span class="custom-hidden">{t('selected', 'Selected')}</span>
      </TableHeaderCell>
      {#each columns as column (column.id)}
        <TableHeaderCell
          column={column.id}
          columnIndex={column.columnIndex}
          sort={directionOf(column.id)}
          align={column.align}
          sticky={column.id === 'name' ? nameSticky : undefined}
        >
          <button type="button" class="custom-sort" onclick={() => sortBy(column.id)}>
            {column.header}
          </button>
        </TableHeaderCell>
      {/each}
    </TableRow>
  </TableHead>
  <TableBody>
    {#each collection.rows as row, index (row.record.id)}
      {@const selected = collection.selection.selected.has(row.record.id)}
      <TableRow
        key={row.record.id}
        rowIndex={offset + index + 2}
        {selected}
        shaded={index % 2 === 1}
      >
        <TableBodyCell kind="select" columnIndex={1}>
          <input
            type="checkbox"
            aria-label={fillCopy(t('select-name', 'Select {name}'), {
              name: row.record.value.name,
            })}
            checked={selected}
            disabled={locked.has(row.record.id)}
            onchange={() =>
              selected ? collection.deselect(row.record.id) : collection.select(row.record.id)}
          />
          {#if locked.has(row.record.id)}<Box
              as="span"
              margin={{ inlineStart: 1 }}
              color="secondary"
            >
              {t('locked', 'Locked')}
            </Box>{/if}
        </TableBodyCell>
        {#each columns as column (column.id)}
          {#if column.id === 'name'}
            <TableHeaderCell
              column={column.id}
              columnIndex={column.columnIndex}
              sticky={nameSticky}
            >
              {row.record.value.name}
            </TableHeaderCell>
          {:else}
            <TableBodyCell column={column.id} columnIndex={column.columnIndex} align={column.align}>
              {cellOf(column, row.record.value)}
            </TableBodyCell>
          {/if}
        {/each}
      </TableRow>
    {/each}
  </TableBody>
</TableRoot>
<Pagination {collection} label={t('custom-pages', 'Custom objects pages')} />

<style>
  .custom-sort {
    padding: 0;
    border: 0;
    background: none;
    color: inherit;
    font: inherit;
    cursor: pointer;
  }

  .custom-sort:focus-visible {
    outline: var(--hielo-focus-ring-width) solid var(--hielo-color-focus-ring);
    outline-offset: 2px;
  }

  .custom-hidden {
    position: absolute;
    width: 1px;
    height: 1px;
    overflow: hidden;
    clip-path: inset(50%);
    white-space: nowrap;
  }
</style>
