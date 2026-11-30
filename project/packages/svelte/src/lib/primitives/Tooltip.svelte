<!--
  A short, non-interactive description of a control, shown beside it (above unless a placement
  is given) while the control has focus or the pointer is on it or on the tooltip, until Escape
  dismisses it, calling onescape. It never takes focus.
  The control receives the tooltip's reference through the children snippet's argument. A
  tooltip whose text overflows the room left still never becomes a tab stop, and a click on it
  leaves focus on the control. Escape while the control has focus closes only the tooltip.
-->
<script lang="ts" module>
  import type { Snippet } from 'svelte';

  /** What the control spreads onto itself so the tooltip describes it. */
  export interface TooltipTriggerProps {
    'aria-describedby': string;
  }
</script>

<script lang="ts">
  import type { StringOrIString } from '@wolfmcnally/istring';
  import { resolveAuthoredText } from '../locale/authored-text.js';
  import { useHieloLocale } from '../locale/context.svelte.js';
  import type { OverlaySide } from '../overlay/position.js';
  import { createTooltip } from '../overlay/tooltip.svelte.js';
  import '../overlay/surface.css';

  let {
    text,
    content,
    children,
    disabled = false,
    placement,
    positioningAnchor,
    onescape,
    class: className,
  }: {
    /** The control, which spreads the argument onto its focusable element. */
    children: Snippet<[TooltipTriggerProps]>;
    /** Keeps the tooltip from showing, for example while the text it repeats is fully visible. */
    disabled?: boolean | undefined;
    /** The preferred side, relative to the reading direction; it can change sides to stay in view. */
    placement?: OverlaySide | undefined;
    /** A mounted same-document element with a layout box. Changes reposition the open tooltip. Defaults to the control's wrapper. */
    positioningAnchor?: HTMLElement | undefined;
    /** Called each time Escape hides the shown tooltip. */
    onescape?: (() => void) | undefined;
    class?: string | undefined;
    // The tooltip's content: text or a snippet (for a shortcut hint beside the text).
  } & (
    { text: StringOrIString; content?: undefined } | { text?: undefined; content: Snippet }
  ) = $props();

  const locale = useHieloLocale();
  const resolvedText = $derived(resolveAuthoredText(text, locale.locale));

  const id = $props.id();
  let triggerWrapper = $state<HTMLElement>();
  let surface = $state<HTMLElement>();
  const tooltip = createTooltip(
    () => positioningAnchor ?? triggerWrapper,
    () => surface,
    () => !disabled,
    {
      consumeEscape: true,
      side: () => placement,
      observeResize: true,
      onEscape: () => onescape?.(),
    },
  );

  // Focus moving between elements inside the trigger wrapper keeps the tooltip.
  function onfocusout(event: FocusEvent) {
    if (!triggerWrapper?.contains(event.relatedTarget as Node | null)) {
      tooltip.hold('focus', false);
    }
  }
</script>

<!-- The pointer handlers only show and hide the tooltip; the control inside is what is operated. -->
<!-- svelte-ignore a11y_no_static_element_interactions -->
<span
  bind:this={triggerWrapper}
  class={['hielo-tooltip', className]}
  onfocusin={() => tooltip.hold('focus', true)}
  {onfocusout}
  onpointerenter={() => tooltip.hold('hover', true)}
  onpointerleave={() => tooltip.hold('hover', false)}
>
  {@render children({ 'aria-describedby': `${id}-tooltip` })}
</span>
<!-- The mouse handler only keeps a click from moving focus off the control. -->
<!-- svelte-ignore a11y_no_noninteractive_element_interactions -->
<span
  bind:this={surface}
  id="{id}-tooltip"
  class="hielo-overlay-surface hielo-overlay-surface--tooltip"
  role="tooltip"
  popover="manual"
  tabindex="-1"
  onmousedown={(event) => event.preventDefault()}
  onpointerenter={() => tooltip.hold('hover', true)}
  onpointerleave={() => tooltip.hold('hover', false)}
>
  {#if content}{@render content()}{:else}{resolvedText}{/if}
</span>

<style>
  .hielo-tooltip {
    display: inline-flex;
    max-width: 100%;
  }
</style>
