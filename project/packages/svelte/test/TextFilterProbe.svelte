<script lang="ts">
  import type { CollectionQuery } from '@wolfmcnally/hielo-core';
  import { untrack } from 'svelte';

  import { createResourceCollection } from '../src/lib/state/collection.svelte.js';
  import TextFilter from '../src/lib/table/TextFilter.svelte';

  let {
    initiallyDisabled = false,
    clearLabel,
  }: { initiallyDisabled?: boolean; clearLabel?: string } = $props();

  let disabled = $state(untrack(() => initiallyDisabled));
  let accepted = $state<CollectionQuery>(
    untrack(() =>
      clearLabel
        ? {
            text: 'applied',
            filter: { kind: 'text', text: 'kept filter' },
            page: { kind: 'offset', index: 2, size: 5 },
          }
        : { text: 'applied' },
    ),
  );
  let proposed = $state<CollectionQuery>();
  let proposals = $state(0);

  const collection = createResourceCollection({
    local: {
      records: () => [],
      columns: {},
      access: { searchable: () => [], property: () => undefined },
    },
    query: { value: () => accepted },
    onQueryChange: (query) => {
      proposed = query;
      proposals++;
    },
  });
</script>

<TextFilter {collection} {disabled} {clearLabel} debounceMs={200} label="Search resources" />
<button type="button" onclick={() => (disabled = !disabled)}>Toggle disabled</button>
<button
  type="button"
  onclick={() => {
    if (proposed) accepted = proposed;
  }}
>
  Accept proposal
</button>
<button type="button" onclick={() => (accepted = { text: 'external' })}>Set external text</button>
<output data-testid="accepted-text">{collection.query.text}</output>
<output data-testid="proposal-count">{proposals}</output>
<output data-testid="proposal">{JSON.stringify(proposed)}</output>
