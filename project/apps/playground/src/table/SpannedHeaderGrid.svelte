<script lang="ts">
  import {
    TableBody,
    TableBodyCell,
    TableHead,
    TableHeaderCell,
    TableRoot,
    TableRow,
  } from '@wolfmcnally/hielo';

  import { useDemoCopy } from '../../../../docs/examples/locale/demo-copy.js';

  import BoundedRowspanGrid from './BoundedRowspanGrid.svelte';
  import VirtualBodySpans from './VirtualBodySpans.svelte';

  const t = useDemoCopy('collections');

  const id = $props.id();
  const rows = Array.from({ length: 12 }, (_, index) => `Q${index + 1}`);
</script>

<h1>{t('spanning-headers', 'Grid with spanning headers')}</h1>
<div class="usage-grid">
  <TableRoot
    label={t('usage-grid', 'Usage grid')}
    grid
    rowCount={rows.length + 3}
    columnCount={4}
    fixedLayout
    stickyHeader
    stickyHeaderOffset="12px"
    maxHeight="13rem"
  >
    <colgroup><col style:width="130px" /></colgroup>
    <colgroup>
      <col style:width="140px" />
      <col />
      <col style:width="160px" />
    </colgroup>
    <TableHead>
      <TableRow kind="group" rowIndex={1}>
        <TableHeaderCell
          column="account"
          id="{id}-account"
          rowspan={0}
          sticky={{ side: 'start', offset: 0 }}
        >
          {t('account', 'Account')}
        </TableHeaderCell>
        <TableHeaderCell kind="usage" id="{id}-usage" group colspan={3}>
          {t('usage', 'Usage')}
        </TableHeaderCell>
      </TableRow>
      <TableRow kind="subgroup" rowIndex={2}>
        <TableHeaderCell column="actual" id="{id}-actual" headers="{id}-usage" rowspan={2}>
          {t('actual', 'Actual')}
        </TableHeaderCell>
        <TableHeaderCell kind="forecast" id="{id}-forecast" headers="{id}-usage" colspan={2}>
          {t('forecast', 'Forecast')}
        </TableHeaderCell>
      </TableRow>
      <TableRow kind="header" rowIndex={3}>
        <TableHeaderCell column="low" id="{id}-low" headers="{id}-usage {id}-forecast">
          {t('low', 'Low')}
        </TableHeaderCell>
        <TableHeaderCell column="high" id="{id}-high" headers="{id}-usage {id}-forecast">
          {t('high', 'High')}
        </TableHeaderCell>
      </TableRow>
    </TableHead>
    <TableBody>
      {#each rows as row, index (row)}
        <TableRow key={row} rowIndex={index + 4}>
          <TableHeaderCell
            column="account"
            id="{id}-{row}"
            headers="{id}-account"
            sticky={{ side: 'start', offset: 0 }}
          >
            {row}
          </TableHeaderCell>
          {#if index === 1}
            <td
              role="gridcell"
              data-column-key="actual"
              rowspan="2"
              headers="{id}-Q2 {id}-Q3 {id}-usage {id}-actual"
            >
              {10 + 100 * index}
            </td>
          {:else if index !== 2}
            <TableBodyCell column="actual" headers="{id}-{row} {id}-usage {id}-actual">
              {10 + 100 * index}
            </TableBodyCell>
          {/if}
          <TableBodyCell column="low" headers="{id}-{row} {id}-usage {id}-forecast {id}-low">
            {20 + 100 * index}
          </TableBodyCell>
          <TableBodyCell column="high" headers="{id}-{row} {id}-usage {id}-forecast {id}-high">
            {30 + 100 * index}
          </TableBodyCell>
        </TableRow>
      {/each}
    </TableBody>
  </TableRoot>
</div>

<BoundedRowspanGrid />
<VirtualBodySpans />

<style>
  /* Keep 150px for the flexible column when this grid scrolls. */
  .usage-grid :global(table) {
    min-width: 580px;
  }
</style>
