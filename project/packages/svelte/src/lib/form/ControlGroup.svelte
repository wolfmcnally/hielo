<!--
  Groups related controls that carry their own labels, such as checkboxes, under one FormField:
  the field's label names the group and its description, constraint and message describe it. The
  controls can stack, share a wrapping row, or adapt to the group's available width.
-->
<script lang="ts">
  import type { Snippet } from 'svelte';

  import { useField } from './field.svelte.js';

  let {
    direction = 'vertical',
    joined = false,
    class: className,
    children,
    action,
  }: {
    /** `auto` stacks below 30rem of group inline size and uses a wrapping row otherwise. */
    direction?: 'vertical' | 'horizontal' | 'auto' | undefined;
    /** Let controls and actions touch within a row, keeping the gap between rows. */
    joined?: boolean | undefined;
    class?: string | undefined;
    children: Snippet;
    /** Optional caller-authored action content after the controls. */
    action?: Snippet | undefined;
  } = $props();

  const field = useField('ControlGroup', 'group');
</script>

<div
  role="group"
  class={['hielo-control-group', className]}
  class:hielo-control-group--horizontal={direction === 'horizontal'}
  class:hielo-control-group--auto={direction === 'auto'}
  class:hielo-control-group--joined={joined && direction !== 'vertical'}
  id={field.controlId}
  aria-labelledby={field.labelId}
  aria-describedby={field.describedBy}
>
  {@render children()}
  {@render action?.()}
</div>

<style>
  .hielo-control-group {
    display: flex;
    flex-direction: column;
    gap: var(--hielo-space-3);
  }

  .hielo-control-group--horizontal,
  .hielo-control-group--auto {
    flex-direction: row;
    flex-wrap: wrap;
  }

  .hielo-control-group--joined {
    column-gap: 0;
  }

  /* A focus ring can extend across a seam. Paint the focused item above its neighbors. */
  .hielo-control-group--joined > :global(:focus-within) {
    z-index: 1;
  }

  .hielo-control-group--auto {
    container: hielo-control-group / inline-size;
    overflow-wrap: anywhere;
  }

  .hielo-control-group--auto > :global(*) {
    box-sizing: border-box;
    max-inline-size: 100%;
  }

  @container hielo-control-group (inline-size < 30rem) {
    /* Keep the same flex items in source order, one per line. */
    .hielo-control-group--auto > :global(*) {
      flex-basis: 100%;
    }
  }
</style>
