<!--
  One line of text, cut short with an ellipsis when it does not fit. While it is cut short it is
  a tab stop and a tooltip appears on hover and focus. The tooltip shows separate help text
  when supplied, or repeats the resolved text or passive inline content. Assistive technology
  can read the full inline content either way.
-->
<script lang="ts">
  import type { StringOrIString } from '@wolfmcnally/istring';
  import type { Snippet } from 'svelte';

  import { resolveAuthoredText } from '../locale/authored-text.js';
  import { useLocaleTag } from '../locale/tag.svelte.js';
  import Tooltip from './Tooltip.svelte';

  let {
    text,
    children: inlineContent,
    tooltipText,
    class: className,
  }: {
    /** Separate tooltip text shown while the line is truncated. */
    tooltipText?: StringOrIString | undefined;
    class?: string | undefined;
    // Without tooltipText the tooltip renders children a second time, so that use is limited to
    // passive formatting without IDs, focusable elements or live regions.
  } & (
    { text: StringOrIString; children?: undefined } | { text?: undefined; children: Snippet }
  ) = $props();

  const locale = useLocaleTag();
  const resolvedText = $derived(resolveAuthoredText(text, locale.locale));
  const hasTooltipText = $derived(tooltipText !== undefined);

  let element = $state<HTMLElement>();
  let truncated = $state(false);

  // Measured whenever the element resizes, and when its content changes, which need not resize it
  // (a caller's class may fix its width). Plain `text` tracks reactive changes directly without
  // attaching a subtree MutationObserver.
  $effect(() => {
    const target = element;
    if (!target) {
      return;
    }
    const measure = () => {
      truncated = target.scrollWidth > target.clientWidth;
    };
    measure();
    const resizes = new ResizeObserver(measure);
    resizes.observe(target);
    if (!inlineContent) {
      return () => {
        resizes.disconnect();
      };
    }
    // Its tab stop and description follow the measurement. Ignore their mutations so a caller's
    // styles keyed to them cannot make the measurement alternate.
    const changes = new MutationObserver((records) => {
      if (
        records.some(
          (record) =>
            record.target !== target ||
            (record.attributeName !== 'tabindex' && record.attributeName !== 'aria-describedby'),
        )
      ) {
        measure();
      }
    });
    changes.observe(target, {
      childList: true,
      subtree: true,
      characterData: true,
      attributes: true,
    });
    return () => {
      resizes.disconnect();
      changes.disconnect();
    };
  });

  $effect(() => {
    if (inlineContent || !element) {
      return;
    }
    void resolvedText;
    void className;
    truncated = element.scrollWidth > element.clientWidth;
  });
</script>

<!-- Exactly one of text and children is given. -->
<Tooltip
  {...inlineContent && !hasTooltipText
    ? { content: inlineContent }
    : { text: tooltipText ?? resolvedText }}
  disabled={!truncated}
  class="hielo-truncated-text__anchor"
>
  {#snippet children(trigger)}
    <!-- Only the separate tooltip adds an accessible description to the overflow tab stop. -->
    <!-- svelte-ignore a11y_no_noninteractive_tabindex -->
    <span
      bind:this={element}
      class={['hielo-truncated-text', className]}
      tabindex={truncated ? 0 : undefined}
      aria-describedby={truncated && hasTooltipText ? trigger['aria-describedby'] : undefined}
    >
      {#if inlineContent}{@render inlineContent()}{:else}{resolvedText}{/if}
    </span>
  {/snippet}
</Tooltip>

<style>
  :global(.hielo-tooltip.hielo-truncated-text__anchor) {
    display: flex;
    min-width: 0;
  }

  .hielo-truncated-text {
    display: block;
    min-width: 0;
    overflow: hidden;
    text-overflow: ellipsis;
    white-space: nowrap;
  }

  .hielo-truncated-text:focus-visible {
    outline: var(--hielo-focus-ring-width) solid var(--hielo-color-focus-ring);
    outline-offset: 2px;
  }
</style>
