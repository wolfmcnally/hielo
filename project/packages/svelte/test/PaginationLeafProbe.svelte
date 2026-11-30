<script lang="ts">
  import type { ResourceRecord, ResourceSource } from '@wolfmcnally/hielo-core';

  import { createResourceCollection } from '../src/lib/state/index.js';
  import Pagination from '../src/lib/table/Pagination.svelte';

  let { disabled }: { disabled?: boolean } = $props();
  const items: ResourceRecord<number>[] = Array.from({ length: 24 }, (_, i) => ({
    id: String(i),
    value: i,
  }));
  const offset = createResourceCollection({
    local: {
      records: () => items,
      access: { searchable: () => [], property: () => undefined },
      columns: {},
    },
    query: { initial: { page: { kind: 'offset', index: 1, size: 2 } } },
  });
  const source: ResourceSource<number> = {
    capabilities: {
      textSearch: false,
      sorting: false,
      filtering: false,
      paging: ['cursor'],
      totalCount: true,
      matchingCount: false,
      selectAllMatching: false,
    },
    async loadRoots(query) {
      const next = query.page?.kind === 'cursor' && query.page.cursor !== undefined;
      return {
        items: next ? items.slice(12) : items.slice(0, 12),
        totalCount: items.length,
        ...(next ? {} : { nextCursor: 'second' }),
      };
    },
  };
  const cursor = createResourceCollection({
    source,
    query: { initial: { page: { kind: 'cursor', size: 12 } } },
  });
  $effect(() => cursor.connect());
  let jumps = $state<number[]>([]);
  const navigate = (page: number) => jumps.push(page);
</script>

<Pagination collection={offset} label="Normal" {disabled} onNavigate={navigate} />
<Pagination
  collection={offset}
  label="Compact"
  variant="compact"
  {disabled}
  onNavigate={navigate}
/>
<Pagination collection={cursor} label="Cursor" variant="compact" {disabled} />
<output>{jumps.join(',')}</output>
