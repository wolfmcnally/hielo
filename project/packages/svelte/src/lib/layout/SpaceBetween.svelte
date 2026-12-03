<!--
  Spaces its children with the spacing steps, vertically or in a wrapping row. It is one flex
  element and never wraps a child, so a child that renders nothing leaves no gap and a child can
  still grow or push its later siblings to the end.
-->
<script lang="ts" module>
  import type { Snippet } from 'svelte';
  import type { HTMLAttributes } from 'svelte/elements';

  import type { SpaceBetweenOptions } from './classes.js';

  export type SpaceBetweenProps = Omit<HTMLAttributes<HTMLElement>, 'children' | 'class'> &
    SpaceBetweenOptions & {
      /** The element: a list keeps its own markers, numbering and padding. */
      as?: 'div' | 'ul' | 'ol' | 'dl' | undefined;
      class?: string | undefined;
      children?: Snippet | undefined;
    };
</script>

<script lang="ts">
  import './space-between.css';

  import { spaceBetweenClass } from './classes.js';

  let {
    as = 'div',
    direction,
    size,
    align,
    class: className,
    children,
    ...rest
  }: SpaceBetweenProps = $props();

  const classes = $derived(
    [spaceBetweenClass({ direction, size, align }), className].filter(Boolean).join(' '),
  );
</script>

<svelte:element this={as} {...rest} class={classes}>{@render children?.()}</svelte:element>
