// Pure pagination, open-ended offset frontier, and expansion-node builders for
// `createResourceCollection`. Internal.
import {
  FIRST_CURSOR_PAGE,
  queriesEqual,
  scopesEqual,
  type CollectionQuery,
  type CoordinatorState,
  type CursorPages,
  type ExpansionNode,
  type ResourceId,
  type ResourceRecord,
  type ResourceSource,
} from '@wolfmcnally/hielo-core';

import type { LocalData, PageFrontier } from './collection.svelte.js';

export const NO_FRONTIER: PageFrontier = { confirmed: 0, exhausted: false };

export type TrackedFrontier = PageFrontier & { readonly listing: CollectionQuery };

/** Whether two queries address the same offset listing (same scope and page size). */
export function sameListing(a: CollectionQuery, b: CollectionQuery): boolean {
  return (
    a.page?.kind === 'offset' &&
    b.page?.kind === 'offset' &&
    a.page.size === b.page.size &&
    scopesEqual(a, b)
  );
}

export function cursorStart(query: CollectionQuery): CursorPages {
  return query.page?.kind === 'cursor'
    ? { cursors: [query.page.cursor], index: 0 }
    : FIRST_CURSOR_PAGE;
}

/** The cursor history that holds once `next` is applied after `previous`. */
export function reconcileCursorHistory(
  history: CursorPages,
  pending: { readonly query: CollectionQuery; readonly pages: CursorPages } | undefined,
  previous: CollectionQuery | undefined,
  next: CollectionQuery,
): CursorPages {
  const page = next.page;
  if (page?.kind !== 'cursor') {
    return FIRST_CURSOR_PAGE;
  }
  if (pending !== undefined && queriesEqual(pending.query, next)) {
    return pending.pages;
  }
  if (
    previous === undefined ||
    !scopesEqual(previous, next) ||
    previous.page?.kind !== 'cursor' ||
    previous.page.size !== page.size
  ) {
    return cursorStart(next);
  }
  const known = history.cursors.indexOf(page.cursor);
  return known >= 0 ? { cursors: history.cursors, index: known } : cursorStart(next);
}

/** Advances the open-ended offset frontier from an accepted offset root reply. */
export function advanceOffsetFrontier(
  current: TrackedFrontier | undefined,
  query: CollectionQuery,
  itemCount: number,
): TrackedFrontier | undefined {
  const page = query.page;
  if (page?.kind !== 'offset') {
    return current;
  }
  const at = page.index;
  let { confirmed, exhausted } =
    current !== undefined && sameListing(current.listing, query) ? current : NO_FRONTIER;
  if (itemCount >= page.size) {
    // A full page beyond a known end reopens it.
    exhausted &&= at <= confirmed;
    confirmed = Math.max(confirmed, at);
  } else if (itemCount > 0 || at === 1) {
    // A short page, or an empty first page, is the exact last page.
    confirmed = at;
    exhausted = true;
  } else if (at === confirmed + 1) {
    exhausted = true;
  } else if (at <= confirmed) {
    // The listing shrank: keep the pages still supported, without inventing an end.
    confirmed = at - 1;
    exhausted = false;
  }
  return { listing: query, confirmed, exhausted };
}

/**
 * The tree as the expansion planner sees it: every local record with its children, or every
 * remote record the controller holds with its children's load state.
 */
export function buildExpansionNodes<T>(
  local: LocalData<T> | undefined,
  snapshot: CoordinatorState<T> | undefined,
  source: ResourceSource<T> | undefined,
  loadedRecords: () => ResourceRecord<T>[],
): ExpansionNode[] {
  if (local !== undefined) {
    const records = local.records();
    const children: Record<ResourceId, ResourceId[] | undefined> = Object.create(null);
    for (const record of records) {
      if (record.parentId !== undefined) {
        (children[record.parentId] ??= []).push(record.id);
      }
    }
    return records.map((record) => {
      const own = children[record.id];
      return { id: record.id, children: own, needsLoad: false, expandable: own !== undefined };
    });
  }
  if (snapshot === undefined || source?.loadChildren === undefined) {
    return [];
  }
  return loadedRecords().map((record) => {
    const target = snapshot.children.get(record.id);
    // A listing starts when there is none yet, or the last one is out of date and not
    // already running; one in flight shows its loading row without starting another.
    const needsLoad =
      target === undefined ||
      target.status === 'idle' ||
      (target.stale === true && target.status !== 'loading');
    // The state row the display shows under the open node (hierarchy/display.ts): loading,
    // failed, a further page, or empty.
    const stateRows =
      needsLoad ||
      target.status === 'loading' ||
      target.status === 'error' ||
      target.nextCursor !== undefined ||
      target.items.length === 0
        ? 1
        : 0;
    return {
      id: record.id,
      children: target?.items.map((item) => item.id),
      needsLoad: needsLoad && record.hasChildren !== false,
      expandable: record.hasChildren !== false,
      stateRows,
    };
  });
}
