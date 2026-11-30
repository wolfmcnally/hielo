<script lang="ts">
  import TableBody from '../src/lib/table/base/TableBody.svelte';
  import TableBodyCell from '../src/lib/table/base/TableBodyCell.svelte';
  import TableHead from '../src/lib/table/base/TableHead.svelte';
  import TableHeaderCell from '../src/lib/table/base/TableHeaderCell.svelte';
  import TableRoot from '../src/lib/table/base/TableRoot.svelte';
  import TableRow from '../src/lib/table/base/TableRow.svelte';

  let { grid = false }: { grid?: boolean } = $props();
</script>

<TableRoot label="Quarterly usage" {grid} rowCount={4} columnCount={2}>
  <colgroup span={2}></colgroup>
  <TableHead>
    <TableRow kind="group" rowIndex={1}>
      <TableHeaderCell id="usage" kind="usage" group colspan={2}>Usage</TableHeaderCell>
    </TableRow>
    <TableRow kind="subgroup" rowIndex={2}>
      <TableHeaderCell id="eu" kind="eu" headers="usage" group colspan={2}>EU</TableHeaderCell>
    </TableRow>
    <TableRow kind="header" rowIndex={3}>
      <TableHeaderCell id="report" column="report" headers="usage eu">Report</TableHeaderCell>
      <TableHeaderCell id="amount" column="amount" headers="usage eu">Amount</TableHeaderCell>
    </TableRow>
  </TableHead>
  <TableBody>
    <TableRow key="q1" rowIndex={4}>
      <TableHeaderCell id="q1" column="report" headers="usage eu report">Q1</TableHeaderCell>
      <TableBodyCell column="amount" headers="usage eu amount q1">42</TableBodyCell>
    </TableRow>
  </TableBody>
</TableRoot>
