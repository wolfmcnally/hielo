<script lang="ts">
  import type { ResourceRecord } from '@wolfmcnally/hielo-core';

  import { useHieloLocale } from './locale/context.svelte.js';

  let { records }: { records: readonly ResourceRecord<unknown>[] } = $props();

  const locale = useHieloLocale();
  const label = $derived(
    locale.messages.states.resources({
      count: records.length,
      countText: locale.format.number(records.length),
    }),
  );
</script>

<span class="hielo-resource-count">{label}</span>

<style>
  .hielo-resource-count {
    color: var(--hielo-color-text, inherit);
  }
</style>
