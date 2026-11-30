import type { ResourceRecord, TargetState } from '@wolfmcnally/hielo-core';
import { describe, expect, it } from 'vitest';

import { createChildNotices, displayEntries, rootPositions } from '../src/lib/hierarchy/display';
import type { CollectionRow } from '../src/lib/state/collection.svelte';

type Value = null;
const target = (overrides: Partial<TargetState<Value>>): TargetState<Value> => ({
  status: 'loaded',
  items: [],
  stale: false,
  dropped: [],
  ...overrides,
});
const rec = (id: string): ResourceRecord<Value> => ({ id, value: null });
function row(
  id: string,
  depth: number,
  expanded: boolean,
  children?: TargetState<Value>,
): CollectionRow<Value> {
  return {
    record: rec(id),
    depth,
    context: false,
    expandable: true,
    expanded,
    stale: false,
    ...(children === undefined ? {} : { children }),
  };
}
const shape = (rows: CollectionRow<Value>[]) =>
  displayEntries(rows, 'remote').map((entry) => [
    entry.key,
    entry.position.level,
    entry.position.positionInSet,
    entry.position.setSize,
  ]);

describe('display entries', () => {
  it('places each state after the last displayed descendant, deepest first', () => {
    const more = target({ items: [rec('a1')], nextCursor: 'next' });
    expect(
      shape([
        row('a', 0, true, more),
        row('a1', 1, true, target({ status: 'error', items: [rec('x')] })),
        row('x', 2, false),
        row('b', 0, true),
      ]),
    ).toEqual([
      ['r:a', 1, 1, 2],
      ['r:a1', 2, 1, -1],
      ['r:x', 3, 1, -1],
      ['s:error:a1', 3, 2, -1],
      ['s:more:a', 2, 2, -1],
      ['r:b', 1, 2, 2],
      ['s:loading:b', 2, 1, -1],
    ]);
  });

  it('reports an empty listing, a continuation with no items, and nothing for a collapsed parent', () => {
    expect(
      shape([
        row('a', 0, true, target({})),
        row('b', 0, true, target({ nextCursor: 'next' })),
        row('c', 0, false, target({ status: 'error' })),
      ]),
    ).toEqual([
      ['r:a', 1, 1, 3],
      ['s:empty:a', 2, 1, 1],
      ['r:b', 1, 2, 3],
      ['s:more:b', 2, 1, -1],
      ['r:c', 1, 3, 3],
    ]);
  });

  it('has no state entries for complete local data', () => {
    const rows = [row('a', 0, true), row('a1', 1, false)];
    expect(displayEntries(rows, 'local').map((entry) => entry.kind)).toEqual([
      'resource',
      'resource',
    ]);
  });

  it('keeps a resource whose id looks like a state key apart from the state entry', () => {
    const keys = displayEntries([row('a', 0, true), row('s:loading:a', 0, false)], 'remote').map(
      (entry) => entry.key,
    );
    expect(keys).toEqual(['r:a', 's:loading:a', 'r:s:loading:a']);
    expect(new Set(keys).size).toBe(keys.length);
  });
});

describe('root positions', () => {
  const view = (overrides: Partial<Parameters<typeof rootPositions>[0]>) =>
    rootPositions({
      kind: 'remote',
      query: {},
      pageIndex: undefined,
      counts: {},
      canNextPage: false,
      canPreviousPage: false,
      stale: false,
      ...overrides,
    });

  it('places local roots after earlier pages, out of the root count', () => {
    expect(
      view({
        kind: 'local',
        query: { page: { kind: 'offset', index: 2, size: 10 } },
        pageIndex: 2,
        counts: { rootCount: 14, totalCount: 40 },
      }),
    ).toEqual({ rootOffset: 10, rootTotal: 14 });
  });

  it('claims no remote total unless the shown page is the only one', () => {
    expect(view({ counts: { totalCount: 100, matchingCount: 2 } })).toEqual({ rootOffset: 0 });
    expect(view({ canPreviousPage: true })).toEqual({ rootOffset: 0, rootTotal: 'unknown' });
    expect(
      view({
        query: { page: { kind: 'offset', index: 3, size: 5 } },
        pageIndex: 3,
        canNextPage: true,
        counts: { totalCount: 100 },
      }),
    ).toEqual({ rootOffset: 10, rootTotal: 'unknown' });
    expect(view({ stale: true })).toEqual({ rootOffset: 0, rootTotal: 'unknown' });
  });
});

describe('child notices', () => {
  it('reports a settled load once and nothing when a load is cancelled', () => {
    const notices = createChildNotices();
    const first = target({ items: [rec('a1')] });
    expect(notices([row('a', 0, true, target({ status: 'loading' }))])).toEqual([]);
    expect(notices([row('a', 0, true, first)]).map((n) => [n.kind, n.row.record.id])).toEqual([
      ['loaded', 'a'],
    ]);
    // A continuation starts, then a collapse cancels it: the earlier page is restored.
    expect(notices([row('a', 0, true, { ...first, status: 'loading' })])).toEqual([]);
    expect(notices([row('a', 0, true, first)])).toEqual([]);
    const failed = target({ status: 'error', error: new Error('down') });
    expect(notices([row('b', 0, true, target({ status: 'loading' }))])).toEqual([]);
    expect(notices([row('b', 0, true, failed)]).map((n) => n.kind)).toEqual(['failed']);
  });
});
