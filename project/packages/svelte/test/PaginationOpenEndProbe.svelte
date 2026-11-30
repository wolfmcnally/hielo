<script lang="ts">
  import { createResourceCollection } from '../src/lib/state/index.js';
  import Pagination from '../src/lib/table/Pagination.svelte';

  let { openEnd }: { openEnd: boolean } = $props();
  // Offset sources that never report a count; nothing loads in server rendering.
  const make = (index: number) =>
    createResourceCollection<number>({
      source: {
        capabilities: {
          textSearch: false,
          sorting: false,
          filtering: false,
          paging: ['offset'],
          totalCount: false,
          matchingCount: false,
          selectAllMatching: false,
        },
        loadRoots: async () => ({ items: [] }),
      },
      query: { initial: { page: { kind: 'offset', index, size: 5 } } },
    });
  const collections = [make(1), make(7)];
  $effect(() => {
    const disconnects = collections.map((collection) => collection.connect());
    return () => disconnects.forEach((disconnect) => disconnect());
  });
</script>

{#each collections as collection (collection)}
  <Pagination {collection} label="Normal {collection.pageIndex}" {openEnd} />
  <Pagination {collection} label="Compact {collection.pageIndex}" variant="compact" {openEnd} />
{/each}
