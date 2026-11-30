<!--
  The pointer affordance that opens and closes a tree item or treegrid row. It never takes
  focus: the row or item owns focus, and the arrow keys expand and collapse from the keyboard,
  so the button is hidden from assistive technology and out of every tab order. A leaf gets a
  spacer of the same width so labels align.
-->
<script lang="ts">
  import type { Snippet } from 'svelte';

  import Icon from '../primitives/Icon.svelte';

  let {
    expandable,
    expanded,
    glyph,
    onToggle,
  }: {
    expandable: boolean;
    expanded: boolean;
    glyph?: Snippet<[expanded: boolean]> | undefined;
    onToggle: () => void;
  } = $props();
</script>

{#if expandable}
  <button
    type="button"
    class="hielo-expand"
    class:hielo-expand--open={expanded}
    class:hielo-expand--custom={glyph !== undefined}
    tabindex="-1"
    aria-hidden="true"
    onmousedown={(event) => event.preventDefault()}
    onclick={(event) => {
      event.stopPropagation();
      onToggle();
    }}
  >
    {#if glyph}
      {@render glyph(expanded)}
    {:else}
      <Icon name="chevron-down" />
    {/if}
  </button>
{:else}
  <span class="hielo-expand hielo-expand--leaf" aria-hidden="true"></span>
{/if}

<style>
  .hielo-expand {
    display: inline-flex;
    flex: none;
    align-items: center;
    justify-content: center;
    width: var(--hielo-tree-indent);
    height: var(--hielo-tree-indent);
    min-width: var(--hielo-target-min, 0px);
    min-height: var(--hielo-target-min, 0px);
    padding: 0;
    border: 0;
    background: none;
    color: inherit;
    cursor: pointer;
  }

  .hielo-expand:not(.hielo-expand--open, .hielo-expand--custom) :global(svg) {
    transform: rotate(var(--_hielo-expand-collapsed-rotation, -90deg));
  }

  .hielo-expand--leaf {
    cursor: default;
  }

  @media (prefers-reduced-motion: no-preference) {
    .hielo-expand:not(.hielo-expand--custom) :global(svg) {
      transition: transform var(--hielo-motion-duration) ease-out;
    }
  }
</style>
