<script lang="ts">
  import { Button, Tooltip } from '@wolfmcnally/hielo';

  type Labels = {
    saved: string;
    draft: string;
    overview: string;
    next: string;
    help: string;
  };

  let { labels }: { labels?: Partial<Labels> } = $props();
  let saved = $state<HTMLElement>();
  let draft = $state<HTMLElement>();
  let preview = $state<'saved' | 'draft' | 'overview'>('saved');
  const anchor = $derived(preview === 'saved' ? saved : preview === 'draft' ? draft : undefined);

  function nextPreview() {
    preview = preview === 'saved' ? 'draft' : preview === 'draft' ? 'overview' : 'saved';
  }
</script>

<div class="previews">
  <div bind:this={saved} aria-current={preview === 'saved' ? 'true' : undefined}>
    {labels?.saved ?? 'Saved preview'}
  </div>
  <div bind:this={draft} aria-current={preview === 'draft' ? 'true' : undefined}>
    {labels?.draft ?? 'Draft preview'}
  </div>
</div>
<div class="controls">
  <Tooltip text={labels?.help ?? 'Compares saved and draft previews'} positioningAnchor={anchor}>
    {#snippet children(trigger)}
      <Button {...trigger} onclick={nextPreview}>{labels?.next ?? 'Next preview'}</Button>
    {/snippet}
  </Tooltip>
  {#if preview === 'overview'}<span aria-current="true">{labels?.overview ?? 'Overview'}</span>{/if}
</div>

<style>
  .previews {
    display: grid;
    grid-template-columns: repeat(2, minmax(0, 1fr));
    gap: var(--hielo-space-4);
    max-inline-size: 25rem;
    padding-block-start: var(--hielo-space-6);
  }

  .previews > div {
    padding: var(--hielo-space-3);
    border: 1px solid var(--hielo-color-border-control);
    overflow-wrap: anywhere;
  }

  .previews > [aria-current='true'] {
    outline: 2px solid currentColor;
    outline-offset: -2px;
  }

  .controls {
    display: flex;
    align-items: center;
    gap: var(--hielo-space-4);
    margin-block-start: var(--hielo-space-6);
  }

  .controls > :global([role='tooltip']) {
    --hielo-color-surface-raised: var(--hielo-color-accent);
    --hielo-color-text: var(--hielo-color-text-on-accent);
    --hielo-radius-1: var(--hielo-radius-2);
    --hielo-space-3: var(--hielo-space-4);
  }
</style>
