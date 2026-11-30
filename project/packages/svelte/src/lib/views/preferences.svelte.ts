// A collection view's preferences, shared by the table and the cards: owned by the view or
// controlled by the consumer, and reported whole when the query's sort or page size changes.
// Call both while a component initializes. Internal.
import type { CollectionPreferences } from '@wolfmcnally/hielo-core';
import { untrack } from 'svelte';

import type { Owned, ResourceCollection } from '../state/collection.svelte.js';

export interface ViewPreferences {
  /** The effective preferences. */
  readonly current: CollectionPreferences | undefined;
  /**
   * The latest of the effective preferences and the view's own proposals: a report of a sort or
   * page size change carries the columns and appearance settings just proposed, even before a
   * controlling owner has applied them.
   */
  readonly latest: CollectionPreferences | undefined;
  /** Proposes preferences to their owner and reports them. */
  propose(next: CollectionPreferences): void;
}

/** `owned` is read once; `onChange` is read on each report. */
export function ownPreferences(
  owned: Owned<CollectionPreferences | undefined> | undefined,
  onChange: () => ((preferences: CollectionPreferences) => void) | undefined,
): ViewPreferences {
  let own = $state.raw(owned !== undefined && 'initial' in owned ? owned.initial : undefined);
  const current = $derived(owned !== undefined && 'value' in owned ? owned.value() : own);
  let latest = untrack(() => current);
  $effect(() => {
    const effective = current;
    untrack(() => {
      latest = effective;
    });
  });
  return {
    get current() {
      return current;
    },
    get latest() {
      return latest;
    },
    propose(next) {
      latest = next;
      if (owned === undefined || !('value' in owned)) {
        own = next;
      }
      untrack(() => onChange()?.(next));
    },
  };
}

/**
 * Reports the preferences whenever the query's sort or page size changes, and returns the
 * current snapshot: columns and appearance settings from the preferences (every column shown
 * at its declared width when they name none), page size and sort from the query, which owns them.
 */
export function reportPreferences<T>(
  preferences: ViewPreferences,
  collection: ResourceCollection<T>,
  columns: () => readonly { readonly id: string; readonly width?: number | undefined }[],
  onChange: () => ((preferences: CollectionPreferences) => void) | undefined,
): (overrides?: Partial<CollectionPreferences>) => CollectionPreferences {
  function snapshot(overrides: Partial<CollectionPreferences> = {}): CollectionPreferences {
    const query = collection.query;
    const base = preferences.latest;
    const listed =
      base?.columns ??
      columns().map((column) => ({
        id: column.id,
        visible: true,
        ...(column.width === undefined ? {} : { width: column.width }),
      }));
    return {
      version: 1,
      ...(base?.density === undefined ? {} : { density: base.density }),
      ...(base?.wrapLines === undefined ? {} : { wrapLines: base.wrapLines }),
      ...(base?.stripedRows === undefined ? {} : { stripedRows: base.stripedRows }),
      ...(base?.stickyColumns === undefined ? {} : { stickyColumns: base.stickyColumns }),
      ...(query.page === undefined ? {} : { pageSize: query.page.size }),
      ...(query.sort === undefined ? {} : { sort: query.sort }),
      columns: listed,
      ...overrides,
    };
  }

  let reported = untrack(() =>
    JSON.stringify([collection.query.sort, collection.query.page?.size]),
  );
  $effect(() => {
    const key = JSON.stringify([collection.query.sort, collection.query.page?.size]);
    untrack(() => {
      if (key !== reported) {
        reported = key;
        onChange()?.(snapshot());
      }
    });
  });
  return snapshot;
}
