<script lang="ts">
  import type { AbortHandle, ResourceSource } from '@wolfmcnally/hielo-core';
  import { untrack } from 'svelte';

  import { createResourceCollection } from '../src/lib/state/index';

  interface Props {
    source: ResourceSource<{ name: string }>;
    createAbortHandle: () => AbortHandle;
  }

  const props: Props = $props();
  // The controller is created once, from the initial props.
  const collection = untrack(() =>
    createResourceCollection({
      source: props.source,
      createAbortHandle: props.createAbortHandle,
    }),
  );
  $effect(() => collection.connect());
</script>

<p data-status={collection.status}>{collection.rows.length} rows</p>
