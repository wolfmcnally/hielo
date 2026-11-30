// Dragging to rearrange (ADR-008 amendment: own code on Pointer Events). One gesture model for
// mouse, pen and touch: a drag starts from an item with a mouse or pen after a small movement,
// and on touch only from the item's grip, which takes the touch from contact (`touch-action:
// none`), so every other touch on a row still pans natively and a long press there still opens
// the platform's context menu. The views supply what an element under the pointer is, which
// zones it accepts, why a target is refused and what a drop does; this module owns the gesture,
// hit testing, auto-scroll near the region's edges, feedback and announcements.

import type { HieloMessages } from '../locale/messages.js';

export type Zone = 'before' | 'inside' | 'after';

export interface DropTarget {
  readonly key: string;
  readonly zone: Zone;
}

export interface DragOptions {
  /** The scrolling region items live in; targets outside it are ignored. */
  readonly region: () => HTMLElement | undefined;
  /** The item an element under the pointer belongs to, or `undefined`. */
  readonly itemAt: (element: Element) => { key: string; element: HTMLElement } | undefined;
  /** The zones an item accepts as a drop target, for the dragged item. */
  readonly zones: (key: string) => readonly Zone[];
  /** Why a target is refused, or `undefined` when it is allowed. */
  readonly refusal: (target: DropTarget) => string | undefined;
  /** What dropping on a target does, for the announcement: "Move into reports". */
  readonly describe: (target: DropTarget) => string;
  /** Why dropping on a target is refused, for the label and announcement. */
  readonly refused: (target: DropTarget, reason: string) => string;
  /** The catalogue, read when an announcement is made. */
  readonly messages: () => HieloMessages;
  /** What is being dragged, for the floating label and announcements; read after `onStart`. */
  readonly label: (key: string) => string;
  /** Why the item cannot be dragged now, or `undefined`; asked when the drag would start. */
  readonly canStart?: ((key: string) => string | undefined) | undefined;
  readonly announce: (text: string, assertive?: boolean) => void;
  readonly onStart?: ((key: string) => void) | undefined;
  readonly onDrop: (key: string, target: DropTarget) => void;
  readonly onEnd?: (() => void) | undefined;
}

export interface Drag {
  /** The item being dragged, while a drag is under way. */
  readonly dragging: string | undefined;
  readonly target: DropTarget | undefined;
  /** Call from an item's (or its grip's) `pointerdown`. */
  pointerdown(event: PointerEvent, key: string, via: 'item' | 'grip'): void;
  /** Ends a gesture under way without dropping; call when the owning view goes away. */
  dispose(): void;
}

const THRESHOLD = 4;
// The tokens the floating label draws with, carried from the region it is dragged out of.
const LABEL_TOKENS = [
  '--hielo-space-1',
  '--hielo-space-3',
  '--hielo-color-border',
  '--hielo-color-surface-raised',
  '--hielo-color-text',
  '--hielo-color-status-error',
  '--hielo-radius-1',
  '--hielo-font-size-2',
  '--hielo-font-family',
  '--hielo-color-scheme',
];
const EDGE = 32;
const CONTROLS = 'button, input, select, textarea, a[href], [contenteditable="true"]';

/** Which zone of an item a pointer at `y` is in, from the zones the item accepts. */
export function zoneAt(
  rect: { readonly top: number; readonly height: number },
  y: number,
  allowed: readonly Zone[],
): Zone | undefined {
  if (allowed.length === 0) {
    return undefined;
  }
  const at = (y - rect.top) / Math.max(rect.height, 1);
  const before = allowed.includes('before');
  const after = allowed.includes('after');
  const inside = allowed.includes('inside');
  if (inside && !before && !after) {
    return 'inside';
  }
  if (!inside) {
    return at < 0.5 ? (before ? 'before' : 'after') : after ? 'after' : 'before';
  }
  if (before && at < 0.25) {
    return 'before';
  }
  if (after && at > 0.75) {
    return 'after';
  }
  return 'inside';
}

export function createDrag(options: DragOptions): Drag {
  let dragging = $state<string>();
  let target = $state<DropTarget>();
  // The gesture under way (or a cancelled one whose pointer is still down), so it can be ended
  // from outside: on teardown of the view that owns it.
  let current: { end: () => void } | undefined;

  function same(a: DropTarget | undefined, b: DropTarget | undefined): boolean {
    return a?.key === b?.key && a?.zone === b?.zone;
  }

  return {
    get dragging() {
      return dragging;
    },
    get target() {
      return target;
    },
    dispose() {
      current?.end();
    },
    pointerdown(event, key, via) {
      if (!event.isPrimary || event.button !== 0 || current !== undefined) {
        return;
      }
      if (event.pointerType === 'touch' && via === 'item') {
        return;
      }
      const from = event.target as Element;
      if (via === 'item' && from.closest(CONTROLS) !== null) {
        return;
      }
      const source = event.currentTarget as HTMLElement;
      const id = event.pointerId;
      const startX = event.clientX;
      const startY = event.clientY;
      let lastX = startX;
      let lastY = startY;
      // idle: pressed, not yet a drag; dragging; cancelled: ended by Escape or a refused start,
      // with the pointer still down, so its eventual click and menu are still swallowed.
      let phase: 'idle' | 'dragging' | 'cancelled' = 'idle';
      let floating: HTMLElement | undefined;
      let frame = 0;
      let marked: HTMLElement | undefined;
      let shownRefusal: string | undefined;
      // Rewords the floating label while the drag lasts, when the catalogue, locale or label
      // changes under a still pointer; announcements stay tied to target changes.
      let stopLabel: (() => void) | undefined;
      const announceCancelled = () =>
        options.announce(options.messages().rearranging.cancelled({ what: options.label(key) }));
      // The dragged item's element, marked `data-dragging` for styling.
      const item = options.itemAt(from)?.element;

      const mark = (element: HTMLElement | undefined, value: string | undefined) => {
        if (marked !== undefined && (marked !== element || value === undefined)) {
          delete marked.dataset['drop'];
        }
        marked = element;
        if (element !== undefined && value !== undefined) {
          element.dataset['drop'] = value;
        }
      };

      const showLabel = (reason: string | undefined) => {
        if (floating === undefined) {
          return;
        }
        const name = floating.firstElementChild as HTMLElement;
        const why = floating.lastElementChild as HTMLElement;
        name.textContent = options.label(key);
        why.textContent = reason ?? '';
        why.hidden = reason === undefined;
      };

      // The target under the pointer, inside this region only; its refusal is asked afresh, so
      // feedback follows rules that change while the drag goes on.
      const retarget = () => {
        const region = options.region();
        const element = document.elementFromPoint(lastX, lastY);
        const hit =
          element !== null && region !== undefined && region.contains(element)
            ? options.itemAt(element)
            : undefined;
        const zone =
          hit === undefined || hit.key === key
            ? undefined
            : zoneAt(hit.element.getBoundingClientRect(), lastY, options.zones(hit.key));
        const next = hit === undefined || zone === undefined ? undefined : { key: hit.key, zone };
        const refused = next === undefined ? undefined : options.refusal(next);
        if (same(next, target) && refused === shownRefusal) {
          return;
        }
        target = next;
        shownRefusal = refused;
        mark(
          hit?.element,
          next === undefined ? undefined : refused === undefined ? next.zone : 'refused',
        );
        const reason =
          next === undefined || refused === undefined ? undefined : options.refused(next, refused);
        showLabel(reason);
        if (next !== undefined) {
          options.announce(reason ?? options.describe(next), reason !== undefined);
        }
      };

      // Scrolls the region while the pointer is near its top or bottom edge, re-testing the
      // target as rows come into view under a still pointer.
      const scroll = () => {
        frame = 0;
        const region = options.region();
        if (phase !== 'dragging' || region === undefined) {
          return;
        }
        const rect = region.getBoundingClientRect();
        const step =
          lastY < rect.top + EDGE
            ? -Math.ceil((rect.top + EDGE - lastY) / 4)
            : lastY > rect.bottom - EDGE
              ? Math.ceil((lastY - (rect.bottom - EDGE)) / 4)
              : 0;
        if (step !== 0) {
          region.scrollTop += step;
          retarget();
          frame = requestAnimationFrame(scroll);
        }
      };

      // Stops the visible drag: feedback, label, auto-scroll and the reactive state.
      const stop = () => {
        if (frame !== 0) {
          cancelAnimationFrame(frame);
          frame = 0;
        }
        stopLabel?.();
        stopLabel = undefined;
        floating?.remove();
        floating = undefined;
        item?.removeAttribute('data-dragging');
        mark(undefined, undefined);
        const was = phase === 'dragging';
        dragging = undefined;
        target = undefined;
        if (was) {
          options.onEnd?.();
        }
      };

      const start = () => {
        const refused = options.canStart?.(key);
        if (refused !== undefined) {
          phase = 'cancelled';
          options.announce(
            options.messages().rearranging.cantMove({ what: options.label(key), reason: refused }),
            true,
          );
          return;
        }
        phase = 'dragging';
        try {
          source.setPointerCapture(id);
        } catch {
          // A pointer that is already gone ends the drag through its own events.
        }
        options.onStart?.(key);
        dragging = key;
        item?.setAttribute('data-dragging', '');
        // Inside the open modal dialog when there is one: a modal is drawn above everything else.
        const host = options.region()?.closest('dialog') ?? document.body;
        floating = document.createElement('div');
        floating.className = 'hielo-drag-label';
        floating.setAttribute('aria-hidden', 'true');
        // The label lives outside the region, so it takes the region's tokens with it: a themed,
        // dense or restyled region keeps its look while one of its items is dragged.
        const tokens = getComputedStyle(options.region() ?? source);
        const carried = LABEL_TOKENS.map((name) => `${name}:${tokens.getPropertyValue(name)}`);
        floating.style.cssText = [
          ...carried,
          'position:fixed',
          'pointer-events:none',
          'z-index:2147483647',
          'left:0',
          'top:0',
          'max-width:24rem',
          'padding:var(--hielo-space-1) var(--hielo-space-3)',
          'border:1px solid var(--hielo-color-border)',
          'border-radius:var(--hielo-radius-1)',
          'background:var(--hielo-color-surface-raised)',
          'color:var(--hielo-color-text)',
          'font:var(--hielo-font-size-2) var(--hielo-font-family)',
          'color-scheme:var(--hielo-color-scheme)',
          'box-shadow:0 2px 6px rgb(0 0 0 / 0.2)',
          `transform:translate(${lastX + 12}px, ${lastY + 12}px)`,
        ].join(';');
        const name = document.createElement('div');
        const why = document.createElement('div');
        why.style.cssText = 'color:var(--hielo-color-status-error)';
        why.hidden = true;
        floating.append(name, why);
        host.append(floating);
        stopLabel = $effect.root(() => {
          $effect(() => {
            // The refusal is asked again too: its reason may be worded by the catalogue.
            const refused = target === undefined ? undefined : options.refusal(target);
            showLabel(
              target === undefined || refused === undefined
                ? undefined
                : options.refused(target, refused),
            );
          });
        });
        options.announce(options.messages().rearranging.pickedUp({ what: options.label(key) }));
      };

      const swallow = (stray: Event) => {
        stray.preventDefault();
        stray.stopPropagation();
      };

      // Ends the whole gesture: every listener, capture and the visible drag. Idempotent.
      let ended = false;
      const end = () => {
        if (ended) {
          return;
        }
        ended = true;
        stop();
        window.removeEventListener('pointermove', move);
        window.removeEventListener('pointerup', up);
        window.removeEventListener('pointercancel', cancel);
        window.removeEventListener('keydown', escape, true);
        window.removeEventListener('contextmenu', menu, true);
        source.removeEventListener('lostpointercapture', lost);
        try {
          if (source.hasPointerCapture(id)) {
            source.releasePointerCapture(id);
          }
        } catch {
          // Capture already went with the pointer.
        }
        current = undefined;
      };

      // Drops on the target under the release point, if it is still allowed.
      const drop = () => {
        retarget();
        const chosen = target;
        const refused = chosen === undefined ? undefined : options.refusal(chosen);
        try {
          if (chosen !== undefined && refused === undefined) {
            options.onDrop(key, chosen);
          } else {
            announceCancelled();
          }
        } catch (error) {
          const messages = options.messages();
          options.announce(
            messages.rearranging.moveFailed({
              what: options.label(key),
              message:
                error instanceof Error && error.message !== ''
                  ? error.message
                  : messages.states.somethingWentWrong,
            }),
            true,
          );
        }
      };

      const move = (moved: PointerEvent) => {
        if (moved.pointerId !== id || phase === 'cancelled') {
          return;
        }
        lastX = moved.clientX;
        lastY = moved.clientY;
        if (phase === 'idle' && Math.hypot(lastX - startX, lastY - startY) >= THRESHOLD) {
          start();
        }
        if (phase === 'dragging') {
          moved.preventDefault();
          if (floating !== undefined) {
            floating.style.transform = `translate(${lastX + 12}px, ${lastY + 12}px)`;
          }
          retarget();
          if (frame === 0) {
            frame = requestAnimationFrame(scroll);
          }
        }
      };
      // The gesture that became a drag does not also click: the click that follows this
      // release is swallowed, in the same turn of the event loop as the release.
      const release = () => {
        if (phase !== 'idle') {
          window.addEventListener('click', swallow, { capture: true, once: true });
          setTimeout(() => window.removeEventListener('click', swallow, { capture: true }), 0);
        }
      };
      const up = (released: PointerEvent) => {
        if (released.pointerId !== id) {
          return;
        }
        lastX = released.clientX;
        lastY = released.clientY;
        try {
          if (phase === 'dragging') {
            drop();
          }
        } finally {
          release();
          end();
        }
      };
      const cancel = (released: PointerEvent) => {
        if (released.pointerId === id) {
          if (phase === 'dragging') {
            announceCancelled();
          }
          end();
        }
      };
      // Escape ends the drag at once; the pointer may still be down, so the gesture keeps
      // listening until it lifts, to swallow its click and menu.
      const escape = (pressed: KeyboardEvent) => {
        if (pressed.key === 'Escape' && phase === 'dragging') {
          pressed.preventDefault();
          pressed.stopPropagation();
          announceCancelled();
          stop();
          phase = 'cancelled';
        }
      };
      const menu = (opened: Event) => {
        if (phase !== 'idle') {
          opened.preventDefault();
        }
      };
      // Only the source losing capture ends the drag: on touch the browser first captures the
      // pointer to the pressed element (such as the grip's icon), and taking capture onto the
      // source makes that element report a loss that bubbles here.
      const lost = (event: PointerEvent) => {
        if (event.target === source && event.pointerId === id && phase === 'dragging') {
          announceCancelled();
          end();
        }
      };

      window.addEventListener('pointermove', move);
      window.addEventListener('pointerup', up);
      window.addEventListener('pointercancel', cancel);
      window.addEventListener('keydown', escape, true);
      window.addEventListener('contextmenu', menu, true);
      source.addEventListener('lostpointercapture', lost);
      current = { end };
    },
  };
}

/** The state of keyboard dragging in a list: nothing held, or the item held at `index`. */
export type KeyDrag = { readonly held: false } | { readonly held: true; readonly index: number };

/**
 * One key of keyboard dragging in a list of `count` items (Space or Enter picks up or drops,
 * Up and Down move the held item, Escape cancels), or `undefined` when the key is not one.
 */
export function keyboardDragStep(
  state: KeyDrag,
  key: string,
  index: number,
  count: number,
):
  | { readonly state: KeyDrag; readonly action: 'pickup' | 'drop' | 'cancel' }
  | { readonly state: KeyDrag; readonly action: 'move'; readonly from: number; readonly to: number }
  | undefined {
  if (!state.held) {
    return key === ' ' || key === 'Enter'
      ? { state: { held: true, index }, action: 'pickup' }
      : undefined;
  }
  switch (key) {
    case ' ':
    case 'Enter':
      return { state: { held: false }, action: 'drop' };
    case 'Escape':
      return { state: { held: false }, action: 'cancel' };
    case 'ArrowUp':
    case 'ArrowDown': {
      const to = Math.min(Math.max(state.index + (key === 'ArrowUp' ? -1 : 1), 0), count - 1);
      return to === state.index
        ? { state, action: 'move', from: state.index, to }
        : { state: { held: true, index: to }, action: 'move', from: state.index, to };
    }
    default:
      return undefined;
  }
}
