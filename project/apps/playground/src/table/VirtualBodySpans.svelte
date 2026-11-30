<script lang="ts">
  import { ResourceTable, type TableColumn } from '@wolfmcnally/hielo';
  import type { ResourceRecord } from '@wolfmcnally/hielo-core';

  import { useDemoCopy } from '../../../../docs/examples/locale/demo-copy.js';

  const t = useDemoCopy('collections');
  const label = $derived(t('virtual-body-spans', 'Virtualized body spans'));
  const records = Array.from({ length: 80 }, (_, index) => ({
    id: `span-${index + 1}`,
    value: index + 1,
  }));
  const columns: readonly TableColumn<number>[] = $derived([
    { id: 'row', header: t('virtual-body-row', 'Row'), value: (row) => row },
    { id: 'actual', header: t('actual', 'Actual'), value: (row) => row * 10 + 1 },
    { id: 'low', header: t('low', 'Low'), value: (row) => row * 10 + 2 },
  ]);
  const query = { initial: {} };

  function bodyRowSpan(record: ResourceRecord<number>, column: string): number | undefined {
    if (column !== 'actual') return undefined;
    if (record.value === 24) return 12;
    return record.value === 78 ? 9 : undefined;
  }
</script>

<h2>{label}</h2>
<ResourceTable
  {label}
  {records}
  {columns}
  {query}
  {bodyRowSpan}
  virtualization={{ height: '160px', estimatedRowSize: 40, overscan: 0 }}
/>
