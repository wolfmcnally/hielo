<!-- Hierarchy fixtures for server rendering: a tree and a hierarchical table, expanded. -->
<script lang="ts">
  import type { ResourceRecord } from '@wolfmcnally/hielo-core';

  import ResourceTable from '../src/lib/table/ResourceTable.svelte';
  import type { TableColumn } from '../src/lib/table/columns';
  import ResourceTree from '../src/lib/tree/ResourceTree.svelte';

  let {
    view = 'tree',
  }: {
    view?:
      | 'tree'
      | 'table'
      | 'tree-selected'
      | 'tree-single'
      | 'tree-multiple-empty'
      | 'tree-virtual'
      | 'table-virtual'
      | 'tree-create'
      | 'tree-create-empty';
  } = $props();

  type Node = { readonly name: string };
  const records: ResourceRecord<Node>[] = [
    { id: 'docs', value: { name: 'docs' } },
    { id: 'docs/a', value: { name: 'a.md' }, parentId: 'docs' },
    { id: 'docs/b', value: { name: 'b' }, parentId: 'docs' },
    { id: 'docs/b/c', value: { name: 'c.md' }, parentId: 'docs/b' },
    { id: 'readme', value: { name: 'readme.md' } },
  ];
  const access = { searchable: (value: Node) => [value.name], property: () => undefined };
  const columns: TableColumn<Node>[] = [{ id: 'name', header: 'Name', value: (v) => v.name }];
  const expanded = { initial: new Set(['docs']) };
  // A hundred flat items, virtualized: 160px at the default 32px estimate is five rows, plus two
  // of overscan.
  const many: ResourceRecord<Node>[] = Array.from({ length: 100 }, (_, n) => ({
    id: `n${n + 1}`,
    value: { name: `item-${n + 1}` },
  }));
  const virtualization = { height: '160px', overscan: 2 };
  // Inline create: nothing shows until a create starts on the client.
  const create = { submit: () => Promise.resolve('new') };
</script>

{#if view === 'tree-virtual'}
  <ResourceTree
    label="Many"
    records={many}
    {access}
    itemLabel={(record) => record.value.name}
    selection={{ mode: 'single' }}
    selected={{ initial: { selected: new Set(['n50']) } }}
    {virtualization}
  />
{:else if view === 'table-virtual'}
  <ResourceTable label="Many" records={many} {columns} query={{ initial: {} }} {virtualization} />
{:else if view === 'tree-create-empty'}
  <ResourceTree
    label="Files"
    records={[]}
    {access}
    itemLabel={(record) => record.value.name}
    {create}
  />
{:else if view === 'table'}
  <ResourceTable label="Files" {records} {columns} hierarchical {expanded} />
{:else}
  <ResourceTree
    label="Files"
    {records}
    {access}
    itemLabel={(record) => record.value.name}
    {expanded}
    actions={[{ id: 'compare', label: 'Compare', placement: 'bulk' }]}
    {...view === 'tree-create' ? { create } : {}}
    {...view === 'tree-selected'
      ? {
          selection: { mode: 'multiple' as const },
          selected: { initial: { selected: new Set(['docs/a']) } },
        }
      : view === 'tree-single'
        ? { selection: { mode: 'single' as const } }
        : view === 'tree-multiple-empty'
          ? { selection: { mode: 'multiple' as const } }
          : {}}
  />
{/if}
