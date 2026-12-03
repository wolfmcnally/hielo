<!--
  A container that styles the native prose inside it (headings, paragraphs, lists, links, code)
  without replacing a single element. Its rules weigh no more than the container's one class, so
  an application's rule for a class on the element wins when it is later or more specific.
-->
<script lang="ts" module>
  import type { Snippet } from 'svelte';
  import type { HTMLAttributes } from 'svelte/elements';

  export type TextContentProps = Omit<HTMLAttributes<HTMLDivElement>, 'children' | 'class'> & {
    class?: string | undefined;
    /** The application's own prose elements. */
    children: Snippet;
  };
</script>

<script lang="ts">
  import './text-content.css';

  import { join } from './classes.js';

  let { class: className, children, ...rest }: TextContentProps = $props();

  const classes = $derived(join(['hielo-text-content', className || undefined]));
</script>

<div {...rest} class={classes}>{@render children()}</div>
