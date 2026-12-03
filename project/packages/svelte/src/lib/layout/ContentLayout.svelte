<!--
  A page's content with optional notifications, breadcrumbs and headers before the body.
  Neutral divs add no landmark. The application owns its main and can opt into inline gutters
  and cap the width shared by all regions.
-->
<script lang="ts" module>
  import type { Snippet } from 'svelte';
  import type { HTMLAttributes } from 'svelte/elements';

  export type ContentLayoutProps = Omit<HTMLAttributes<HTMLDivElement>, 'children' | 'class'> & {
    notifications?: Snippet | undefined;
    breadcrumbs?: Snippet | undefined;
    header?: Snippet | undefined;
    secondaryHeader?: Snippet | undefined;
    /** Extend the page header's background behind the start of the body. Requires a header. */
    overlap?: boolean | undefined;
    /** A CSS length limiting the centered content regions. */
    maxContentWidth?: string | undefined;
    /** Add inline gutters to every region with 'inset'. Defaults to 'none'. */
    padding?: 'none' | 'inset' | undefined;
    class?: string | undefined;
    children: Snippet;
  };
</script>

<script lang="ts">
  import './content-layout.css';

  import { join } from './classes.js';
  import { declarationValue } from './css-value.js';

  let {
    notifications,
    breadcrumbs,
    header,
    secondaryHeader,
    overlap = false,
    maxContentWidth,
    padding = 'none',
    class: className,
    children,
    ...rest
  }: ContentLayoutProps = $props();

  const classes = $derived(
    join([
      'hielo-content-layout',
      maxContentWidth && 'hielo-content-layout--limited',
      overlap && header && 'hielo-content-layout--overlap',
      padding === 'inset' && 'hielo-content-layout--inset',
      className,
    ]),
  );
</script>

<div {...rest} class={classes} style:--_hielo-content-max={declarationValue(maxContentWidth)}>
  {#if notifications}
    <div class="hielo-content-layout__notifications">{@render notifications()}</div>
  {/if}
  {#if breadcrumbs}
    <div class="hielo-content-layout__breadcrumbs">{@render breadcrumbs()}</div>
  {/if}
  {#if header}<div class="hielo-content-layout__header">{@render header()}</div>{/if}
  {#if secondaryHeader}
    <div class="hielo-content-layout__secondary-header">{@render secondaryHeader()}</div>
  {/if}
  <div class="hielo-content-layout__body">{@render children()}</div>
</div>
