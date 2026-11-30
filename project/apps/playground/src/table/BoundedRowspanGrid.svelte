<script lang="ts">
  import {
    Button,
    TableBody,
    TableBodyCell,
    TableHead,
    TableHeaderCell,
    TableRoot,
    TableRow,
  } from '@wolfmcnally/hielo';

  import { useDemoCopy } from '../../../../docs/examples/locale/demo-copy.js';

  const t = useDemoCopy('collections');
  const rowCount = 24;
  const rowHeight = 40;
  const spanStart = 9;
  const spanEnd = 12;
  let requestedStart = $state(11);
  let region = $state<HTMLElement>();

  const requestedEnd = $derived(requestedStart + 5);
  const intersectsSpan = $derived(requestedStart <= spanEnd && requestedEnd >= spanStart);
  const first = $derived(intersectsSpan ? Math.min(requestedStart, spanStart) : requestedStart);
  const last = $derived(intersectsSpan ? Math.max(requestedEnd, spanEnd) : requestedEnd);
  const rows = $derived(Array.from({ length: last - first + 1 }, (_, index) => first + index));

  $effect(() => {
    const view = region;
    if (view === undefined) return;
    const row = view.querySelector(`[data-row-key="band-${requestedStart}"]`);
    if (row === null) return;
    view.scrollTop +=
      row.getBoundingClientRect().top - view.getBoundingClientRect().top - view.clientTop;
  });
</script>

<h2>{t('rowspan-band', 'Rowspan in a bounded row band')}</h2>
<Button onclick={() => (requestedStart = requestedStart === 11 ? 19 : 11)}>
  {requestedStart === 11
    ? t('rowspan-show-later', 'Show rows 19–24')
    : t('rowspan-show-span', 'Show rows 11–16')}
</Button>
<TableRoot
  label={t('rowspan-band', 'Rowspan in a bounded row band')}
  grid
  fixedLayout
  rowCount={rowCount + 1}
  columnCount={2}
  maxHeight="128px"
  bind:region
>
  <TableHead>
    <TableRow kind="header" rowIndex={1}>
      <TableHeaderCell column="actual">{t('actual', 'Actual')}</TableHeaderCell>
      <TableHeaderCell column="low">{t('low', 'Low')}</TableHeaderCell>
    </TableRow>
  </TableHead>
  {@render spacer(first - 1)}
  <TableBody>
    {#each rows as row (row)}
      <TableRow key="band-{row}" rowIndex={row + 1} style="height: {rowHeight}px">
        {#if row === spanStart}
          <td role="gridcell" data-column-key="actual" rowspan={spanEnd - spanStart + 1}>
            {row * 10 + 1}
          </td>
        {:else if row < spanStart || row > spanEnd}
          <TableBodyCell column="actual">{row * 10 + 1}</TableBodyCell>
        {/if}
        <TableBodyCell column="low">{row * 10 + 2}</TableBodyCell>
      </TableRow>
    {/each}
  </TableBody>
  {@render spacer(rowCount - last)}
</TableRoot>

{#snippet spacer(rows: number)}
  {#if rows > 0}
    <tbody aria-hidden="true">
      <tr data-hielo-spacer aria-hidden="true">
        <td colspan="2" style:height="{rows * rowHeight}px"></td>
      </tr>
    </tbody>
  {/if}
{/snippet}
