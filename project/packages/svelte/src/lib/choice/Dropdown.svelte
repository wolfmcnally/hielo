<!--
  The anchored panel of a combobox: a manual popover in the top layer, placed against its
  anchor, holding the listbox and the list's status. Focus stays on the combobox, so the panel
  asks its owner to close on a press outside the combobox and panel, and when focus leaves the
  panel (its Retry) for anywhere but the combobox. Escape inside the panel closes it, marks the
  key handled so an enclosing dialog yields, and returns focus to the combobox.

  Scrolling: the panel scrolls only itself, keeping the active option in view within its own
  bounds. The panel is a column of its direct children. A direct child that is itself a scroll
  container, such as a windowed listbox, shrinks to the room its siblings leave and owns its own
  scrolling; the panel leaves it alone. Such a child sets its own min-block-size: without one it
  can shrink to nothing when its siblings fill the panel. With one, both can scroll: the panel
  keeps the child in view and the child's owner reveals the option within it.
-->
<script lang="ts">
  import type { Snippet } from 'svelte';

  import { anchorOverlay } from '../overlay/position.js';
  import '../overlay/surface.css';

  let {
    id,
    open,
    anchor,
    placementAnchor,
    activeId,
    tabindex,
    onclose,
    children,
  }: {
    id: string;
    open: boolean;
    /** The combobox the panel belongs to and returns focus to. */
    anchor: HTMLElement | undefined;
    /** The field boundary used for positioning when it extends past the combobox. */
    placementAnchor?: HTMLElement | undefined;
    /** The active option's id, kept in view. */
    activeId?: string | undefined;
    /** Keeps a scrollable panel out of the native Tab order when it contains an action. */
    tabindex?: -1 | undefined;
    onclose: () => void;
    children: Snippet;
  } = $props();

  let panel = $state<HTMLElement>();

  $effect(() => {
    if (!open || !anchor || !panel) {
      return;
    }
    const element = panel;
    if (!element.matches(':popover-open')) {
      element.showPopover();
    }
    const stop = anchorOverlay(placementAnchor ?? anchor, element, {
      side: 'block-end',
      observeResize: true,
      observeAnchorResize: placementAnchor !== undefined,
    });
    const view = element.ownerDocument;
    const onpointerdown = (event: PointerEvent) => {
      const target = event.target as Node | null;
      if (target && !element.contains(target) && !anchor.contains(target)) {
        onclose();
      }
    };
    view.addEventListener('pointerdown', onpointerdown, true);
    return () => {
      stop();
      view.removeEventListener('pointerdown', onpointerdown, true);
      if (element.matches(':popover-open')) {
        element.hidePopover();
      }
    };
  });

  // A direct child that scrolls: a scroll container whose content overflows it.
  function scrolls(child: Element): boolean {
    const overflow = child.ownerDocument.defaultView?.getComputedStyle(child).overflowY;
    return (
      (overflow === 'auto' || overflow === 'scroll') && child.scrollHeight > child.clientHeight
    );
  }

  // Nearest-edge reveal of `target` within the panel's own scrollport. A target taller than the
  // scrollport entering from below aligns its start, one entering from above its end; one
  // already spanning it stays put.
  function keep(view: HTMLElement, target: Element): void {
    const top = view.getBoundingClientRect().top + view.clientTop;
    const bottom = top + view.clientHeight;
    const box = target.getBoundingClientRect();
    const above = box.top < top;
    const below = box.bottom > bottom;
    const fits = box.height <= view.clientHeight;
    if (above !== below && above === fits) {
      view.scrollTop -= top - box.top;
    } else if (above !== below) {
      view.scrollTop += box.bottom - bottom;
    }
  }

  // Ends the last reveal's wait on a scrolling child taller than the panel.
  let unfollow: (() => void) | undefined;

  /**
   * Keeps the active option in view within the panel's own scrollport only, as it does whenever
   * the active option changes; an owner calls it when a key leaves the active option where it
   * was. Not scrollIntoView, which would also scroll an inner region its owner keeps in view; an
   * option in a child that scrolls reveals that child instead, as does an option not rendered
   * yet, which only a windowed child can hold. A scrolling child taller than the panel cannot
   * show whole: the panel shows the option, again once the child's owner has scrolled it.
   */
  export function reveal(): void {
    unfollow?.();
    const view = panel;
    const id = activeId;
    if (!view || !open || !id) {
      return;
    }
    const option = view.ownerDocument.getElementById(id);
    const children = Array.from(view.children);
    const region = option
      ? children.find((child) => child.contains(option))
      : children.find(scrolls);
    if (region && scrolls(region) && region.clientHeight > view.clientHeight) {
      const follow = () => {
        const current = view.ownerDocument.getElementById(id);
        if (!open || activeId !== id || (current && !region.contains(current))) {
          stop();
          return;
        }
        if (!current) {
          return;
        }
        // A queued scroll can arrive before the child finishes revealing the option.
        const top = region.getBoundingClientRect().top + region.clientTop;
        const bottom = top + region.clientHeight;
        const box = current.getBoundingClientRect();
        // Scroll offsets can round to whole pixels. A taller option can only span the view.
        const reached =
          box.height <= region.clientHeight
            ? box.top >= top - 1 && box.bottom <= bottom + 1
            : box.top <= top + 1 && box.bottom >= bottom - 1;
        if (reached) {
          stop();
          keep(view, current);
        }
      };
      const stop = () => {
        region.removeEventListener('scroll', follow);
        unfollow = undefined;
      };
      region.addEventListener('scroll', follow);
      unfollow = stop;
      keep(view, option ?? region);
      return;
    }
    const target = region && scrolls(region) ? region : option;
    if (target) {
      keep(view, target);
    }
  }

  $effect(() => {
    reveal();
    return () => unfollow?.();
  });
</script>

<!-- Escape from a control inside the panel, such as Retry, closes the list; the panel is not operated. -->
<!-- The optional tabindex is -1, which skips the scroll container during Tab. -->
<!-- svelte-ignore a11y_no_static_element_interactions, a11y_no_noninteractive_tabindex -->
<div
  bind:this={panel}
  {id}
  {tabindex}
  class="hielo-overlay-surface hielo-dropdown"
  popover="manual"
  onkeydown={(event) => {
    if (!open || event.key !== 'Escape' || event.isComposing || event.defaultPrevented) {
      return;
    }
    event.preventDefault();
    event.stopPropagation();
    // Focus first, so the panel's focusout sees the combobox and reports no second close.
    anchor?.focus();
    onclose();
  }}
  onfocusout={(event) => {
    const next = event.relatedTarget as Node | null;
    if (open && !panel?.contains(next) && !anchor?.contains(next)) {
      onclose();
    }
  }}
>
  {@render children()}
</div>

<style>
  .hielo-dropdown {
    box-sizing: border-box;
    flex-direction: column;
    color-scheme: var(--hielo-color-scheme);
    width: max-content;
    min-width: min(12rem, var(--_hielo-overlay-max-width, calc(100vw - 16px)));
    max-width: var(--_hielo-overlay-max-width, calc(100vw - 16px));
    max-height: var(--_hielo-overlay-max-height, calc(100vh - 16px));
    overflow-y: auto;
    padding: var(--hielo-space-2) 0;
  }

  /* Only while open: an author display would override the hidden state of a closed popover.
     A scrolling child's automatic minimum height is zero, so it shrinks to the room left. */
  .hielo-dropdown:popover-open {
    display: flex;
  }
</style>
