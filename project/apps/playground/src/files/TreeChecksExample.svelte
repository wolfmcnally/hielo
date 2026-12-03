<script lang="ts">
  import type { CollectionQuery, ResourceId, ResourceRecord } from '@wolfmcnally/hielo-core';
  import { ResourceTree } from '@wolfmcnally/hielo';

  const records: readonly ResourceRecord<string>[] = [
    { id: 'weekly', parentId: 'reports', value: 'Weekly' },
    { id: 'reports', value: 'Reports' },
    { id: 'archive', parentId: 'reports', value: 'Archive' },
    { id: 'annual', parentId: 'archive', value: 'Annual' },
    { id: 'locked', parentId: 'archive', value: 'Draft' },
    { id: 'guide', value: 'Guide' },
  ];
  const access = { searchable: (name: string) => [name], property: () => undefined };
  const itemLabel = (record: ResourceRecord<string>) => record.value;
  const itemDisabledReason = (record: ResourceRecord<string>) =>
    record.id === 'locked' ? 'Approval required' : undefined;
  let text = $state('');
  const query: CollectionQuery = $derived({ text });
  let checked = $state<ReadonlySet<ResourceId>>(new Set(['weekly', 'guide']));
  const setChecked = (next: ReadonlySet<ResourceId>) => (checked = next);
</script>

<h1>Choose documents</h1>
<label>Search documents <input type="search" bind:value={text} /></label>
<ResourceTree
  label="Documents to include"
  {records}
  {access}
  {itemLabel}
  {itemDisabledReason}
  query={{ value: () => query }}
  checkable={{ checked, onChange: setChecked }}
/>
<p>Checked IDs: {[...checked].sort().join(', ') || 'None'}</p>
