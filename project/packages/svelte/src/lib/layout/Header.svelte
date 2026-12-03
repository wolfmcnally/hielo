<!--
  A heading at the level the caller chooses, optionally sized by a font-size step, with an optional
  description beneath it and optional actions beside it. An optional text counter joins the heading.
  An info link and secondary content sit alongside the heading, before the description and actions.
  A sticky Header stays at an offset from its scrollport's block start. Its pinned treatment in
  layout.css changes the heading's visual size without changing its layout footprint. The neutral
  root adds no landmark.
-->
<script lang="ts" module>
  import type { Snippet } from 'svelte';
  import type { HTMLAttributes } from 'svelte/elements';

  import type { FontSize } from './classes.js';

  const LEVELS = [1, 2, 3, 4, 5, 6] as const;
  export type HeadingLevel = (typeof LEVELS)[number];

  export type HeaderProps = Omit<HTMLAttributes<HTMLDivElement>, 'children' | 'class'> & {
    /** The heading's level in the page outline; 2 by default. */
    level?: HeadingLevel | undefined;
    /** The heading's font-size step, in strong weight, apart from `level`; absent by default. */
    fontSize?: FontSize | undefined;
    /** Stay at the scrollport's block start while the rest of its column scrolls; false by default. */
    sticky?: boolean | undefined;
    /** A CSS length below the scrollport's block start for a sticky Header; otherwise 0. */
    stickyOffset?: string | undefined;
    /** The heading element's id, for a caller's `aria-labelledby`. */
    headingId?: string | undefined;
    /** Optional text count included in the heading. */
    counter?: Snippet | undefined;
    /** An info link or control beside the heading, outside its accessible name. */
    info?: Snippet | undefined;
    /** Supplemental content beside the heading, outside its accessible name. */
    secondaryContent?: Snippet | undefined;
    description?: Snippet | undefined;
    actions?: Snippet | undefined;
    class?: string | undefined;
    /** The heading's text. */
    children: Snippet;
  };
</script>

<script lang="ts">
  import './box.css';
  import './space-between.css';
  import './header.css';

  import { join, spaceBetweenClass } from './classes.js';
  import { declarationValue } from './css-value.js';

  let {
    level = 2,
    fontSize,
    sticky = false,
    stickyOffset,
    headingId,
    counter,
    info,
    secondaryContent,
    description,
    actions,
    class: className,
    children,
    ...rest
  }: HeaderProps = $props();

  // A JavaScript caller can pass anything; refuse a level that is not a heading.
  function heading(value: number): `h${HeadingLevel}` {
    if (!(LEVELS as readonly number[]).includes(value)) {
      throw new Error(`Header cannot render level ${value}; use one of ${LEVELS.join(', ')}`);
    }
    return `h${value as HeadingLevel}`;
  }
  // An unknown step would get the strong weight but no size; refuse it like a bad level.
  function step(value: number): FontSize {
    if (![1, 2, 3].includes(value)) {
      throw new Error(`Header cannot use font-size step ${value}; use 1, 2 or 3`);
    }
    return value as FontSize;
  }
  const headingClass = $derived(
    join([
      'hielo-header__heading',
      fontSize !== undefined &&
        `hielo-box--font-size-${step(fontSize)} hielo-box--font-weight-strong`,
    ]),
  );
  const classes = $derived(
    join(['hielo-header', sticky && 'hielo-header--sticky', className || undefined]),
  );
  // An offset that is not safe to declare is dropped (css-value.ts). Any other non-length falls
  // back to 0 through the registered property, the same on every render path.
  const offset = $derived(sticky ? declarationValue(stickyOffset) : undefined);
  const titleWithAccessories = spaceBetweenClass({
    direction: 'horizontal',
    align: 'center',
    size: 2,
  });
</script>

{#snippet title()}
  <svelte:element this={heading(level)} id={headingId} class={headingClass}>
    {@render children()}{#if counter}&nbsp;{@render counter()}{/if}
  </svelte:element>
{/snippet}

<div {...rest} class={classes} style:--_hielo-header-sticky-offset={offset}>
  <div class="hielo-header__title-group">
    {#if info || secondaryContent}
      <div class={titleWithAccessories}>
        {@render title()}
        {#if info}<div>{@render info()}</div>{/if}
        {#if secondaryContent}<div>{@render secondaryContent()}</div>{/if}
      </div>
    {:else}
      {@render title()}
    {/if}
    {#if description}<p class="hielo-header__description">{@render description()}</p>{/if}
  </div>
  {#if actions}<div class="hielo-header__actions">{@render actions()}</div>{/if}
</div>
