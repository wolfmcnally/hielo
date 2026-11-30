<!--
  Live regions for assistive technology. With an announcer it renders the announcer's polite
  and assertive regions, visually hidden. With children it shows the content, unless
  visuallyHidden, and writes the content's plain text to its own visually hidden region,
  present and empty before the first message: assistive technology ignores a region
  inserted together with its content.
-->
<script lang="ts">
  import type { Snippet } from 'svelte';

  import { createAnnouncer, type Announcer } from '../a11y/announcer.svelte.js';

  type Props = { class?: string | undefined } & (
    | {
        announcer: Announcer;
        children?: never;
        assertive?: never;
        visuallyHidden?: never;
        tag?: never;
      }
    | {
        children: Snippet;
        announcer?: never;
        /** Interrupt the user: only for outcomes that need immediate attention. */
        assertive?: boolean | undefined;
        /** Do not show the content; its text still reaches the live region. */
        visuallyHidden?: boolean | undefined;
        /** `span` for phrasing content, such as inside a paragraph or heading. */
        tag?: 'div' | 'span' | undefined;
      }
  );

  let {
    announcer,
    children,
    assertive = false,
    visuallyHidden = false,
    tag = 'div',
    class: className,
  }: Props = $props();

  // Content mode: the source's text, written to a region that already exists. The
  // announcer delays each write, so quick changes collapse to the last, and an empty text
  // clears the region and cancels a pending message.
  const own = createAnnouncer();
  let source: HTMLElement | undefined = $state();

  $effect(() => {
    const element = source;
    if (!element) return;
    const options = { assertive };
    let last = '';
    const read = () => {
      const text = plainText(element);
      if (text === last) return;
      last = text;
      own.announce(text, options);
    };
    read();
    const observer = new MutationObserver(read);
    observer.observe(element, { childList: true, characterData: true, subtree: true });
    return () => {
      observer.disconnect();
      own.dispose();
    };
  });

  // Every element boundary is a word break; whitespace collapses. No ARIA interpretation.
  function plainText(node: Node): string {
    const parts = Array.from(node.childNodes, (child) =>
      child.nodeType === Node.ELEMENT_NODE
        ? plainText(child)
        : child.nodeType === Node.TEXT_NODE
          ? (child.textContent ?? '')
          : '',
    );
    return parts.join(' ').replace(/\s+/g, ' ').trim();
  }
</script>

{#if announcer}
  <div class={['hielo-live-region', className]} aria-live="polite" aria-atomic="true">
    {announcer.polite}
  </div>
  <div class={['hielo-live-region', className]} aria-live="assertive" aria-atomic="true">
    {announcer.assertive}
  </div>
{:else}
  <!-- No whitespace between or inside the two: it would show beside inline content. -->
  <svelte:element
    this={tag}
    bind:this={source}
    class={['hielo-live-source', className]}
    hidden={visuallyHidden}
    inert={visuallyHidden}
  >
    {@render children?.()}
  </svelte:element><svelte:element
    this={tag}
    class="hielo-live-region"
    aria-live={assertive ? 'assertive' : 'polite'}
    aria-atomic="true"
  >
    {assertive ? own.assertive : own.polite}
  </svelte:element>
{/if}

<!--
  `.hielo-live-region` is this component's own scoped copy of the visually hidden rule, not the
  shared class: a caller's class lands on the announcer regions and must not outrank the hiding.
-->
<style>
  .hielo-live-region {
    position: absolute;
    width: 1px;
    height: 1px;
    overflow: hidden;
    clip-path: inset(50%);
    white-space: nowrap;
  }

  /* Hidden even when a caller's class sets a display. */
  .hielo-live-source[hidden] {
    display: none !important;
  }
</style>
