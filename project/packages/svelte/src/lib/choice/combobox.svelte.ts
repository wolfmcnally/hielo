// Shared combobox interaction helpers for `Picker` and `Autosuggest`: IME composition guards,
// panel focusout dismissal, and virtualized active-option reveal synchronization. Internal.
import { untrack } from 'svelte';

import type { ChoiceEntry } from './options.js';

/** True while an IME owns the keystroke or the user holds Ctrl/Meta. */
export function isImeOrShortcutKey(event: KeyboardEvent, composing = false): boolean {
  return composing || event.isComposing || event.keyCode === 229 || event.ctrlKey || event.metaKey;
}

/** True while an input event belongs to an in-progress IME composition. */
export function isComposingInput(event: Event, composing: boolean): boolean {
  return composing || (event instanceof InputEvent && event.isComposing);
}

/** True when focus moved outside both the combobox trigger and its popup panel. */
export function focusLeftCombobox(
  event: FocusEvent,
  trigger: HTMLElement | undefined,
  panelId: string,
): boolean {
  const next = event.relatedTarget as Node | null;
  const panel = trigger?.ownerDocument.getElementById(panelId);
  return next !== trigger && !panel?.contains(next);
}

export interface VirtualRevealOptions {
  readonly enabled: () => boolean;
  readonly open: () => boolean;
  readonly activeIndex: () => number;
  readonly entries: () => readonly ChoiceEntry[];
  readonly revealListbox: (index: number) => void;
  readonly revealDropdown: () => void;
  /** Always reveal the dropdown after listbox reveal (used when entries shift row offsets). */
  readonly alwaysRevealDropdown?: boolean;
}

/**
 * Keeps a virtualized combobox list and its dropdown scrollport synced to the active option,
 * including when changing group headings moves the active row without changing its option index.
 */
export function syncVirtualReveal(options: VirtualRevealOptions): void {
  let lastReveal: { entries: readonly ChoiceEntry[]; index: number } | undefined;
  $effect(() => {
    const index = options.activeIndex();
    if (!options.enabled() || !options.open() || index < 0) {
      lastReveal = undefined;
      return;
    }
    const entries = options.entries();
    const sameIndexRefresh = lastReveal?.index === index && lastReveal.entries !== entries;
    lastReveal = { entries, index };
    untrack(() => {
      options.revealListbox(index);
      if (options.alwaysRevealDropdown || sameIndexRefresh) {
        options.revealDropdown();
      }
    });
  });
}
