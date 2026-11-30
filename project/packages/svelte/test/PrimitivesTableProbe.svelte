<script lang="ts">
  import TableBody from '../src/lib/table/base/TableBody.svelte';
  import TableBodyCell from '../src/lib/table/base/TableBodyCell.svelte';
  import TableHead from '../src/lib/table/base/TableHead.svelte';
  import TableHeaderCell from '../src/lib/table/base/TableHeaderCell.svelte';
  import TableRoot from '../src/lib/table/base/TableRoot.svelte';
  import TableRow from '../src/lib/table/base/TableRow.svelte';

  let {
    grid = false,
    padding,
    headerLabels = false,
    rowLayout = false,
    columnWindow = false,
    shaded = false,
  }: {
    grid?: boolean;
    padding?: 'normal' | 'none';
    headerLabels?: boolean;
    rowLayout?: boolean;
    columnWindow?: boolean;
    shaded?: boolean;
  } = $props();
  // A native table states positions only for a window of a larger set.
  const positioned = $derived(grid || rowLayout);
</script>

<TableRoot
  label="Files"
  {grid}
  rowCount={positioned ? (rowLayout ? 20 : 3) : undefined}
  columnCount={columnWindow ? -1 : grid ? 3 : undefined}
  multiselectable
  description="Sorted by Size"
  describedBy="files-help files-note"
>
  <TableHead>
    <TableRow kind="header" rowIndex={positioned ? 1 : undefined} {shaded}>
      <TableHeaderCell kind="select" columnIndex={columnWindow ? 1 : undefined}>
        Selected
      </TableHeaderCell>
      <TableHeaderCell column="name" columnIndex={columnWindow ? 3 : undefined}>
        Name
      </TableHeaderCell>
      <TableHeaderCell
        column="size"
        columnIndex={columnWindow ? 6 : undefined}
        colspan={columnWindow ? 2 : undefined}
        align="end"
        sort="descending"
        {padding}
        ariaLabelledby={headerLabels ? 'files-size-label' : undefined}
        describedBy={headerLabels ? 'files-note' : undefined}
      >
        Size
      </TableHeaderCell>
    </TableRow>
  </TableHead>
  <TableBody
    class={rowLayout ? 'positioned-body' : undefined}
    style={rowLayout ? 'position: relative; height: 120px' : undefined}
  >
    <TableRow
      key="a"
      rowIndex={positioned ? (rowLayout ? 12 : 2) : undefined}
      selected={true}
      ariaLabelledby={rowLayout ? 'files-row-label' : undefined}
      describedBy={rowLayout ? 'files-note' : undefined}
      class={rowLayout ? 'positioned-row' : undefined}
      style={rowLayout ? 'height: 48px; transform: translateY(6px)' : undefined}
    >
      <TableBodyCell kind="select" columnIndex={columnWindow ? 1 : undefined} class="probe-select">
        x
      </TableBodyCell>
      <TableHeaderCell
        column="name"
        columnIndex={columnWindow ? 3 : undefined}
        sort="ascending"
        ariaLabel={headerLabels ? 'First report' : undefined}
      >
        alpha.csv
      </TableHeaderCell>
      <TableBodyCell
        column="size"
        columnIndex={columnWindow ? 6 : undefined}
        colspan={columnWindow ? 2 : undefined}
        align="end"
        {padding}
      >
        3
      </TableBodyCell>
    </TableRow>
    {#if !columnWindow}
      <TableRow
        key="b"
        rowIndex={positioned ? (rowLayout ? 13 : 3) : undefined}
        selected={false}
        ariaLabel={rowLayout ? 'Archived report' : undefined}
        stale
        {shaded}
      >
        <TableBodyCell kind="select">x</TableBodyCell>
        <TableHeaderCell column="name">beta.csv</TableHeaderCell>
        <TableBodyCell column="size" align="end">1</TableBodyCell>
      </TableRow>
    {/if}
  </TableBody>
</TableRoot>
<p id="files-help">Files you can download</p>
<p id="files-note">Sizes are in bytes</p>
{#if headerLabels}
  <p id="files-size-label">File size</p>
{/if}
{#if rowLayout}
  <p id="files-row-label">Monthly report</p>
{/if}
