<!--
  A padded group: media, header, content and footer, spaced in that order. Side media is the
  same markup laid out as a column beside the other regions.
  Every region is a neutral div, so the container adds no landmark; only regions given content
  are rendered.
-->
<script lang="ts" module>
  import type { Snippet } from 'svelte';
  import type { HTMLAttributes } from 'svelte/elements';

  export type ContainerProps = Omit<HTMLAttributes<HTMLDivElement>, 'children' | 'class'> & {
    media?: Snippet | undefined;
    /** Show the media above the other regions (default) or beside them at the inline start. */
    mediaPosition?: 'top' | 'side' | undefined;
    /** The side media column's width, a CSS length or percentage; 33% by default. */
    mediaWidth?: string | undefined;
    header?: Snippet | undefined;
    footer?: Snippet | undefined;
    /** Fill the parent’s available height, scrolling the body when needed. */
    fitHeight?: boolean | undefined;
    /** Keep the entire header region at the block start of its scrollport. */
    stickyHeader?: boolean | undefined;
    /** CSS length reserved above a sticky header, zero by default. */
    stickyHeaderOffset?: string | undefined;
    headerPadding?: 'normal' | 'none' | undefined;
    contentPadding?: 'normal' | 'none' | undefined;
    footerPadding?: 'normal' | 'none' | undefined;
    class?: string | undefined;
    children?: Snippet | undefined;
  };
</script>

<script lang="ts">
  import './container.css';

  import { tick } from 'svelte';

  import { join } from './classes.js';
  import { declarationValue } from './css-value.js';

  let {
    media,
    mediaPosition = 'top',
    mediaWidth,
    header,
    footer,
    fitHeight = false,
    stickyHeader = false,
    stickyHeaderOffset,
    headerPadding = 'normal',
    contentPadding = 'normal',
    footerPadding = 'normal',
    class: className,
    children,
    ...rest
  }: ContainerProps = $props();

  const side = $derived(mediaPosition === 'side' && Boolean(media));
  const sticky = $derived(stickyHeader && Boolean(header));
  const stickySide = $derived(sticky && side && !fitHeight);
  const offset = $derived(sticky ? declarationValue(stickyHeaderOffset) : undefined);
  let headerRegion = $state<HTMLDivElement>();
  const classes = $derived(
    join([
      'hielo-container',
      fitHeight && 'hielo-container--fit-height',
      side && 'hielo-container--media-side',
      sticky && 'hielo-container--sticky-header',
      className || undefined,
    ]),
  );
  // Side media spans one grid row per region given, and the body row takes any spare height.
  // The width is declaration text: one that could end the declaration, quote, escape or leave a
  // parenthesis open is dropped. The registered properties handle other invalid values.
  const regionAttributes = $derived.by(() => {
    if (!side && offset === undefined) return {};
    const declarations = rest.style ? [`${rest.style};`] : [];
    if (offset !== undefined) declarations.push(`--_hielo-container-header-offset: ${offset};`);
    if (side) {
      const rows = [header && 'auto', children && 'minmax(0, 1fr)', footer && 'auto'].filter(
        Boolean,
      );
      declarations.push(`--_hielo-container-rows: ${rows.join(' ') || 'auto'};`);
      const width = declarationValue(mediaWidth);
      if (width !== undefined) {
        declarations.push(`--_hielo-container-media-width: ${width}`);
      }
    }
    return { style: declarations.join(' ') };
  });

  async function revealFocusedContent(event: FocusEvent) {
    const target = event.target;
    // Allow the browser's own focus scroll before correcting any sticky overlap.
    await tick();
    if (!sticky || fitHeight || !headerRegion || !(target instanceof HTMLElement)) return;
    if (!target.matches(':focus-visible') || target !== target.ownerDocument.activeElement) return;

    const headerRect = headerRegion.getBoundingClientRect();
    const targetRect = target.getBoundingClientRect();
    const overlap = headerRect.bottom + 4 - targetRect.top;
    if (
      overlap <= 0 ||
      targetRect.bottom <= headerRect.top ||
      targetRect.right <= headerRect.left ||
      targetRect.left >= headerRect.right
    ) {
      return;
    }

    // Move the scrollport the header actually sticks to, leaving any nested scrollport alone.
    const { body, documentElement, scrollingElement } = target.ownerDocument;
    let scroller = headerRegion.parentElement;
    while (scroller && scroller !== documentElement) {
      // Overflow on body propagates to the viewport when the root's overflow is visible.
      if (scroller === body && getComputedStyle(documentElement).overflowY === 'visible') {
        scroller = documentElement;
        break;
      }
      const { overflowY } = getComputedStyle(scroller);
      if (overflowY !== 'visible' && overflowY !== 'clip') break;
      scroller = scroller.parentElement;
    }
    const scrollport = !scroller || scroller === documentElement ? scrollingElement : scroller;
    scrollport?.scrollBy({ top: -overlap, behavior: 'instant' });
  }
</script>

{#snippet regions()}
  {#if header}
    <div
      class="hielo-container__header"
      bind:this={headerRegion}
      class:hielo-container__region--flush={headerPadding === 'none'}
    >
      {@render header()}
    </div>
  {/if}
  {#if children}
    <!-- The fitted body is a scroll area even when its content has no focusable controls. -->
    <!-- svelte-ignore a11y_no_noninteractive_tabindex -->
    <div
      class="hielo-container__body"
      tabindex={fitHeight ? 0 : undefined}
      onfocusin={sticky && !fitHeight ? revealFocusedContent : undefined}
      class:hielo-container__region--flush={contentPadding === 'none'}
    >
      {@render children()}
    </div>
  {/if}
  {#if footer}
    <div
      class="hielo-container__footer"
      onfocusin={sticky && !fitHeight ? revealFocusedContent : undefined}
      class:hielo-container__region--flush={footerPadding === 'none'}
    >
      {@render footer()}
    </div>
  {/if}
{/snippet}

<div {...rest} {...regionAttributes} class={classes}>
  {#if media}<div class="hielo-container__media">{@render media()}</div>{/if}
  {#if stickySide}
    <div class="hielo-container__sticky-column">{@render regions()}</div>
  {:else}
    {@render regions()}
  {/if}
</div>
