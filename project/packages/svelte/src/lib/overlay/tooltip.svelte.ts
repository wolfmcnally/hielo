import { untrack } from 'svelte';
import { anchorOverlay, type OverlaySide } from './position.js';

export interface TooltipController {
  /** Records that focus or the pointer holds the tooltip open, or has let it go. */
  hold(holder: 'focus' | 'hover', held: boolean): void;
}

/**
 * A non-interactive tooltip, such as `Tooltip` or the visible reason of an unavailable control:
 * shown while its anchor is focused or hovered, or the pointer is on the tooltip itself, until
 * Escape dismisses it (WCAG 1.4.13). A short grace lets the pointer cross from the anchor to the
 * tooltip. The tooltip is a `popover="manual"` element anchored above its anchor, or on the
 * preferred `side`. Call from a component's script.
 */
export function createTooltip(
  anchor: () => HTMLElement | undefined,
  tooltip: () => HTMLElement | undefined,
  enabled: () => boolean,
  options: {
    /**
     * Escape while the anchor holds focus dismisses only the tooltip: it does not also close
     * an overlay around the anchor, such as a popover's panel.
     */
    consumeEscape?: boolean;
    /** The preferred side, relative to the reading direction, read each time the tooltip shows. */
    side?: () => OverlaySide | undefined;
    /** Keep the same surface anchored while its rendered size changes. */
    observeResize?: boolean;
    /** Called each time Escape hides the shown tooltip, after it hides. */
    onEscape?: () => void;
  } = {},
): TooltipController {
  const holders = { focus: false, hover: false };
  let graceTimer: ReturnType<typeof setTimeout> | undefined;
  let opening = $state.raw<{
    positionAt: (element: HTMLElement) => void;
    release: () => void;
  }>();

  function releaseOpening() {
    opening?.release();
    opening = undefined;
  }

  function show() {
    clearTimeout(graceTimer);
    const element = anchor();
    const surface = tooltip();
    if (!enabled() || !surface || !element || surface.matches(':popover-open')) {
      return;
    }
    // Closed through the popover API since it last opened: drop that opening's listeners.
    releaseOpening();
    surface.showPopover();
    // A `beforetoggle` listener can cancel the opening; nothing is shown, so nothing to dismiss.
    if (!surface.matches(':popover-open')) {
      return;
    }
    // Keep the placement preference sampled at opening, even when the anchor changes.
    const side = options.side?.();
    let positionedAt: HTMLElement | undefined;
    let unanchor: (() => void) | undefined;
    const positionAt = (next: HTMLElement) => {
      if (next === positionedAt || !surface.matches(':popover-open')) {
        return;
      }
      unanchor?.();
      unanchor = anchorOverlay(next, surface, {
        ...(side ? { side } : { placement: 'top-start' }),
        observeResize: options.observeResize,
      });
      positionedAt = next;
    };
    positionAt(element);
    // Escape dismisses the tooltip wherever focus is, as hover alone may have shown it.
    const view = element.ownerDocument.defaultView;
    const onEscape = (event: KeyboardEvent) => {
      if (event.key !== 'Escape') {
        return;
      }
      // Closed some other way, such as through the popover API: release the stale listener
      // without consuming the key or reporting a dismissal.
      if (!surface.matches(':popover-open') || !enabled()) {
        hide();
        return;
      }
      if (options.consumeEscape && holders.focus) {
        event.preventDefault();
        event.stopPropagation();
      }
      hide();
      options.onEscape?.();
    };
    view?.addEventListener('keydown', onEscape, true);
    opening = {
      positionAt,
      release() {
        unanchor?.();
        view?.removeEventListener('keydown', onEscape, true);
      },
    };
  }

  function hide() {
    clearTimeout(graceTimer);
    untrack(releaseOpening);
    const surface = tooltip();
    if (surface?.matches(':popover-open')) {
      surface.hidePopover();
    }
  }

  // A tooltip that becomes available while its anchor is already focused or hovered shows at once.
  $effect(() => {
    if (!enabled()) {
      hide();
    } else if (tooltip() && (holders.focus || holders.hover)) {
      untrack(show);
    }
  });
  // Geometry follows the anchor only within the current opening. It never shows the tooltip.
  $effect(() => {
    const positionAt = opening?.positionAt;
    if (positionAt) {
      const element = anchor();
      if (element) untrack(() => positionAt(element));
    }
  });
  $effect(() => hide);

  return {
    hold(holder, held) {
      holders[holder] = held;
      if (held) {
        show();
      } else if (!holders.focus && !holders.hover) {
        clearTimeout(graceTimer);
        graceTimer = setTimeout(hide, 150);
      }
    },
  };
}
