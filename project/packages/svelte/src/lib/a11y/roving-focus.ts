// Roving tabindex for composites: exactly one item is in the tab order, and
// arrow keys, Home, End and typed characters move focus between items (ADR-006).
import { createTypeahead, nextRovingIndex } from '@wolfmcnally/hielo-core';
import type { Attachment } from 'svelte/attachments';

type ItemKey = HTMLElement | string | number;

export type ArrowTarget = (
  key: 'ArrowLeft' | 'ArrowRight' | 'ArrowUp' | 'ArrowDown',
  items: readonly HTMLElement[],
  index: number,
) => number | undefined;

export interface RovingFocusOptions {
  /** Selects the composite's items inside the attached container, in order. */
  selector: string;
  orientation?: 'vertical' | 'horizontal';
  wrap?: boolean;
  /** Pass over `aria-disabled="true"` items instead of focusing them. */
  skipDisabled?: boolean;
  /** Move to the next item whose text starts with the typed characters. */
  typeahead?: boolean;
  /** Text matched by typeahead. Defaults to each item's DOM text. */
  getTypeaheadText?: (item: HTMLElement) => string;
  /** In a horizontal composite laid out right to left, Left Arrow moves forward and Right back. */
  followTextDirection?: boolean;
  /** Preserve the tab stop by key and recover focus after a focused item is moved or removed. */
  getItemKey?: (item: HTMLElement) => ItemKey;
  /** Selects the index for an unmodified arrow, or returns undefined at an edge. */
  getArrowTarget?: ArrowTarget | undefined;
}

export interface EdgeOptions {
  /** Pass over disabled items for this move only, for example when a menu opens. */
  skipDisabled?: boolean;
}

export interface RovingFocus {
  attach: Attachment<HTMLElement>;
  /** Focuses the first eligible item; returns whether any item received focus. */
  focusFirst(options?: EdgeOptions): boolean;
  focusLast(options?: EdgeOptions): boolean;
}

const typeaheadTimeoutMs = 500;
const typingIn = new WeakMap<RovingFocus, () => boolean>();
const mirrorKeys: Record<string, string> = { ArrowLeft: 'ArrowRight', ArrowRight: 'ArrowLeft' };
const disabled = (item: HTMLElement) => item.getAttribute('aria-disabled') === 'true';

export function createRovingFocus(options: RovingFocusOptions): RovingFocus {
  const {
    selector,
    orientation = 'vertical',
    wrap = true,
    skipDisabled = false,
    followTextDirection = false,
    getItemKey,
    getTypeaheadText,
  } = options;
  // When a character last reached the typeahead: one reading of the clock, which the matcher and
  // `isTyping` both use, so they agree on when the prefix ends.
  let typedAt = -Infinity;
  const typeahead = options.typeahead
    ? createTypeahead({ timeoutMs: typeaheadTimeoutMs, now: () => typedAt })
    : undefined;
  let container: HTMLElement | undefined;
  let lastStop: { keys: ItemKey[]; index: number } | undefined;
  let focusedItem: HTMLElement | undefined;

  const items = () => (container ? [...container.querySelectorAll<HTMLElement>(selector)] : []);
  const itemKeys = (list: HTMLElement[]) => getItemKey && list.map(getItemKey);
  const setTabStop = (list: HTMLElement[], index: number, keys = itemKeys(list)) => {
    list.forEach((item, i) => {
      const value = i === index ? '0' : '-1';
      if (item.getAttribute('tabindex') !== value) {
        item.setAttribute('tabindex', value);
      }
    });
    if (keys !== undefined) {
      lastStop = { keys, index };
    }
  };
  const activate = (list: HTMLElement[], index: number | undefined) => {
    if (index === undefined) {
      return false;
    }
    setTabStop(list, index);
    list[index]!.focus();
    return true;
  };
  const edge = (key: 'Home' | 'End', edgeOptions: EdgeOptions = {}) => {
    const list = items();
    return activate(
      list,
      nextRovingIndex({
        key,
        index: -1,
        count: list.length,
        orientation,
        wrap,
        skipDisabled: edgeOptions.skipDisabled ?? skipDisabled,
        isDisabled: (i) => disabled(list[i]!),
      }),
    );
  };

  const onkeydown = (event: KeyboardEvent) => {
    if (event.altKey || event.ctrlKey || event.metaKey) {
      return;
    }
    const list = items();
    const index = list.indexOf(event.target as HTMLElement);
    if (index < 0) {
      return;
    }
    if (options.getArrowTarget !== undefined) {
      switch (event.key) {
        case 'ArrowLeft':
        case 'ArrowRight':
        case 'ArrowUp':
        case 'ArrowDown':
          if (!event.defaultPrevented && !event.shiftKey) {
            event.preventDefault();
            activate(list, options.getArrowTarget(event.key, list, index));
          }
          return;
      }
    }
    const isDisabled = (i: number) => disabled(list[i]!);
    // The direction is read on each Left or Right press, so a later change of `dir` is honoured.
    const mirror =
      followTextDirection && orientation === 'horizontal' ? mirrorKeys[event.key] : undefined;
    const key = mirror && getComputedStyle(container!).direction === 'rtl' ? mirror : event.key;
    let next = nextRovingIndex({
      key,
      index,
      count: list.length,
      orientation,
      wrap,
      skipDisabled,
      isDisabled,
    });
    if (next === undefined && typeahead && event.key.length === 1 && event.key !== ' ') {
      typedAt = Date.now();
      next = typeahead.match(
        event.key,
        list.map((item) => getTypeaheadText?.(item) ?? item.textContent ?? ''),
        index,
        skipDisabled ? isDisabled : undefined,
      );
      if (next === undefined) {
        return;
      }
    }
    if (next === undefined) {
      return;
    }
    event.preventDefault();
    activate(list, next);
  };

  const onfocusin = (event: FocusEvent) => {
    const list = items();
    const index = list.indexOf(event.target as HTMLElement);
    if (index >= 0) {
      if (getItemKey !== undefined) {
        focusedItem = list[index];
      }
      setTabStop(list, index);
    }
  };

  const activeElement = () => {
    const root = container?.getRootNode();
    return (
      (root instanceof ShadowRoot ? root.activeElement : null) ??
      container?.ownerDocument.activeElement ??
      null
    );
  };
  const clearFocus = () => {
    focusedItem = undefined;
  };
  const onfocusout = (event: FocusEvent) => {
    const from = focusedItem;
    if (from === undefined || event.target !== from) {
      return;
    }
    if (event.relatedTarget !== null) {
      clearFocus();
      return;
    }
    // A DOM move can blur before its mutation record is queued. Let the observer process
    // that record before forgetting a blur with no focus destination.
    queueMicrotask(() => {
      queueMicrotask(() => {
        if (focusedItem === from && activeElement() !== from) {
          clearFocus();
        }
      });
    });
  };

  // Exactly one eligible item is a tab stop. With keys, prefer live focus, the previous key,
  // and then the closest survivor in the old order (the successor wins a tie).
  const normalize = (records: MutationRecord[] = []) => {
    const list = items();
    if (list.length === 0) {
      lastStop = undefined;
      clearFocus();
      return;
    }
    const eligible = (item: HTMLElement) => !(skipDisabled && disabled(item));
    const keys = itemKeys(list);
    let active = -1;
    let restore = false;
    if (keys !== undefined) {
      const focused = activeElement();
      const document = container?.ownerDocument;
      const previousFocus = focusedItem;
      const removed =
        previousFocus !== undefined &&
        (!container?.contains(previousFocus) ||
          records.some((record) =>
            Array.from(record.removedNodes).some((node) => node.contains(previousFocus)),
          ));
      if (removed) {
        clearFocus();
        restore = (focused === null || focused === document?.body) && document?.hasFocus() === true;
      }
      active = list.findIndex((item) => item === focused && eligible(item));
      if (active >= 0) {
        focusedItem = list[active];
      } else if (lastStop !== undefined) {
        const prior = lastStop;
        const eligibleIndices = new Map<ItemKey, number>();
        keys.forEach((key, index) => {
          if (eligible(list[index]!)) {
            eligibleIndices.set(key, index);
          }
        });
        const findKey = (index: number) => {
          const key = prior.keys[index];
          return key === undefined ? -1 : (eligibleIndices.get(key) ?? -1);
        };
        active = findKey(prior.index);
        if (active < 0 && records.some((record) => record.type === 'childList')) {
          for (let offset = 1; offset < prior.keys.length && active < 0; offset += 1) {
            active = findKey(prior.index + offset);
            if (active < 0) {
              active = findKey(prior.index - offset);
            }
          }
          if (active < 0) {
            active = list.findIndex(eligible);
          }
        }
      }
    }
    if (active < 0) {
      active = list.findIndex((item) => item.getAttribute('tabindex') === '0' && eligible(item));
    }
    if (active < 0) {
      active = Math.max(0, list.findIndex(eligible));
    }
    setTabStop(list, active, keys);
    if (restore) {
      list[active]!.focus();
    }
  };

  const roving: RovingFocus = {
    attach(element) {
      container = element;
      normalize();
      // Items added or removed later (a reactive list) keep a single tab stop.
      const observer = new MutationObserver(normalize);
      observer.observe(element, {
        childList: true,
        subtree: true,
        attributeFilter: ['aria-disabled', 'disabled', 'hidden', 'inert'],
      });
      element.addEventListener('keydown', onkeydown);
      element.addEventListener('focusin', onfocusin);
      if (getItemKey !== undefined) {
        // A later focus anywhere, including a popup, supersedes recovery. The toolbar's
        // bubbling focusin handler records the new owner when the destination is an item.
        element.ownerDocument.addEventListener('focusin', clearFocus, true);
        element.addEventListener('focusout', onfocusout);
      }
      return () => {
        observer.disconnect();
        element.removeEventListener('keydown', onkeydown);
        element.removeEventListener('focusin', onfocusin);
        if (getItemKey !== undefined) {
          element.ownerDocument.removeEventListener('focusin', clearFocus, true);
          element.removeEventListener('focusout', onfocusout);
        }
        if (container === element) {
          container = undefined;
          lastStop = undefined;
          clearFocus();
        }
      };
    },
    focusFirst: (edgeOptions) => edge('Home', edgeOptions),
    focusLast: (edgeOptions) => edge('End', edgeOptions),
  };
  typingIn.set(roving, () => Date.now() - typedAt <= typeaheadTimeoutMs);
  return roving;
}

/**
 * Whether a typeahead prefix is still being typed in `roving`, so its next character extends
 * it. Internal to the package: not exported from its entry point.
 */
export function isTyping(roving: RovingFocus): boolean {
  return typingIn.get(roving)?.() ?? false;
}
