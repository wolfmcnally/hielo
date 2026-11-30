<!-- The shared layout of LoadingState, EmptyState and ErrorState. Internal. -->
<script lang="ts">
  import type { Snippet } from 'svelte';

  let {
    kind,
    labelledBy,
    class: className,
    children,
  }: {
    kind: 'loading' | 'empty' | 'error';
    labelledBy?: string | undefined;
    class?: string | undefined;
    children: Snippet;
  } = $props();
</script>

<div
  class={['hielo-state', `hielo-${kind}-state`, className]}
  role={labelledBy ? 'region' : undefined}
  aria-labelledby={labelledBy || undefined}
>
  {@render children()}
</div>

<style>
  .hielo-state {
    display: flex;
    flex-direction: column;
    align-items: center;
    gap: var(--hielo-space-3);
    padding: var(--hielo-space-6) var(--hielo-space-5);
    color: var(--hielo-color-text);
    font-family: var(--hielo-font-family);
    font-size: var(--hielo-font-size-2);
    line-height: var(--hielo-line-height);
    text-align: center;
  }

  .hielo-state :global(.hielo-state__heading) {
    margin: 0;
    font-weight: var(--hielo-font-weight-strong);
  }

  .hielo-state :global(.hielo-state__description) {
    margin: 0;
    color: var(--hielo-color-text-secondary);
  }

  /* EmptyState's own icon only. Chromium keeps a colour set on an SVG itself under forced
     colours, so leave the system's there. */
  @media not (forced-colors: active) {
    .hielo-state.hielo-empty-state > :global(svg.hielo-state__icon) {
      color: var(--hielo-color-text-secondary);
    }
  }
</style>
