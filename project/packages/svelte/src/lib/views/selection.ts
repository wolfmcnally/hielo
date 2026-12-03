// Row and page selection over a collection controller, and what a disabled row is, shared by the
// table, the tree and the cards so their controls never disagree. Internal.
import type { ResourceId, ResourceRecord } from '@wolfmcnally/hielo-core';

import type { ResourceCollection } from '../state/collection.svelte.js';

type Disabling<T> = Pick<ResourceCollection<T>, 'isDisabled' | 'record'>;
type ReasonOf<T> = ((record: ResourceRecord<T>) => string | undefined) | undefined;

/**
 * A view's explanation of a disabled row. The controller's `isDisabled` alone decides which rows
 * are disabled; the view's reason function only explains them, so a reason for a row the
 * controller does not disable is never shown. `undefined` when the row is not disabled or the
 * view gives no reason.
 */
export function disabledReason<T>(
  collection: Disabling<T>,
  id: ResourceId,
  reasonOf: ReasonOf<T>,
): string | undefined {
  if (!collection.isDisabled(id)) {
    return undefined;
  }
  const record = collection.record(id);
  return record === undefined ? undefined : reasonOf?.(record);
}

/**
 * Why a disabled row refuses activation, editing, rearranging and its own actions: its
 * explanation, or `fallback` when the view gives none. `undefined` when it is not disabled.
 */
export function disabledRefusal<T>(
  collection: Disabling<T>,
  id: ResourceId,
  reasonOf: ReasonOf<T>,
  fallback: string,
): string | undefined {
  return collection.isDisabled(id)
    ? (disabledReason(collection, id, reasonOf) ?? fallback)
    : undefined;
}

/** A row's control activated: Shift extends a multiple selection, and a single one stays set. */
export function toggleSelection<T>(
  collection: ResourceCollection<T>,
  id: ResourceId,
  shift: boolean,
): void {
  const multiple = collection.policy.mode === 'multiple';
  const selected = collection.selection.selected.has(id);
  if (multiple && shift) {
    collection.selectRange(id);
  } else if (selected && multiple) {
    collection.deselect(id);
  } else if (!selected) {
    collection.select(id);
  }
}

/** The select-all-on-page control: its state over the page's current, selectable rows. */
export interface PageSelection {
  readonly selectable: number;
  readonly selected: number;
  readonly checked: boolean;
  readonly indeterminate: boolean;
  /** Selects the page, or deselects it when every selectable row is selected. */
  toggle(): void;
}

export function pageSelection<T>(collection: ResourceCollection<T>): PageSelection {
  let selectable = 0;
  let selected = 0;
  const chosen = collection.selection.selected;
  for (const row of collection.rows) {
    if (!row.stale && !collection.isDisabled(row.record.id)) {
      selectable += 1;
      if (chosen.has(row.record.id)) {
        selected += 1;
      }
    }
  }
  const all = selectable > 0 && selected === selectable;
  return {
    selectable,
    selected,
    checked: all,
    indeterminate: selected > 0 && !all,
    toggle: () => (all ? collection.deselectPage() : collection.selectPage()),
  };
}
