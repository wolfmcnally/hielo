// What a tree and a hierarchical table display, in order: the resource rows and, for remote
// data, one state entry under each open parent whose children are loading, failed, continue on
// a further page, or turned out empty. Both views render from this, so they agree.
import { hierarchyPositions } from '@wolfmcnally/hielo-core';
import type { HierarchyPosition, PositionOptions, ResourceId } from '@wolfmcnally/hielo-core';

import type { CollectionRow, ResourceCollection } from '../state/collection.svelte.js';

export type ChildState = 'loading' | 'error' | 'more' | 'empty';

export type DisplayEntry<T> =
  | {
      readonly kind: 'resource';
      /** `r:<resource id>`; the resource's own id is `row.record.id`. */
      readonly key: string;
      readonly row: CollectionRow<T>;
      readonly position: HierarchyPosition;
    }
  | {
      readonly kind: ChildState;
      /** `s:<kind>:<parent id>`, disjoint from every resource entry's key. */
      readonly key: string;
      readonly parent: CollectionRow<T>;
      readonly depth: number;
      readonly error?: unknown;
      readonly position: HierarchyPosition;
    };

function childState<T>(row: CollectionRow<T>): ChildState | undefined {
  const target = row.children;
  if (target === undefined || target.status === 'idle' || target.status === 'loading') {
    return 'loading';
  }
  if (target.status === 'error') {
    return 'error';
  }
  if (target.nextCursor !== undefined) {
    return 'more';
  }
  return target.items.length === 0 ? 'empty' : undefined;
}

type Draft<T> =
  | { readonly kind: 'resource'; readonly row: CollectionRow<T> }
  | { readonly kind: ChildState; readonly parent: CollectionRow<T>; readonly depth: number };

/**
 * The displayed entries. A state entry follows the last displayed descendant of its parent;
 * where several open parents end together, the deepest closes first. Local data is complete,
 * so it has no state entries. Every entry gets its position; a state entry other than `empty`
 * is a peer that leaves its group's size unknown.
 */
export function displayEntries<T>(
  rows: readonly CollectionRow<T>[],
  kind: 'local' | 'remote',
  options: PositionOptions = {},
): DisplayEntry<T>[] {
  const drafts: Draft<T>[] = [];
  const open: CollectionRow<T>[] = [];
  const close = (depth: number) => {
    while (open.length > 0 && open[open.length - 1]!.depth >= depth) {
      const parent = open.pop()!;
      const state = childState(parent);
      if (state !== undefined) {
        drafts.push({ kind: state, parent, depth: parent.depth + 1 });
      }
    }
  };
  for (const row of rows) {
    close(row.depth);
    drafts.push({ kind: 'resource', row });
    if (kind === 'remote' && row.expanded) {
      open.push(row);
    }
  }
  close(0);
  const positions = hierarchyPositions(
    drafts.map((draft) =>
      draft.kind === 'resource'
        ? { depth: draft.row.depth }
        : { depth: draft.depth, continuation: draft.kind !== 'empty' },
    ),
    options,
  );
  return drafts.map((draft, index) => {
    const position = positions[index]!;
    if (draft.kind === 'resource') {
      return { kind: 'resource', key: `r:${draft.row.record.id}`, row: draft.row, position };
    }
    const error = draft.kind === 'error' ? draft.parent.children?.error : undefined;
    return {
      kind: draft.kind,
      key: `s:${draft.kind}:${draft.parent.record.id}`,
      parent: draft.parent,
      depth: draft.depth,
      ...(error === undefined ? {} : { error }),
      position,
    };
  });
}

/**
 * Where a view's displayed roots sit among all roots. Local data knows its page and its root
 * count. A remote source's counts do not say how many roots match, so the total is known only
 * when the shown page is the only page; an offset page is placed after the earlier pages, a
 * cursor page counts from its own first root, and stale rows (an outstanding page change)
 * claim no total.
 */
export function rootPositions(
  collection: Pick<
    ResourceCollection<unknown>,
    'kind' | 'query' | 'pageIndex' | 'counts' | 'canNextPage' | 'canPreviousPage' | 'stale'
  >,
): PositionOptions {
  const page = collection.query.page;
  const offset =
    page?.kind === 'offset' && collection.pageIndex !== undefined
      ? (collection.pageIndex - 1) * page.size
      : 0;
  if (collection.kind === 'local') {
    return {
      rootOffset: offset,
      ...(collection.counts.rootCount === undefined
        ? {}
        : { rootTotal: collection.counts.rootCount }),
    };
  }
  const only = !collection.canNextPage && !collection.canPreviousPage && !collection.stale;
  return only
    ? { rootOffset: 0 }
    : { rootOffset: collection.stale ? 0 : offset, rootTotal: 'unknown' };
}

/** What a child load's settlement says: `n items loaded`, or a failure. */
export type ChildNotice =
  | { readonly kind: 'loaded'; readonly row: CollectionRow<unknown>; readonly count: number }
  | { readonly kind: 'failed'; readonly row: CollectionRow<unknown> };

/**
 * Turns successive rows into one notice per settled child load. A cancelled load restores
 * the parent's earlier page, which is not a new result, so it gives no notice; a load counts
 * as settled only when it brought new items or a new error.
 */
export function createChildNotices(): (rows: readonly CollectionRow<unknown>[]) => ChildNotice[] {
  const seen = new Map<ResourceId, { status: string; items: unknown; error: unknown }>();
  return (rows) => {
    const notices: ChildNotice[] = [];
    for (const row of rows) {
      const target = row.children;
      if (target === undefined) {
        continue;
      }
      const before = seen.get(row.record.id);
      seen.set(row.record.id, { status: target.status, items: target.items, error: target.error });
      if (before?.status !== 'loading') {
        continue;
      }
      if (target.status === 'loaded' && target.items !== before.items) {
        notices.push({ kind: 'loaded', row, count: target.items.length });
      } else if (target.status === 'error' && target.error !== before.error) {
        notices.push({ kind: 'failed', row });
      }
    }
    return notices;
  };
}
