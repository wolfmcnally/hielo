import { flushSync } from 'svelte';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import type { OverlaySide } from '../src/lib/overlay/position';
import { createTooltip } from '../src/lib/overlay/tooltip.svelte';

// Just enough of an anchor and a popover surface for the controller and anchorOverlay, in Node.
function stubs() {
  type Listener = (event: KeyboardEvent) => void;
  const keydown: ((event: KeyboardEvent) => void)[] = [];
  const resize = new Set<Listener>();
  const scroll = new Set<Listener>();
  const frames = new Set<number>();
  let nextFrame = 0;
  let observers = 0;
  const view = {
    addEventListener: (type: string, listener: Listener) => {
      if (type === 'keydown') keydown.push(listener);
      if (type === 'resize') resize.add(listener);
      if (type === 'scroll') scroll.add(listener);
    },
    removeEventListener: (type: string, listener: Listener) => {
      if (type === 'keydown') keydown.splice(keydown.indexOf(listener), 1);
      if (type === 'resize') resize.delete(listener);
      if (type === 'scroll') scroll.delete(listener);
    },
    requestAnimationFrame: () => {
      frames.add(++nextFrame);
      return nextFrame;
    },
    cancelAnimationFrame: (frame: number) => frames.delete(frame),
    ResizeObserver: class {
      observe() {
        observers += 1;
      }

      disconnect() {
        observers -= 1;
      }
    },
    getComputedStyle: () => ({ direction: 'ltr' }),
  };
  const ownerDocument = {
    defaultView: view,
    documentElement: { clientWidth: 1000, clientHeight: 800 },
    activeElement: null,
  };
  let open = false;
  const surface = {
    ownerDocument,
    style: { setProperty() {}, removeProperty() {}, top: '', left: '' },
    dataset: {} as Record<string, string>,
    scrollTop: 0,
    children: [] as unknown[],
    offsetWidth: 100,
    offsetHeight: 20,
    contains: () => false,
    matches: () => open,
    showPopover: () => (open = true),
    hidePopover: () => (open = false),
  };
  const anchor = {
    ownerDocument,
    getBoundingClientRect: () => ({ top: 400, left: 400, width: 80, height: 30 }),
  };
  return {
    anchor: anchor as unknown as HTMLElement,
    surface: surface as unknown as HTMLElement,
    isOpen: () => open,
    listeners: () => keydown.length,
    geometryWork: () => ({
      resize: resize.size,
      scroll: scroll.size,
      observers,
      frames: frames.size,
    }),
    queueResize: () => resize.forEach((listener) => listener({} as KeyboardEvent)),
    // Returns the event, whose spies say whether a listener consumed it.
    escape: () => {
      const event = { key: 'Escape', preventDefault: vi.fn(), stopPropagation: vi.fn() };
      [...keydown].forEach((listener) => listener(event as unknown as KeyboardEvent));
      return event;
    },
  };
}

describe('createTooltip', () => {
  beforeEach(() => {
    vi.useFakeTimers();
  });
  afterEach(() => {
    vi.useRealTimers();
  });

  it('a placement change never reopens a dismissed tooltip, and applies at the next opening', () => {
    const { anchor, surface, isOpen, escape } = stubs();
    let enabled = $state(false);
    let side = $state<OverlaySide | undefined>(undefined);
    let tooltip!: ReturnType<typeof createTooltip>;
    const stop = $effect.root(() => {
      tooltip = createTooltip(
        () => anchor,
        () => surface,
        () => enabled,
        { side: () => side },
      );
    });
    flushSync();
    tooltip.hold('focus', true);
    // Enabled while focus holds it, the tooltip opens from its effect; Escape dismisses it.
    enabled = true;
    flushSync();
    expect(isOpen()).toBe(true);
    escape();
    expect(isOpen()).toBe(false);
    side = 'block-end';
    flushSync();
    expect(isOpen()).toBe(false);
    tooltip.hold('focus', false);
    vi.advanceTimersByTime(200);
    tooltip.hold('focus', true);
    expect(isOpen()).toBe(true);
    expect(surface.dataset.placement).toBe('bottom-start');
    stop();
  });

  it('Escape reports each dismissal of the shown tooltip, and nothing while it is hidden', () => {
    const { anchor, surface, isOpen, escape } = stubs();
    // Records whether the tooltip was still shown when it was told of the dismissal.
    const onEscape = vi.fn(() => isOpen());
    let tooltip!: ReturnType<typeof createTooltip>;
    const stop = $effect.root(() => {
      tooltip = createTooltip(
        () => anchor,
        () => surface,
        () => true,
        { onEscape },
      );
    });
    flushSync();
    tooltip.hold('hover', true);
    escape();
    expect(isOpen()).toBe(false);
    expect(onEscape).toHaveBeenCalledTimes(1);
    expect(onEscape).toHaveReturnedWith(false);
    escape();
    expect(onEscape).toHaveBeenCalledTimes(1);
    stop();
  });

  it('Escape neither reports nor consumes a dismissal when the tooltip was closed another way', () => {
    const { anchor, surface, listeners, escape } = stubs();
    const onEscape = vi.fn();
    let tooltip!: ReturnType<typeof createTooltip>;
    const stop = $effect.root(() => {
      tooltip = createTooltip(
        () => anchor,
        () => surface,
        () => true,
        { consumeEscape: true, onEscape },
      );
    });
    flushSync();
    // Shown by focus, then closed through the popover API.
    tooltip.hold('focus', true);
    surface.hidePopover();
    let event = escape();
    expect(onEscape).not.toHaveBeenCalled();
    expect(event.stopPropagation).not.toHaveBeenCalled();
    // An opening that a `beforetoggle` listener cancels.
    tooltip.hold('focus', false);
    vi.advanceTimersByTime(200);
    surface.showPopover = () => {};
    tooltip.hold('focus', true);
    expect(listeners()).toBe(0);
    event = escape();
    expect(onEscape).not.toHaveBeenCalled();
    expect(event.stopPropagation).not.toHaveBeenCalled();
    stop();
  });

  it('reopening after the popover API closed the tooltip leaves one set of listeners', () => {
    const { anchor, surface, listeners, escape } = stubs();
    let tooltip!: ReturnType<typeof createTooltip>;
    const stop = $effect.root(() => {
      tooltip = createTooltip(
        () => anchor,
        () => surface,
        () => true,
      );
    });
    flushSync();
    tooltip.hold('focus', true);
    surface.hidePopover();
    // The pointer on the still-focused control opens it again.
    tooltip.hold('hover', true);
    expect(listeners()).toBe(1);
    escape();
    expect(listeners()).toBe(0);
    tooltip.hold('hover', true);
    tooltip.hold('focus', false);
    surface.hidePopover();
    tooltip.hold('focus', true);
    stop();
    expect(listeners()).toBe(0);
  });

  it('replacing a hovered tooltip anchor disposes only its obsolete geometry', () => {
    const { anchor, surface, listeners, escape, geometryWork, queueResize } = stubs();
    const draft = { ...anchor };
    let useDraft = $state(false);
    const onEscape = vi.fn();
    let tooltip!: ReturnType<typeof createTooltip>;
    const stop = $effect.root(() => {
      tooltip = createTooltip(
        () => (useDraft ? draft : anchor),
        () => surface,
        () => true,
        { consumeEscape: true, observeResize: true, onEscape },
      );
    });
    try {
      flushSync();
      tooltip.hold('hover', true);
      queueResize();
      expect(geometryWork().frames).toBe(1);
      useDraft = true;
      flushSync();
      expect(geometryWork(), 'replacement releases the old geometry attachment').toEqual({
        resize: 1,
        scroll: 1,
        observers: 1,
        frames: 0,
      });
      expect(listeners()).toBe(1);

      surface.hidePopover();
      useDraft = false;
      flushSync();
      expect(surface.matches(':popover-open')).toBe(false);
      const stale = escape();
      expect(stale.stopPropagation).not.toHaveBeenCalled();
      expect(onEscape).not.toHaveBeenCalled();
      expect(listeners()).toBe(0);
      expect(geometryWork()).toEqual({ resize: 0, scroll: 0, observers: 0, frames: 0 });

      tooltip.hold('hover', true);
      expect(listeners()).toBe(1);
      queueResize();
      surface.hidePopover();
    } finally {
      stop();
    }
    expect(listeners()).toBe(0);
    expect(geometryWork()).toEqual({ resize: 0, scroll: 0, observers: 0, frames: 0 });
  });
});
