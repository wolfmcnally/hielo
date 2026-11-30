<!--
  What a collection view shows in place of its items when there are none: no matches with a way
  to clear the filters, an empty later page with a way back, or an empty collection (the
  owner's own content when given). Shared by the table, the tree and the cards. Internal.
-->
<script lang="ts" generics="T">
  import type { Snippet } from 'svelte';

  import { useHieloLocale } from '../locale/context.svelte.js';
  import Button from '../primitives/Button.svelte';
  import EmptyState from '../primitives/EmptyState.svelte';
  import { clearFiltersQuery } from '../query/query.js';
  import type { ResourceCollection } from '../state/collection.svelte.js';

  let {
    collection,
    kind,
    empty,
  }: {
    collection: ResourceCollection<T>;
    kind: 'matches' | 'page' | 'none';
    empty?: Snippet | undefined;
  } = $props();

  const locale = useHieloLocale();
  const t = $derived(locale.messages.states);
</script>

{#if kind === 'matches'}
  <EmptyState heading={t.noMatches} description={t.noMatchesDescription}>
    {#snippet action()}
      <Button onclick={() => collection.setQuery(clearFiltersQuery(collection.query))}>
        {t.clearFilters}
      </Button>
    {/snippet}
  </EmptyState>
{:else if kind === 'page'}
  <EmptyState heading={t.emptyPage}>
    {#snippet action()}
      <Button onclick={() => collection.previousPage()}>{t.previousPage}</Button>
    {/snippet}
  </EmptyState>
{:else if empty}
  {@render empty()}
{:else}
  <EmptyState heading={t.noResources} />
{/if}
