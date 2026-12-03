<!--
  A non-modal panel anchored to its trigger. Opening moves focus into it; Escape or its
  dismiss button returns focus to the trigger; a click outside closes it.
-->
<script lang="ts">
  import type { Snippet } from 'svelte';
  import { activeElementOf, firstFocusable } from '../a11y/focus.js';
  import { anchorOverlay, type OverlaySide } from '../overlay/position.js';
  import '../overlay/surface.css';
  import Button from './Button.svelte';
  import Icon from './Icon.svelte';
  import { useHieloLocale } from '../locale/context.svelte.js';

  let {
    open = $bindable(false),
    triggerText,
    trigger,
    triggerAriaLabel,
    header,
    children,
    dismissButton = true,
    dismissLabel,
    placement,
    maxWidth,
    fixedWidth = false,
    class: className,
  }: {
    open?: boolean | undefined;
    triggerAriaLabel?: string | undefined;
    header: string;
    children: Snippet;
    dismissButton?: boolean | undefined;
    dismissLabel?: string | undefined;
    placement?: OverlaySide | undefined;
    maxWidth?: string | undefined;
    fixedWidth?: boolean | undefined;
    class?: string | undefined;
    // The trigger's content: plain text or a snippet (for an icon beside the text).
  } & (
    { triggerText: string; trigger?: undefined } | { triggerText?: undefined; trigger: Snippet }
  ) = $props();
  const locale = useHieloLocale();

  const id = $props.id();
  let triggerElement = $state<HTMLButtonElement>();
  let panel = $state<HTMLElement>();

  // `open` may change from the consumer or from the trigger's popovertarget; the popover's
  // own state follows it, and its toggle events report back.
  $effect(() => {
    if (!panel || !triggerElement) {
      return;
    }
    if (open) {
      // Apply the requested width before measuring the panel, including when it is already open.
      panel.style.setProperty('--_hielo-popover-max-width', maxWidth ?? '');
      panel.style.width = fixedWidth ? 'var(--_hielo-popover-max-width)' : '';
      if (!panel.matches(':popover-open')) {
        panel.showPopover();
      }
      // Opened from the keyboard, the trigger may have been scrolled out of view since it took
      // focus; bring it back, so the panel beside it is in view too.
      triggerElement.scrollIntoView({ block: 'nearest', inline: 'nearest' });
      return anchorOverlay(triggerElement, panel, { side: placement, observeAnchorResize: true });
    }
    if (panel.matches(':popover-open')) {
      panel.hidePopover();
    }
  });

  function close(returnFocus: boolean) {
    open = false;
    // Opened natively, the panel may not have reported it yet; `open` was then already false.
    if (panel?.matches(':popover-open')) {
      panel.hidePopover();
    }
    if (returnFocus) {
      triggerElement?.focus();
    }
  }

  function ontoggle(event: ToggleEvent) {
    if (event.newState === 'open') {
      open = true;
      if (panel && !panel.contains(activeElementOf(panel))) {
        (firstFocusable(panel) ?? panel).focus();
      }
      return;
    }
    if (open) {
      const inside = panel?.contains(activeElementOf(panel)) ?? false;
      open = false;
      if (inside) {
        triggerElement?.focus();
      }
    }
  }

  function onkeydown(event: KeyboardEvent) {
    if (event.key === 'Escape') {
      event.preventDefault();
      event.stopPropagation();
      close(true);
    }
  }
</script>

<div class={['hielo-popover', className]}>
  <Button
    class="hielo-popover__trigger"
    bind:element={triggerElement}
    ariaLabel={triggerAriaLabel}
    aria-expanded={open ? 'true' : 'false'}
    aria-controls="{id}-panel"
    popovertarget="{id}-panel"
  >
    {#if trigger}{@render trigger()}{:else}{triggerText}{/if}
  </Button>
  <div
    bind:this={panel}
    id="{id}-panel"
    class="hielo-overlay-surface hielo-popover__panel"
    popover="auto"
    role="dialog"
    aria-labelledby="{id}-header"
    tabindex="-1"
    {ontoggle}
    {onkeydown}
  >
    <div class="hielo-popover__header">
      <span class="hielo-popover__title" id="{id}-header">{header}</span>
      {#if dismissButton}
        <Button
          variant="icon"
          ariaLabel={dismissLabel ?? locale.messages.dialogs.close}
          onclick={() => close(true)}
        >
          {#snippet icon()}<Icon name="close" />{/snippet}
        </Button>
      {/if}
    </div>
    <div class="hielo-popover__body">{@render children()}</div>
  </div>
</div>

<style>
  .hielo-popover {
    display: inline-block;
    min-inline-size: 0;
    max-inline-size: 100%;
  }

  .hielo-popover > :global(.hielo-popover__trigger) {
    box-sizing: border-box;
    max-inline-size: 100%;
    white-space: normal;
    overflow-wrap: anywhere;
  }

  .hielo-popover__panel {
    --_hielo-popover-max-width: 24rem;
    color-scheme: var(--hielo-color-scheme);
    font-size: var(--hielo-font-size-2);
    line-height: var(--hielo-line-height);
    width: max-content;
    max-width: min(
      var(--_hielo-popover-max-width),
      var(--_hielo-overlay-max-width, calc(100vw - 16px))
    );
    max-height: var(--_hielo-overlay-max-height, calc(100vh - 16px));
    overflow: auto;
    padding: var(--hielo-space-4) var(--hielo-space-5);
  }

  .hielo-popover__panel:focus-visible {
    outline: var(--hielo-focus-ring-width) solid var(--hielo-color-focus-ring);
  }

  .hielo-popover__header {
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: var(--hielo-space-4);
    margin-bottom: var(--hielo-space-3);
  }

  .hielo-popover__title {
    font-weight: var(--hielo-font-weight-strong);
  }
</style>
