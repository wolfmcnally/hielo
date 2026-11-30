<script lang="ts">
  import type { CollectionQuery, ResourceRecord } from '@wolfmcnally/hielo-core';

  import HieloLocale from '../src/lib/locale/HieloLocale.svelte';
  import { createResourceCollection } from '../src/lib/state/index.js';
  import Pagination from '../src/lib/table/Pagination.svelte';

  let { disabled, locale }: { disabled?: boolean; locale?: string } = $props();
  let query = $state<CollectionQuery>({ page: { kind: 'offset', index: 1, size: 2 } });
  let requested = $state<CollectionQuery>();
  let navigations = $state<number[]>([]);
  let submissions = $state(0);
  const records: ResourceRecord<number>[] = Array.from({ length: 24 }, (_, i) => ({
    id: String(i),
    value: i,
  }));
  const collection = createResourceCollection({
    local: {
      records: () => records,
      access: { searchable: () => [], property: () => undefined },
      columns: {},
    },
    query: { value: () => query },
    onQueryChange: (next) => (requested = next),
  });
  const cursor = createResourceCollection<number>({
    source: {
      capabilities: {
        textSearch: false,
        sorting: false,
        filtering: false,
        paging: ['cursor'],
        totalCount: true,
        matchingCount: false,
        selectAllMatching: false,
      },
      async loadRoots() {
        return { items: records, totalCount: records.length };
      },
    },
    query: { initial: { page: { kind: 'cursor', size: 24 } } },
  });
  const unknown = createResourceCollection<number>({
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
      async loadRoots() {
        return { items: records.slice(0, 2) };
      },
    },
    query: { initial: { page: { kind: 'offset', index: 1, size: 2 } } },
  });
  $effect(() => unknown.connect());
  $effect(() => cursor.connect());
  const jumpToPage = {
    inputLabel: 'Page number',
    buttonLabel: 'Go',
    invalidMessage: 'Enter a page from 1 to 12',
  };
</script>

<HieloLocale {locale}>
  <form
    onsubmit={(event) => {
      event.preventDefault();
      submissions++;
    }}
  >
    <Pagination
      {collection}
      {disabled}
      {jumpToPage}
      variant="compact"
      label="Offset"
      onNavigate={(page) => navigations.push(page)}
    />
    <Pagination collection={cursor} {jumpToPage} variant="compact" label="Cursor" />
    <Pagination collection={unknown} {jumpToPage} label="Unknown count" />
    <button type="submit">Submit outer form</button>
  </form>
  <button
    type="button"
    onclick={() => {
      if (requested) query = requested;
    }}
  >
    Accept request
  </button>
  <output data-testid="requests">{navigations.join(',')}</output>
  <output data-testid="submissions">{submissions}</output>
</HieloLocale>
