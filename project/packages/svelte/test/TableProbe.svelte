<script lang="ts">
  import type {
    CollectionPage,
    CollectionPreferences,
    ResourceRecord,
    SourceCapabilities,
  } from '@wolfmcnally/hielo-core';

  import ResourceTable from '../src/lib/table/ResourceTable.svelte';
  import type { TableColumn } from '../src/lib/table/columns';

  import { untrack } from 'svelte';

  let {
    variant = 'read',
    groupCreation,
  }: {
    variant?: 'read' | 'paged' | 'edit' | 'hidden' | 'loading' | 'grouped' | 'filtered';
    groupCreation?: boolean | undefined;
  } = $props();
  // Each render has one fixed variant.
  const kind = untrack(() => variant);

  type File = { readonly name: string; readonly size: number };
  const records: ResourceRecord<File>[] = [
    { id: 'a', value: { name: 'alpha.csv', size: 3 } },
    { id: 'b', value: { name: 'beta.csv', size: 1 } },
    { id: 'c', value: { name: 'gamma.csv', size: 2 } },
  ];
  const columns: TableColumn<File>[] = [
    {
      id: 'name',
      header: 'Name',
      value: (f) => f.name,
      ...(kind === 'edit' || kind === 'grouped' ? { edit: { submit: async () => {} } } : {}),
      ...(kind === 'grouped' ? { group: 'file' } : {}),
    },
    {
      id: 'size',
      header: 'Size',
      value: (f) => f.size,
      align: 'end',
      ...(kind === 'grouped' ? { group: 'file' } : {}),
    },
  ];
  const preferences: CollectionPreferences | undefined =
    kind === 'hidden'
      ? {
          version: 1,
          columns: [
            { id: 'name', visible: false },
            { id: 'size', visible: false },
          ],
        }
      : undefined;
  const capabilities: SourceCapabilities = {
    textSearch: true,
    filtering: true,
    sorting: true,
    paging: ['offset'],
    totalCount: true,
    matchingCount: true,
    selectAllMatching: false,
  };
</script>

{#if kind === 'loading'}
  <!-- A remote grid that has not answered yet: one loading row. -->
  <ResourceTable
    label="Objects"
    {columns}
    keyboardNavigation
    source={{ capabilities, loadRoots: () => new Promise<CollectionPage<File>>(() => {}) }}
  />
{:else}
  <ResourceTable
    label="Objects"
    {records}
    {columns}
    selection={{ mode: 'multiple' }}
    query={{
      initial: {
        // `paged` shows the second page of two.
        page: { kind: 'offset', index: kind === 'paged' ? 2 : 1, size: kind === 'paged' ? 2 : 20 },
        sort: [
          { columnId: 'size', direction: 'desc' },
          { columnId: 'name', direction: 'asc' },
        ],
        ...(kind === 'filtered'
          ? {
              filter: {
                kind: 'or' as const,
                operands: [
                  { kind: 'compare' as const, property: 'size', operator: '<' as const, value: 2 },
                  {
                    kind: 'compare' as const,
                    property: 'name',
                    operator: '=' as const,
                    value: 'gamma.csv',
                  },
                ],
              },
            }
          : {}),
      },
    }}
    filters={kind === 'filtered'
      ? [
          { property: 'name', label: 'Name', kind: 'text' },
          { property: 'size', label: 'Size', kind: 'number' },
        ]
      : undefined}
    {groupCreation}
    preferences={{ initial: preferences }}
    columnGroups={kind === 'grouped' ? [{ id: 'file', header: 'File' }] : undefined}
    stickyHeader={kind === 'grouped'}
    stickyColumns={kind === 'grouped' ? { first: 2 } : undefined}
    rowDisabledReason={(record) => (record.id === 'b' ? 'Locked by retention' : undefined)}
    actions={[{ id: 'download', label: 'Download' }]}
  />
{/if}
