import type {
  AbortSignalLike,
  CollectionPage,
  CollectionQuery,
  FilterAccess,
  GroupSelectionPreview,
  GroupSelectionPreviewRequest,
  ResourceId,
  ResourceRecord,
  SelectionState,
  SourceCapabilities,
} from '@wolfmcnally/hielo-core';
import { flushSync } from 'svelte';
import { SvelteSet } from 'svelte/reactivity';
import { afterEach, describe, expect, it } from 'vitest';

import {
  ALL_CAPABILITIES,
  createControllableSource,
  createTestAbortHandle,
  drain,
} from '../../core/test/controllable-source';
import { createResourceCollection } from '../src/lib/state/index';
import type { RemoteGroupSelection, ResourceCollectionOptions } from '../src/lib/state/index';

type Value = { readonly name: string };
const rec = (id: string, parentId?: string, hasChildren?: boolean): ResourceRecord<Value> => ({
  id,
  value: { name: id },
  ...(parentId === undefined ? {} : { parentId }),
  ...(hasChildren === undefined ? {} : { hasChildren }),
});
const page = (...items: ResourceRecord<Value>[]): CollectionPage<Value> => ({ items });
const rowIds = (collection: { rows: readonly { record: { id: string } }[] }) =>
  collection.rows.map((row) => row.record.id);
const multiple = { mode: 'multiple' as const };

const cleanups: (() => void)[] = [];
afterEach(() => {
  while (cleanups.length > 0) {
    cleanups.pop()!();
  }
});

function remote(
  options: Partial<ResourceCollectionOptions<Value>> = {},
  capabilities: SourceCapabilities = ALL_CAPABILITIES,
  sourceOptions: { children?: boolean } = {},
) {
  const { source, calls, open } = createControllableSource<Value>(capabilities, sourceOptions);
  const collection = createResourceCollection<Value>({
    ...options,
    source,
    createAbortHandle: createTestAbortHandle,
  } as ResourceCollectionOptions<Value>);
  return { collection, calls, open };
}

function connected(...args: Parameters<typeof remote>) {
  const context = remote(...args);
  const disconnect = context.collection.connect();
  cleanups.push(disconnect);
  flushSync();
  return { ...context, disconnect };
}

async function settle() {
  await drain();
  flushSync();
}

describe('collection controller: remote data', () => {
  it('starts nothing until connected, then loads the roots once', async () => {
    const { collection, calls } = remote({ selection: multiple });
    collection.reload();
    collection.retry();
    collection.invalidate();
    expect(calls.length).toBe(0);
    cleanups.push(collection.connect());
    flushSync();
    expect(calls.length).toBe(1);
    calls[0]!.resolve(page(rec('a'), rec('b')));
    await settle();
    expect([collection.status, rowIds(collection)]).toEqual(['loaded', ['a', 'b']]);
  });

  it('shows only the last of rapid filter changes and cancels the rest', async () => {
    const { collection, calls } = connected();
    for (const text of ['r', 're', 'rep', 'repo']) {
      collection.setQuery({ text });
    }
    flushSync();
    for (const call of [...calls].reverse()) {
      call.resolve(page(rec(`for-${call.query.text ?? ''}`)));
    }
    await settle();
    expect(rowIds(collection)).toEqual(['for-repo']);
    expect(calls.filter((call) => call.signal.aborted).length).toBe(calls.length - 1);
  });

  it('expands two parents concurrently and places each one’s children under it', async () => {
    const { collection, calls } = connected();
    calls[0]!.resolve(page(rec('a'), rec('b')));
    await settle();
    collection.expand('a');
    collection.expand('b');
    flushSync();
    expect(calls.map((call) => call.target)).toEqual([null, 'a', 'b']);
    calls[2]!.resolve(page(rec('b1', 'b')));
    await settle();
    expect(collection.rows.find((row) => row.record.id === 'a')!.children?.status).toBe('loading');
    calls[1]!.resolve(page(rec('a1', 'a')));
    await settle();
    expect(rowIds(collection)).toEqual(['a', 'a1', 'b', 'b1']);
  });

  it('keeps the last rows on a failed reload and recovers on retry', async () => {
    const { collection, calls } = connected();
    calls[0]!.resolve(page(rec('a')));
    await settle();
    collection.reload();
    calls[1]!.reject(new Error('down'));
    await settle();
    expect([collection.status, collection.error, rowIds(collection)]).toEqual([
      'error',
      new Error('down'),
      ['a'],
    ]);
    collection.retry();
    calls[2]!.resolve(page(rec('b')));
    await settle();
    expect([collection.status, rowIds(collection)]).toEqual(['loaded', ['b']]);
  });

  it('isolates a failed child to its own node', async () => {
    const { collection, calls } = connected();
    calls[0]!.resolve(page(rec('a'), rec('b')));
    await settle();
    collection.expand('a');
    collection.expand('b');
    flushSync();
    calls[1]!.reject(new Error('a down'));
    calls[2]!.resolve(page(rec('b1', 'b')));
    await settle();
    const row = (id: string) => collection.rows.find((candidate) => candidate.record.id === id)!;
    expect([row('a').children?.status, row('b').children?.status, collection.status]).toEqual([
      'error',
      'loaded',
      'loaded',
    ]);
  });

  it('cancels every request on disconnect and starts none after it', async () => {
    const { collection, calls, open, disconnect } = connected();
    calls[0]!.resolve(page(rec('a')));
    await settle();
    collection.expand('a');
    collection.reload();
    flushSync();
    disconnect();
    expect(open()).toEqual([]);
    for (const call of calls) {
      call.resolve(page(rec('late')));
    }
    collection.setQuery({ text: 'x' });
    collection.collapse('a');
    collection.expand('a');
    await settle();
    expect([calls.length, rowIds(collection)]).toEqual([3, ['a']]);
  });

  it('counts connections: one disconnect leaves the other’s requests running', async () => {
    const { collection, calls } = remote();
    const first = collection.connect();
    const second = collection.connect();
    flushSync();
    first();
    first();
    expect(calls[0]!.signal.aborted).toBe(false);
    calls[0]!.resolve(page(rec('a')));
    await settle();
    expect(rowIds(collection)).toEqual(['a']);
    second();
  });

  it('ignores retired settlements after teardown and reloads on remount', async () => {
    const { collection, calls } = remote();
    for (let mount = 0; mount < 3; mount += 1) {
      const disconnect = collection.connect();
      flushSync();
      disconnect();
    }
    expect(calls.length).toBe(3);
    for (const call of calls) {
      call.resolve(page(rec('late')));
    }
    await settle();
    expect([collection.status, rowIds(collection)]).toEqual(['idle', []]);
    cleanups.push(collection.connect());
    flushSync();
    expect(calls.length).toBe(4);
  });

  it('reloads every expanded parent on a scope change, and only the roots on a page change', async () => {
    const { collection, calls } = connected();
    calls[0]!.resolve(page(rec('a')));
    await settle();
    collection.expand('a');
    flushSync();
    calls[1]!.resolve(page(rec('a1', 'a')));
    await settle();
    collection.setQuery({ page: { kind: 'offset', index: 2, size: 10 } });
    flushSync();
    expect(calls.map((call) => call.target).slice(2)).toEqual([null]);
    collection.setQuery({ text: 'x', page: { kind: 'offset', index: 2, size: 10 } });
    flushSync();
    calls[3]!.resolve(page(rec('a')));
    await settle();
    expect(calls.map((call) => call.target).slice(4)).toEqual(['a']);
  });

  it('keeps stale rows out of selection and select-all', async () => {
    const { collection, calls } = connected({
      selection: { ...multiple, selectAllScope: 'loaded' },
    });
    calls[0]!.resolve(page(rec('a')));
    await settle();
    collection.expand('a');
    flushSync();
    calls[1]!.resolve(page(rec('old', 'a')));
    await settle();
    collection.collapse('a');
    collection.setQuery({ text: 'x' });
    flushSync();
    calls[2]!.resolve(page(rec('a')));
    await settle();
    collection.selectAll();
    expect([...collection.selection.selected]).toEqual(['a']);
  });

  it('marks rows from an outstanding page change as stale, also when it fails', async () => {
    const { collection, calls } = connected({
      selection: multiple,
      query: { initial: { page: { kind: 'offset', index: 1, size: 1 } } },
    });
    calls[0]!.resolve(page(rec('p1')));
    await settle();
    collection.nextPage();
    flushSync();
    expect([collection.stale, collection.rows[0]!.stale]).toEqual([true, true]);
    collection.selectAll();
    expect(collection.selection.selected.size).toBe(0);
    calls[1]!.reject(new Error('down'));
    await settle();
    expect([collection.status, collection.stale]).toEqual(['error', true]);
  });

  it('pages a cursor source with unknown totals forward and back', async () => {
    const cursorOnly = { ...ALL_CAPABILITIES, paging: ['cursor' as const], totalCount: false };
    const { collection, calls } = connected(
      { query: { initial: { page: { kind: 'cursor', size: 1 } } } },
      cursorOnly,
    );
    calls[0]!.resolve({ items: [rec('p1')], nextCursor: 'c2', totalCount: 5 });
    await settle();
    expect([collection.canNextPage, collection.canPreviousPage, collection.counts]).toEqual([
      true,
      false,
      {},
    ]);
    collection.nextPage();
    flushSync();
    expect(calls[1]!.query.page).toEqual({ kind: 'cursor', size: 1, cursor: 'c2' });
    calls[1]!.resolve({ items: [rec('p2')] });
    await settle();
    expect([collection.canNextPage, collection.canPreviousPage]).toEqual([false, true]);
    collection.previousPage();
    flushSync();
    expect(calls[2]!.query.page).toEqual({ kind: 'cursor', size: 1 });
  });

  it('cancels a child load on collapse, ignores its late result and loads again on re-expansion', async () => {
    const { collection, calls } = connected();
    calls[0]!.resolve(page(rec('a'), rec('b')));
    await settle();
    collection.expand('a');
    collection.expand('b');
    flushSync();
    const [first, other] = [calls[1]!, calls[2]!];
    collection.collapse('a');
    flushSync();
    expect([first.signal.aborted, other.signal.aborted]).toEqual([true, false]);
    first.resolve(page(rec('late', 'a')));
    await settle();
    expect(collection.rows.find((row) => row.record.id === 'a')).toMatchObject({
      expandable: true,
      expanded: false,
    });
    collection.expand('a');
    flushSync();
    expect(calls.length).toBe(4);
    expect(calls[3]!.target).toBe('a');
  });

  for (const controlled of [false, true]) {
    it(`does not restart a grandchild's load behind a collapsed ancestor (${controlled ? 'controlled' : 'owned'} expansion)`, async () => {
      let open = $state<ReadonlySet<ResourceId>>(new Set());
      const { collection, calls } = connected(
        controlled
          ? { expanded: { value: () => open }, onExpansionChange: (next) => (open = next) }
          : {},
      );
      calls[0]!.resolve(page(rec('a')));
      await settle();
      collection.expand('a');
      flushSync();
      calls[1]!.resolve(page(rec('b', 'a')));
      await settle();
      collection.expand('b');
      flushSync();
      const grandchild = calls[2]!;
      expect(grandchild.target).toBe('b');
      collection.collapse('a');
      flushSync();
      await settle();
      expect(grandchild.signal.aborted).toBe(true);
      expect(calls.length).toBe(3);
      expect(collection.expanded.has('b')).toBe(true);
      collection.expand('a');
      flushSync();
      await settle();
      expect(calls.map((call) => call.target)).toEqual([null, 'a', 'b', 'b']);
    });
  }

  it('ignores expansion of leaves and of any record when the source lists roots only', async () => {
    const rootsOnly = connected({}, ALL_CAPABILITIES, { children: false });
    rootsOnly.calls[0]!.resolve(page(rec('a')));
    await settle();
    rootsOnly.collection.expand('a');
    flushSync();
    expect([rootsOnly.collection.expanded.size, rootsOnly.calls.length]).toEqual([0, 1]);
    const leaves = connected();
    leaves.calls[0]!.resolve(page(rec('leaf', undefined, false)));
    await settle();
    leaves.collection.expand('leaf');
    expect(leaves.collection.expanded.size).toBe(0);
  });

  it('reports an unsupported controlled query as an error and requests nothing', () => {
    const query = $state<CollectionQuery>({ text: 'x' });
    const { collection, calls } = connected(
      { query: { value: () => query } },
      { ...ALL_CAPABILITIES, textSearch: false },
    );
    expect(collection.status).toBe('error');
    expect((collection.error as Error).name).toBe('UnsupportedQueryError');
    expect(calls).toEqual([]);
  });

  it('changes the view revision only when a root page replaces the roots', async () => {
    const { collection, calls } = connected({ selection: multiple });
    calls[0]!.resolve(page(rec('a')));
    await settle();
    const revision = collection.viewRevision;
    collection.expand('a');
    collection.select('a');
    flushSync();
    calls[1]!.resolve(page(rec('a1', 'a')));
    await settle();
    expect(collection.viewRevision).toBe(revision);
    collection.setQuery({ text: 'x' });
    flushSync();
    expect(collection.viewRevision).toBe(revision);
    calls[2]!.resolve(page(rec('b')));
    await settle();
    expect(collection.viewRevision).toBe(revision + 1);
  });
});

describe('collection controller: owned and controlled state', () => {
  it('proposes a controlled query and loads only when the consumer accepts it', async () => {
    let query = $state<CollectionQuery>({});
    const proposals: CollectionQuery[] = [];
    const { collection, calls } = connected({
      query: { value: () => query },
      onQueryChange: (next) => proposals.push(next),
    });
    collection.setQuery({ text: 'a' });
    flushSync();
    expect([proposals, collection.query, calls.length]).toEqual([[{ text: 'a' }], {}, 1]);
    query = { text: 'a' };
    flushSync();
    expect([collection.query, calls.length]).toEqual([{ text: 'a' }, 2]);
    query = { text: 'a' };
    flushSync();
    expect([calls.length, proposals.length]).toEqual([2, 1]);
    await settle();
  });

  it('keeps the selection when the consumer rejects a query change, and clears it once when the consumer changes the query', async () => {
    let query = $state<CollectionQuery>({});
    const selections: SelectionState[] = [];
    const { collection, calls } = connected({
      selection: multiple,
      query: { value: () => query },
      onSelectionChange: (next) => selections.push(next),
    });
    calls[0]!.resolve(page(rec('a')));
    await settle();
    collection.select('a');
    collection.setQuery({ text: 'b' });
    flushSync();
    expect([collection.selection.selected.size, calls.length]).toEqual([1, 1]);
    query = { text: 'b' };
    flushSync();
    expect([collection.selection.selected.size, selections.length, calls.length]).toEqual([
      0, 2, 2,
    ]);
  });

  it('proposes controlled selection and expansion without applying them', async () => {
    const selections: SelectionState[] = [];
    const expansions: ReadonlySet<ResourceId>[] = [];
    const { collection, calls } = connected({
      selection: multiple,
      selected: { value: () => ({ selected: new Set<string>() }) },
      expanded: { value: () => new Set<string>() },
      onSelectionChange: (next) => selections.push(next),
      onExpansionChange: (next) => expansions.push(next),
    });
    calls[0]!.resolve(page(rec('a')));
    await settle();
    collection.select('a');
    collection.expand('a');
    flushSync();
    expect([
      [...selections[0]!.selected],
      [...expansions[0]!],
      collection.selection.selected.size,
      collection.expanded.size,
      calls.length,
    ]).toEqual([['a'], ['a'], 0, 0, 1]);
  });
});

describe('collection controller: local data', () => {
  type Item = { readonly name: string; readonly size: number };
  const access: FilterAccess<Item> = {
    searchable: (value) => [value.name],
    property: (value, property) => (value as Record<string, unknown>)[property],
  };
  const columns = { size: { value: (value: Item) => value.size } };
  const items: ResourceRecord<Item>[] = [
    { id: 'logs', value: { name: 'logs', size: 3 } },
    { id: 'logs/a.log', value: { name: 'a.log', size: 2 }, parentId: 'logs' },
    { id: 'readme', value: { name: 'readme', size: 1 } },
  ];

  function local(options: Partial<ResourceCollectionOptions<Item>> = {}) {
    let records = $state(items);
    const collection = createResourceCollection<Item>({
      ...options,
      local: { records: () => records, access, columns },
    } as ResourceCollectionOptions<Item>);
    return {
      collection,
      setRecords: (next: ResourceRecord<Item>[]) => {
        records = next;
      },
    };
  }

  it('projects records synchronously and follows record changes', () => {
    const { collection, setRecords } = local({
      query: { initial: { sort: [{ columnId: 'size', direction: 'asc' }] } },
    });
    expect([rowIds(collection), collection.counts]).toEqual([
      ['readme', 'logs'],
      { rootCount: 2, pageCount: 1, matchingCount: 3, totalCount: 3 },
    ]);
    setRecords(items.slice(2));
    expect(rowIds(collection)).toEqual(['readme']);
  });

  it('restores a persisted controlled expansion in a new controller', () => {
    // The consumer saves each proposed expansion and owns the storage.
    let stored = '[]';
    const first = local({
      expanded: { value: () => new Set<string>(JSON.parse(stored) as string[]) },
      onExpansionChange: (next) => {
        stored = JSON.stringify([...next]);
      },
    });
    first.collection.expand('logs');
    flushSync();
    expect(stored).toBe('["logs"]');
    // A controller created later from the saved ids opens the branch with its child.
    const restored = local({
      expanded: { value: () => new Set<string>(JSON.parse(stored) as string[]) },
    });
    expect(
      [rowIds(restored.collection), restored.collection.rows[0]],
      'the restored controller lost the saved expansion',
    ).toEqual([
      ['logs', 'logs/a.log', 'readme'],
      expect.objectContaining({ expandable: true, expanded: true }),
    ]);
  });

  it('keeps a selected child through sort, expansion and a page away and back', () => {
    const { collection } = local({
      selection: multiple,
      query: { initial: { page: { kind: 'offset', index: 1, size: 1 } } },
    });
    cleanups.push(collection.connect());
    // Unsorted, the first page holds logs; sorted by size ascending it holds readme.
    expect(rowIds(collection)).toEqual(['logs']);
    collection.setQuery({ ...collection.query, sort: [{ columnId: 'size', direction: 'asc' }] });
    flushSync();
    expect(rowIds(collection), 'the sort did not reorder the pages').toEqual(['readme']);
    collection.goToPage(2);
    collection.expand('logs');
    flushSync();
    expect(rowIds(collection)).toEqual(['logs', 'logs/a.log']);
    collection.select('logs/a.log');
    collection.goToPage(1);
    flushSync();
    expect(
      [rowIds(collection), [...collection.selection.selected]],
      'the selected child did not survive the page change',
    ).toEqual([['readme'], ['logs/a.log']]);
    collection.goToPage(2);
    flushSync();
    expect(
      [rowIds(collection), [...collection.selection.selected]],
      'the selected child did not survive the page change',
    ).toEqual([['logs', 'logs/a.log'], ['logs/a.log']]);
  });

  it('clears the selection on a text change and counts the change once', () => {
    const { collection } = local({ selection: multiple });
    cleanups.push(collection.connect());
    collection.select('readme');
    const revision = collection.viewRevision;
    collection.setQuery({ text: 'log' });
    flushSync();
    expect([collection.selection.selected.size, collection.viewRevision]).toEqual([
      0,
      revision + 1,
    ]);
    collection.expand('logs');
    expect(collection.viewRevision).toBe(revision + 1);
  });

  it('expands only local records with children, and keeps a revealed branch open while searching', () => {
    const changes: ReadonlySet<ResourceId>[] = [];
    const { collection } = local({ onExpansionChange: (next) => changes.push(next) });
    collection.expand('readme');
    expect(collection.expanded.size).toBe(0);
    collection.setQuery({ text: 'a.log' });
    flushSync();
    expect(rowIds(collection)).toEqual(['logs', 'logs/a.log']);
    expect(collection.rows[0]).toMatchObject({ expandable: true, expanded: true });
    collection.toggle('logs');
    collection.collapse('logs');
    flushSync();
    expect([rowIds(collection), changes.length]).toEqual([['logs', 'logs/a.log'], 0]);
    collection.setQuery({});
    flushSync();
    expect(rowIds(collection)).toEqual(['logs', 'readme']);
    // A branch the user had open stays in their expansion through a collapse during a search.
    collection.expand('logs');
    collection.setQuery({ text: 'a.log' });
    flushSync();
    collection.collapse('logs');
    collection.setQuery({});
    flushSync();
    expect(rowIds(collection)).toEqual(['logs', 'logs/a.log', 'readme']);
  });

  it('pages locally from the clamped page, not the requested index', () => {
    const { collection } = local({
      query: { initial: { page: { kind: 'offset', index: 8, size: 1 } } },
    });
    expect([rowIds(collection), collection.canPreviousPage, collection.canNextPage]).toEqual([
      ['readme'],
      true,
      false,
    ]);
    collection.previousPage();
    expect(collection.query.page).toEqual({ kind: 'offset', index: 1, size: 1 });
    expect(rowIds(collection)).toEqual(['logs']);
  });

  it('skips disabled rows in direct, range and select-all selection', () => {
    const { collection } = local({
      selection: { ...multiple, selectAllScope: 'page' },
      isDisabled: (id) => id === 'logs',
    });
    collection.select('logs');
    expect(collection.selection.selected.size).toBe(0);
    collection.select('readme');
    collection.selectRange('logs');
    collection.selectAll();
    expect([...collection.selection.selected]).toEqual(['readme']);
  });
});

describe('collection controller: review corrections', () => {
  it('connects from a component effect whose source logs to reactive state, once', async () => {
    let log = $state<string[]>([]);
    const base = createControllableSource<Value>();
    const source = {
      ...base.source,
      loadRoots: (query: CollectionQuery, signal: Parameters<typeof base.source.loadRoots>[1]) => {
        log = [...log, `roots ${log.length}`];
        return base.source.loadRoots(query, signal);
      },
    };
    const collection = createResourceCollection<Value>({
      source,
      createAbortHandle: createTestAbortHandle,
    });
    let connects = 0;
    const stop = $effect.root(() => {
      $effect(() => {
        connects += 1;
        return collection.connect();
      });
    });
    flushSync();
    base.calls[0]!.resolve(page(rec('a')));
    await settle();
    expect([connects, base.calls.length, base.calls[0]!.signal.aborted, log.length]).toEqual([
      1,
      1,
      false,
      1,
    ]);
    stop();
    expect(rowIds(collection)).toEqual(['a']);
  });

  it('requests nothing for an invalid query, retires pending work, and recovers with one call', async () => {
    let query = $state<CollectionQuery>({});
    const { collection, calls } = connected(
      { query: { value: () => query } },
      { ...ALL_CAPABILITIES, textSearch: false },
    );
    expect(calls.length).toBe(1);
    query = { text: 'x' };
    flushSync();
    expect([calls[0]!.signal.aborted, collection.status]).toEqual([true, 'error']);
    calls[0]!.resolve(page(rec('late')));
    await settle();
    expect(rowIds(collection)).toEqual([]);
    query = {};
    flushSync();
    expect(calls.map((call) => call.query)).toEqual([{}, {}]);
  });

  it('follows a consumer query updated in place, and labels results by the query that produced them', async () => {
    const query = $state<{ text: string }>({ text: 'a' });
    const { collection, calls } = connected({ query: { value: () => query } });
    query.text = 'b';
    flushSync();
    expect(calls.map((call) => call.query.text)).toEqual(['a', 'b']);
    calls[0]!.resolve(page(rec('from-a')));
    await settle();
    expect(rowIds(collection)).toEqual([]);
    calls[1]!.resolve(page(rec('from-b')));
    await settle();
    expect([rowIds(collection), collection.stale]).toEqual([['from-b'], false]);
  });

  it('refuses direct selection of a row from an earlier query', async () => {
    const { collection, calls } = connected({ selection: multiple });
    calls[0]!.resolve(page(rec('old')));
    await settle();
    collection.setQuery({ text: 'x' });
    flushSync();
    collection.select('old');
    expect(collection.selection.selected.size).toBe(0);
    calls[1]!.resolve(page(rec('new')));
    await settle();
    collection.select('new');
    expect([...collection.selection.selected]).toEqual(['new']);
  });

  async function expandedPageChange(selectAllScope: 'page' | 'loaded') {
    const context = connected({
      selection: { ...multiple, selectAllScope },
      query: { initial: { page: { kind: 'offset', index: 1, size: 1 } } },
    });
    const { collection, calls } = context;
    calls[0]!.resolve(page(rec('A')));
    await settle();
    collection.expand('A');
    flushSync();
    calls[1]!.resolve(page(rec('a1', 'A')));
    await settle();
    collection.nextPage();
    flushSync();
    return context;
  }

  it('keeps rows shown under a root from an earlier page out of page select-all', async () => {
    const { collection, calls } = await expandedPageChange('page');
    expect(collection.rows.map((row) => [row.record.id, row.stale])).toEqual([
      ['A', true],
      ['a1', true],
    ]);
    collection.selectAll();
    expect(collection.selection.selected.size).toBe(0);
    calls[2]!.reject(new Error('down'));
    await settle();
    collection.selectAll();
    expect(collection.selection.selected.size).toBe(0);
  });

  it('keeps current-scope records of an earlier page in loaded select-all', async () => {
    const { collection } = await expandedPageChange('loaded');
    collection.selectAll();
    expect([...collection.selection.selected].sort()).toEqual(['A', 'a1']);
  });

  it('keeps a disconnected controller coherent with a query set while disconnected', async () => {
    const { collection, calls, disconnect } = connected({ selection: multiple });
    calls[0]!.resolve(page(rec('a')));
    await settle();
    disconnect();
    collection.setQuery({ text: 'x' });
    collection.selectAll();
    expect([collection.stale, collection.selection.selected.size, calls.length]).toEqual([
      true,
      0,
      1,
    ]);
  });

  it('loads children when a controlled expansion set gains a member in place', async () => {
    const wanted = new SvelteSet<string>();
    const { calls } = connected({ expanded: { value: () => wanted } });
    calls[0]!.resolve(page(rec('a')));
    await settle();
    wanted.add('a');
    flushSync();
    expect(calls.map((call) => call.target)).toEqual([null, 'a']);
  });

  it('pages forward by offset only from a confirmed page, and drops counts from another scope', async () => {
    const { collection, calls } = connected({
      query: { initial: { page: { kind: 'offset', index: 1, size: 1 } } },
    });
    calls[0]!.resolve({ items: [rec('p1')], totalCount: 5 });
    await settle();
    expect(collection.counts).toEqual({ totalCount: 5, pageCount: 5 });
    collection.nextPage();
    collection.nextPage();
    flushSync();
    expect(calls.map((call) => call.query.page)).toEqual([
      { kind: 'offset', index: 1, size: 1 },
      { kind: 'offset', index: 2, size: 1 },
    ]);
    calls[1]!.reject(new Error('down'));
    await settle();
    expect(collection.canNextPage).toBe(false);
    collection.setQuery({ text: 'x', page: { kind: 'offset', index: 1, size: 1 } });
    expect(collection.counts).toEqual({});
  });

  it('returns to a deep-linked cursor and forgets history when the page is reset', async () => {
    const cursorOnly = { ...ALL_CAPABILITIES, paging: ['cursor' as const] };
    const { collection, calls } = connected(
      { query: { initial: { page: { kind: 'cursor', size: 1, cursor: 'deep' } } } },
      cursorOnly,
    );
    calls[0]!.resolve({ items: [rec('d')], nextCursor: 'next' });
    await settle();
    collection.nextPage();
    flushSync();
    calls[1]!.resolve({ items: [rec('n')] });
    await settle();
    collection.previousPage();
    flushSync();
    expect(
      calls.map((call) => call.query.page?.kind === 'cursor' && call.query.page.cursor),
    ).toEqual(['deep', 'next', 'deep']);
    collection.setQuery({ page: { kind: 'cursor', size: 1 } });
    expect(collection.canPreviousPage).toBe(false);
  });

  it('applies a query normalized by its own change callback in order, once each', async () => {
    const selections: SelectionState[] = [];
    const ref: { collection?: ReturnType<typeof remote>['collection'] } = {};
    const context = connected({
      selection: multiple,
      onQueryChange: (next) => {
        if (next.text === 'outer') {
          ref.collection!.setQuery({ text: 'inner' });
        }
      },
      onSelectionChange: (next) => selections.push(next),
    });
    ref.collection = context.collection;
    const { collection } = context;
    context.calls[0]!.resolve(page(rec('a')));
    await settle();
    collection.select('a');
    collection.setQuery({ text: 'outer' });
    flushSync();
    expect([
      context.calls.map((call) => call.query.text),
      collection.query,
      selections.length,
    ]).toEqual([[undefined, 'outer', 'inner'], { text: 'inner' }, 2]);
  });
});

describe('collection controller: second review corrections', () => {
  it('shows and cascades a moved resource only where the fresh page placed it', async () => {
    const { collection, calls } = connected({
      selection: { ...multiple, hierarchyPolicy: 'cascade' },
    });
    calls[0]!.resolve(page(rec('A')));
    await settle();
    collection.expand('A');
    flushSync();
    calls[1]!.resolve(page(rec('B', 'A')));
    await settle();
    collection.setQuery({ text: 'x' });
    flushSync();
    calls[2]!.resolve(page(rec('A'), { id: 'B', value: { name: 'fresh B' } }));
    await settle();
    const shown = () =>
      collection.rows.map((row) => [row.record.id, row.depth, row.record.value.name]);
    expect(shown()).toEqual([
      ['A', 0, 'A'],
      ['B', 0, 'fresh B'],
    ]);
    collection.select('A');
    expect([...collection.selection.selected]).toEqual(['A']);
    calls.at(-1)!.reject(new Error('down'));
    await settle();
    expect(shown()).toEqual([
      ['A', 0, 'A'],
      ['B', 0, 'fresh B'],
    ]);
  });

  it('keeps the surviving request, rows and query in agreement when a selection callback changes the query', async () => {
    const ref: { collection?: ReturnType<typeof remote>['collection'] } = {};
    const context = connected({
      selection: multiple,
      onSelectionChange: (next) => {
        if (next.selected.size === 0) {
          ref.collection!.setQuery({ text: 'inner' });
        }
      },
    });
    const { collection, calls } = context;
    ref.collection = collection;
    calls[0]!.resolve(page(rec('a')));
    await settle();
    collection.select('a');
    collection.setQuery({ text: 'outer' });
    const live = calls.filter((call) => !call.signal.aborted && !call.settled);
    expect([live.map((call) => call.query.text), collection.query]).toEqual([
      ['inner'],
      { text: 'inner' },
    ]);
    flushSync();
    expect(calls.filter((call) => !call.signal.aborted && !call.settled)).toEqual(live);
    live[0]!.resolve(page(rec('from-inner')));
    await settle();
    expect(rowIds(collection)).toEqual(['from-inner']);
  });

  it('dispatches nothing imperatively under a refused query, even before effects flush', async () => {
    let query = $state<CollectionQuery>({});
    const { collection, calls } = connected(
      { query: { value: () => query } },
      { ...ALL_CAPABILITIES, textSearch: false },
    );
    calls[0]!.resolve(page(rec('a')));
    await settle();
    query = { text: 'x' };
    collection.reload();
    expect(calls.length).toBe(1);
    query = {};
    collection.reload();
    expect(calls.map((call) => call.query)).toEqual([{}, {}]);
  });

  it('refuses a direct click on rows displayed from an earlier page', async () => {
    const context = connected({
      selection: multiple,
      query: { initial: { page: { kind: 'offset', index: 1, size: 1 } } },
    });
    const { collection, calls } = context;
    calls[0]!.resolve(page(rec('A')));
    await settle();
    collection.expand('A');
    flushSync();
    calls[1]!.resolve(page(rec('a1', 'A')));
    await settle();
    collection.nextPage();
    flushSync();
    collection.select('A');
    collection.select('a1');
    expect(collection.selection.selected.size).toBe(0);
    calls[2]!.resolve(page(rec('B')));
    await settle();
    collection.select('B');
    expect([...collection.selection.selected]).toEqual(['B']);
  });

  it('stops offset paging at a short page or at the matching count', async () => {
    const { collection, calls } = connected({
      query: { initial: { text: 'x', page: { kind: 'offset', index: 1, size: 2 } } },
    });
    calls[0]!.resolve({ items: [rec('only')] });
    await settle();
    expect(collection.canNextPage).toBe(false);
    collection.setQuery({ text: 'y', page: { kind: 'offset', index: 1, size: 2 } });
    flushSync();
    calls[1]!.resolve({ items: [rec('a'), rec('b')], matchingCount: 2, totalCount: 100 });
    await settle();
    expect(collection.canNextPage).toBe(false);
  });

  it('forgets back history at once when the consumer resets a cursor page', async () => {
    let query = $state<CollectionQuery>({ page: { kind: 'cursor', size: 1 } });
    const cursorOnly = { ...ALL_CAPABILITIES, paging: ['cursor' as const] };
    const { collection, calls } = connected(
      {
        query: { value: () => query },
        onQueryChange: (next) => {
          query = next;
        },
      },
      cursorOnly,
    );
    calls[0]!.resolve({ items: [rec('p1')], nextCursor: 'c2' });
    await settle();
    collection.nextPage();
    flushSync();
    calls[1]!.resolve({ items: [rec('p2')] });
    await settle();
    expect(collection.canPreviousPage).toBe(true);
    query = { page: { kind: 'cursor', size: 1 } };
    expect(collection.canPreviousPage).toBe(false);
    flushSync();
    expect(collection.canPreviousPage).toBe(false);
  });

  it('accepts a filter of any depth through the controller', () => {
    type Item = { readonly name: string };
    const collection = createResourceCollection<Item>({
      local: {
        records: () => [{ id: 'a', value: { name: 'a' } }],
        access: { searchable: (value) => [value.name], property: () => 'a' },
        columns: {},
      },
    });
    let filter: import('@wolfmcnally/hielo-core').FilterExpression = {
      kind: 'compare',
      property: 'name',
      operator: '=',
      value: 'a',
    };
    for (let i = 0; i < 12000; i += 1) {
      filter = { kind: 'not', operand: filter };
    }
    collection.setQuery({ filter });
    expect(rowIds(collection)).toEqual(['a']);
  });

  it('selects a range in displayed order, skipping a disabled row', () => {
    type Item = { readonly name: string };
    const collection = createResourceCollection<Item>({
      selection: multiple,
      isDisabled: (id) => id === 'c',
      local: {
        records: () => ['a', 'b', 'c', 'd'].map((id) => ({ id, value: { name: id } })),
        access: { searchable: (value) => [value.name], property: () => undefined },
        columns: {},
      },
    });
    collection.select('a');
    collection.selectRange('d');
    expect([...collection.selection.selected].sort()).toEqual(['a', 'b', 'd']);
  });
});

describe('collection controller: table members', () => {
  const records = ['a', 'b', 'c', 'd', 'e'].map((id) => rec(id));
  const local = (options: Partial<ResourceCollectionOptions<Value>> = {}) =>
    createResourceCollection<Value>({
      ...options,
      local: {
        records: () => records,
        access: { searchable: (v) => [v.name], property: () => undefined },
        columns: {},
      },
    } as ResourceCollectionOptions<Value>);

  it('reports its kind, policy, clamped page and disabled rows, and clamps page jumps', () => {
    const collection = local({
      selection: multiple,
      isDisabled: (id) => id === 'b',
      query: { initial: { page: { kind: 'offset', index: 9, size: 2 } } },
    });
    expect([collection.kind, collection.policy.mode, collection.pageIndex]).toEqual([
      'local',
      'multiple',
      3,
    ]);
    expect([collection.isDisabled('b'), collection.isDisabled('a')]).toEqual([true, false]);
    collection.goToPage(0);
    expect(collection.pageIndex).toBe(1);
    collection.goToPage(2);
    expect(rowIds(collection)).toEqual(['c', 'd']);
    expect(local().pageIndex).toBeUndefined();
  });

  it('counts remote offset pages from the matching count, or the total only without a filter', async () => {
    const { collection, calls } = connected({
      query: { initial: { page: { kind: 'offset', index: 1, size: 10 } } },
    });
    expect(collection.kind).toBe('remote');
    calls[0]!.resolve({ items: [rec('a')], totalCount: 95 });
    await settle();
    expect([collection.counts.pageCount, collection.pageIndex]).toEqual([10, 1]);
    collection.goToPage(40);
    expect(collection.query.page).toEqual({ kind: 'offset', index: 10, size: 10 });
    collection.setQuery({ text: 'x', page: { kind: 'offset', index: 1, size: 10 } });
    flushSync();
    calls.at(-1)!.resolve({ items: [rec('a')], totalCount: 95 });
    await settle();
    expect(collection.counts.pageCount).toBeUndefined();
    collection.setQuery({ text: 'y', page: { kind: 'offset', index: 1, size: 10 } });
    flushSync();
    calls.at(-1)!.resolve({ items: [rec('a')], totalCount: 95, matchingCount: 21 });
    await settle();
    expect(collection.counts.pageCount).toBe(3);
  });

  it('numbers cursor pages by position and never jumps to one', async () => {
    const cursorOnly = { ...ALL_CAPABILITIES, paging: ['cursor' as const] };
    const { collection, calls } = connected(
      { query: { initial: { page: { kind: 'cursor', size: 1 } } } },
      cursorOnly,
    );
    calls[0]!.resolve({ items: [rec('a')], nextCursor: 'n1', totalCount: 3 });
    await settle();
    collection.nextPage();
    flushSync();
    expect(collection.pageIndex).toBe(2);
    collection.goToPage(1);
    expect([collection.pageIndex, calls.length]).toEqual([2, 2]);
    expect(collection.counts.pageCount).toBeUndefined();
  });

  it('selects and deselects the page in one controlled proposal, keeping other ids and disabled rows', () => {
    const proposals: SelectionState[] = [];
    // The owner accepts each proposal, and a disabled row on the page was selected already.
    let selected = $state.raw<SelectionState>({ selected: new Set(['b', 'e']) });
    const collection = local({
      selection: multiple,
      isDisabled: (id) => id === 'b',
      query: { initial: { page: { kind: 'offset', index: 1, size: 3 } } },
      selected: { value: () => selected },
      onSelectionChange: (next) => {
        proposals.push(next);
        selected = next;
      },
    });
    collection.selectPage();
    flushSync();
    collection.deselectPage();
    flushSync();
    expect(proposals.map((p) => [...p.selected].sort())).toEqual([
      ['a', 'b', 'c', 'e'],
      ['b', 'e'],
    ]);
  });

  it('looks up any local record, and the remote records it has loaded', async () => {
    const paged = local({ query: { initial: { page: { kind: 'offset', index: 1, size: 2 } } } });
    expect([paged.record('e')?.id, paged.record('zz')]).toEqual(['e', undefined]);
    const { collection, calls } = connected({
      query: { initial: { page: { kind: 'offset', index: 1, size: 10 } } },
    });
    expect(collection.record('a')).toBeUndefined();
    calls[0]!.resolve({ items: [rec('a')], totalCount: 1 });
    await settle();
    expect(collection.record('a')?.id).toBe('a');
  });
});

describe('collection controller: expand and collapse all', () => {
  const access: FilterAccess<Value> = {
    searchable: (value) => [value.name],
    property: (value, property) => (value as Record<string, unknown>)[property],
  };
  const tree = [rec('r1'), rec('c1', 'r1'), rec('g1', 'c1'), rec('r2'), rec('c2', 'r2')];

  function local(options: Partial<ResourceCollectionOptions<Value>> = {}) {
    return createResourceCollection<Value>({
      ...options,
      local: { records: () => tree, access, columns: {} },
    } as ResourceCollectionOptions<Value>);
  }

  it('opens only the current page’s roots, in one expansion change', () => {
    const changes: ReadonlySet<ResourceId>[] = [];
    const collection = local({
      query: { initial: { page: { kind: 'offset', index: 1, size: 1 } } },
      onExpansionChange: (next) => changes.push(next),
    });
    expect(collection.expandAll()).toMatchObject({ added: 2, rows: 2 });
    expect([[...collection.expanded].sort(), changes.length]).toEqual([['c1', 'r1'], 1]);
    collection.nextPage();
    flushSync();
    collection.expandAll();
    expect([...collection.expanded].sort()).toEqual(['c1', 'r1', 'r2']);
  });

  it('refuses every bulk command while a search applies, leaving the expansion as it was', () => {
    const collection = local();
    collection.expand('r1');
    collection.setQuery({ text: 'g1' });
    flushSync();
    expect(collection.expandAll()).toMatchObject({ added: 0, refused: 'searching' });
    expect(collection.expandSiblings('c1')).toMatchObject({ refused: 'searching' });
    collection.collapseAll();
    collection.setQuery({});
    flushSync();
    expect([...collection.expanded]).toEqual(['r1']);
    expect(rowIds(collection)).toEqual(['r1', 'c1', 'r2']);
  });

  it('starts only the planned listings, counting a descendant that stayed expanded', async () => {
    const { collection, calls } = connected();
    calls[0]!.resolve(page(rec('a')));
    await settle();
    collection.expand('a');
    flushSync();
    calls[1]!.resolve(page(rec('b', 'a')));
    await settle();
    collection.expand('b');
    flushSync();
    collection.collapse('a');
    flushSync();
    await settle();
    expect(calls.length).toBe(3);
    // Opening a would expose b, which still needs its listing: none may start.
    expect(collection.expandAll({ maxLoads: 0 })).toMatchObject({ added: 0, stopped: 'loads' });
    flushSync();
    expect(calls.length).toBe(3);
    expect(collection.expandAll({ maxLoads: 1 })).toMatchObject({ added: 1, loads: 1 });
    flushSync();
    expect(calls.map((call) => call.target)).toEqual([null, 'a', 'b', 'b']);
    const started = calls[3]!;
    expect(started.signal.aborted).toBe(false);
    collection.collapseAll();
    flushSync();
    await settle();
    expect([started.signal.aborted, collection.expanded.size]).toEqual([true, 0]);
  });

  it('counts the empty row a cached empty branch shows, so it does not open at no rows', async () => {
    const { collection, calls } = connected();
    calls[0]!.resolve(page(rec('p')));
    await settle();
    collection.expand('p');
    flushSync();
    calls[1]!.resolve(page());
    await settle();
    collection.collapse('p');
    flushSync();
    expect(collection.expandAll({ maxRows: 0 })).toMatchObject({ added: 0, stopped: 'rows' });
    expect(collection.expandAll({ maxRows: 1 })).toMatchObject({ added: 1, rows: 1, loads: 0 });
  });
});

describe('collection controller: classified local pages', () => {
  const records = [rec('e1'), rec('e2'), rec('w1'), rec('e4'), rec('e5')];
  // The East group's key deliberately matches the West resource's ID.
  const local = (read = () => records) => ({
    records: read,
    classify: (record: ResourceRecord<Value>) =>
      record.value.name.startsWith('e') ? 'w1' : 'west',
    access: {
      searchable: (v: Value) => [v.name],
      property: (v: Value, property: string) => (property === 'name' ? v.name : undefined),
    },
    columns: { name: { value: (v: Value) => v.name } },
  });
  const offset = (index: number, size = 3): CollectionQuery => ({
    page: { kind: 'offset', index, size },
  });
  const summary = (key: string, eligibleCount: number, selectedCount: number) => ({
    key,
    eligibleCount,
    selectedCount,
    checked: eligibleCount > 0 && eligibleCount === selectedCount,
    indeterminate: selectedCount > 0 && selectedCount < eligibleCount,
    disabled: eligibleCount === 0,
  });

  it('projects each resource in stable group and member order', () => {
    const collection = createResourceCollection({
      local: local(() => [rec('e1'), rec('w1'), rec('e2'), rec('#classification:w1')]),
      selection: multiple,
      isDisabled: (id) => id === 'w1' || id.startsWith('#'),
    });
    expect(collection.displayRows.map((item) => item.key)).toEqual([
      '#classification:w1',
      '=e1',
      '=e2',
      '#classification:west',
      '=w1',
      '=#classification:w1',
    ]);
    expect(rowIds(collection)).toEqual(['e1', 'e2', 'w1', '#classification:w1']);
    const first = collection.rows[0]!;
    expect(first.record.value.name).toBe('e1');
    expect(collection.displayRows[0]).toEqual({
      kind: 'group',
      key: '#classification:w1',
      groupKey: 'w1',
    });
    expect(collection.pageGroups).toEqual([summary('w1', 2, 0), summary('west', 0, 0)]);
    const display = collection.displayRows;
    collection.togglePageGroup('w1');
    expect(collection.displayRows).toBe(display);
    expect(collection.selection.selected).toEqual(new Set(['e1', 'e2']));
  });

  it('uses one accepted cross-group range in displayed resource order and skips disabled rows', () => {
    const initial = offset(1, 4);
    let query = $state.raw<CollectionQuery>(initial);
    let selected = $state.raw<SelectionState>({ selected: new Set(['e1']), anchor: 'e1' });
    const proposals: SelectionState[] = [];
    const nextQuery: CollectionQuery[] = [];
    const collection = createResourceCollection({
      local: local(() => [rec('e1'), rec('w1'), rec('e2'), rec('e3'), rec('e4')]),
      selection: multiple,
      isDisabled: (id) => id === 'e2',
      query: { value: () => query },
      selected: { value: () => selected },
      onQueryChange: (next) => nextQuery.push(next),
      onSelectionChange: (next) => proposals.push(next),
    });
    collection.goToPage(2);
    expect(nextQuery).toEqual([offset(2, 4)]);
    expect(rowIds(collection)).toEqual(['e1', 'e2', 'e3', 'w1']);
    collection.selectRange('w1');
    expect(proposals).toEqual([{ selected: new Set(['e1', 'e3', 'w1']), anchor: 'e1' }]);
    expect(collection.selection.selected).toEqual(new Set(['e1']));
    selected = proposals[0]!;
    expect(collection.selection.selected).toEqual(new Set(['e1', 'e3', 'w1']));

    query = nextQuery[0]!;
    expect(collection.displayRows.map((item) => item.key)).toEqual(['#classification:w1', '=e4']);
    collection.selectRange('w1');
    expect(proposals).toHaveLength(1);
    collection.selectRange('e4');
    expect(proposals[1]).toEqual({ selected: new Set(['e1', 'e3', 'w1', 'e4']), anchor: 'e4' });
  });

  it('selects only eligible members of the accepted page, keeping other ids and the anchor', () => {
    const collection = createResourceCollection({
      local: local(),
      selection: multiple,
      isDisabled: (id) => id === 'e2',
      query: { initial: offset(1) },
      selected: { initial: { selected: new Set(['e5']), anchor: 'e5' } },
    });
    cleanups.push(collection.connect());
    expect(collection.pageGroups).toEqual([summary('w1', 1, 0), summary('west', 1, 0)]);
    collection.togglePageGroup('w1');
    expect(collection.selection).toEqual({ selected: new Set(['e1', 'e5']), anchor: 'e5' });
    expect(collection.pageGroups[0]).toEqual(summary('w1', 1, 1));

    collection.goToPage(2);
    expect(collection.pageGroups).toEqual([summary('w1', 2, 1)]);
    collection.togglePageGroup('w1');
    collection.goToPage(1);
    collection.togglePageGroup('w1');
    expect(collection.selection).toEqual({ selected: new Set(['e4', 'e5']), anchor: 'e5' });

    collection.setQuery({ ...offset(1), sort: [{ columnId: 'name', direction: 'desc' }] });
    expect(collection.pageGroups).toEqual([summary('west', 1, 0), summary('w1', 2, 2)]);
    expect(collection.selection.selected).toEqual(new Set(['e4', 'e5']));
    const filter = { kind: 'compare', property: 'name', operator: '=', value: 'e5' } as const;
    collection.setQuery({ ...offset(1), filter });
    expect(collection.pageGroups).toEqual([summary('w1', 1, 0)]);
    expect(collection.selection.selected.size).toBe(0);
    collection.togglePageGroup('w1');
    collection.setQuery({ ...offset(1), filter: { ...filter } });
    expect(collection.pageGroups).toEqual([summary('w1', 1, 1)]);
  });

  it('uses only accepted controlled inputs and issues one proposal per actionable toggle', () => {
    let query = $state.raw<CollectionQuery>(offset(1, 2));
    let selected = $state.raw<SelectionState>({ selected: new Set(['e1']), anchor: 'e1' });
    const queries: CollectionQuery[] = [];
    const selections: SelectionState[] = [];
    const collection = createResourceCollection({
      local: local(),
      selection: multiple,
      query: { value: () => query },
      selected: { value: () => selected },
      onQueryChange: (next) => queries.push(next),
      onSelectionChange: (next) => selections.push(next),
    });
    cleanups.push(collection.connect());

    collection.goToPage(2);
    expect(queries).toEqual([offset(2, 2)]);
    expect(collection.pageGroups).toEqual([summary('w1', 2, 1)]);
    collection.togglePageGroup('w1');
    expect(selections).toEqual([{ selected: new Set(['e1', 'e2']), anchor: 'e1' }]);
    // The owner has not accepted either proposal.
    expect(collection.pageGroups).toEqual([summary('w1', 2, 1)]);
    expect(collection.selection.selected).toEqual(new Set(['e1']));

    selected = selections[0]!;
    query = queries[0]!;
    expect(collection.pageGroups).toEqual([summary('west', 1, 0), summary('w1', 1, 0)]);
    collection.togglePageGroup('w1');
    expect(selections).toHaveLength(2);
    expect(selections[1]).toEqual({ selected: new Set(['e1', 'e2', 'e4']), anchor: 'e1' });
    expect(collection.pageGroups).toEqual([summary('west', 1, 0), summary('w1', 1, 0)]);
  });

  it('reclassifies a refreshed page and refuses the stale rows of an invalid query', () => {
    let refreshed = $state.raw(records);
    let query = $state.raw<CollectionQuery>(offset(1, 2));
    const proposals: SelectionState[] = [];
    const collection = createResourceCollection({
      local: local(() => refreshed),
      selection: { ...multiple, retention: 'retainIds' },
      query: { value: () => query },
      selected: { initial: { selected: new Set(['e1']) } },
      onSelectionChange: (next) => proposals.push(next),
    });
    expect(collection.pageGroups).toEqual([summary('w1', 2, 1)]);
    refreshed = [{ id: 'e1', value: { name: 'reclassified' } }, ...records.slice(1)];
    expect(collection.pageGroups).toEqual([summary('west', 1, 1), summary('w1', 1, 0)]);
    expect(collection.selection.selected).toEqual(new Set(['e1']));
    collection.togglePageGroup('w1');
    expect(proposals[0]?.selected).toEqual(new Set(['e1', 'e2']));

    query = { page: { kind: 'cursor', size: 2 } };
    expect(collection.status).toBe('error');
    expect(collection.rows.every((row) => row.stale)).toBe(true);
    expect(collection.displayRows.every((item) => item.kind === 'resource')).toBe(true);
    expect(collection.pageGroups).toEqual([]);
    collection.togglePageGroup('w1');
    expect(proposals).toHaveLength(1);
  });

  it('refuses nested, remote, unclassified and no-eligible scopes', () => {
    const proposals: SelectionState[] = [];
    const onSelectionChange = (next: SelectionState) => proposals.push(next);
    const nested = createResourceCollection({
      local: local(() => [rec('e1'), rec('e2', 'e1')]),
      selection: multiple,
      onSelectionChange,
    });
    const { collection: remoteCollection } = remote({ selection: multiple, onSelectionChange });
    const { records: read, access, columns } = local();
    const flat = createResourceCollection({
      local: { records: read, access, columns },
      selection: multiple,
      onSelectionChange,
    });
    for (const collection of [nested, remoteCollection, flat]) {
      expect(collection.displayRows.every((item) => item.kind === 'resource')).toBe(true);
      expect(collection.pageGroups).toEqual([]);
      collection.togglePageGroup('w1');
    }
    const disabled = createResourceCollection({
      local: local(() => [rec('e1')]),
      selection: multiple,
      isDisabled: () => true,
      onSelectionChange,
    });
    expect(disabled.pageGroups).toEqual([summary('w1', 0, 0)]);
    disabled.togglePageGroup('w1');
    expect(proposals).toEqual([]);
  });
});

function remoteGroups(
  options: Partial<ResourceCollectionOptions<Value>> = {},
  capabilities = ALL_CAPABILITIES,
) {
  const { source, calls } = createControllableSource<Value>(capabilities, { children: true });
  const previews: {
    request: GroupSelectionPreviewRequest;
    signal: AbortSignalLike;
    resolve: (reply: GroupSelectionPreview) => void;
    reject: (error: unknown) => void;
  }[] = [];
  const collection = createResourceCollection<Value>({
    selection: multiple,
    ...options,
    source: {
      ...source,
      previewGroupSelection(request, signal) {
        return new Promise((resolve, reject) =>
          previews.push({ request, signal, resolve, reject }),
        );
      },
    },
    createAbortHandle: createTestAbortHandle,
  });
  const disconnect = collection.connect();
  cleanups.push(disconnect);
  flushSync();
  return { collection, calls, previews, disconnect };
}

describe('collection controller: remote group preview', () => {
  it('previews A and unloaded C after excluding B, across paging, sorting and collapse', async () => {
    const { collection, calls, previews } = remoteGroups({
      query: { initial: { text: 'F', page: { kind: 'offset', index: 1, size: 1 } } },
    });
    calls[0]!.resolve({ items: [rec('A', undefined, true)], matchingCount: 3 });
    await settle();
    collection.selectWholeGroup('G');
    const first = collection.previewSelectedGroup(3);
    expect(previews[0]!.request).toEqual({
      groupKey: 'G',
      scope: { text: 'F' },
      excludedIds: [],
      limit: 3,
    });
    previews[0]!.resolve({
      status: 'available',
      snapshot: 'members',
      ids: ['A', 'B', 'C'],
      exhaustive: true,
    });
    await first;
    expect(collection.groupPreview).toMatchObject({ exactCount: 3 });
    collection.goToPage(2);
    calls[1]!.resolve({ items: [rec('B', undefined, true)], matchingCount: 3 });
    await settle();
    expect(rowIds(collection)).toEqual(['B']);
    collection.select('B');
    collection.excludeGroupMember('B');

    collection.expand('B');
    collection.collapse('B');
    collection.goToPage(1);
    calls.at(-1)!.resolve({ items: [rec('A', undefined, true)], matchingCount: 3 });
    await settle();
    expect(rowIds(collection)).toEqual(['A']);

    const second = collection.previewSelectedGroup(2);
    collection.setQuery({ ...collection.query, sort: [{ columnId: 'name', direction: 'asc' }] });
    flushSync();
    expect(previews[1]!.signal.aborted).toBe(false);
    expect(previews[1]!.request).toEqual({
      groupKey: 'G',
      scope: { text: 'F' },
      excludedIds: ['B'],
      limit: 2,
      snapshot: 'members',
    });
    const rootCallsBeforeReply = calls.length;
    previews[1]!.resolve({
      status: 'available',
      snapshot: 'members',
      ids: ['A', 'C'],
      exhaustive: true,
    });
    await second;
    expect(collection.groupPreview).toEqual({
      status: 'available',
      snapshot: 'members',
      ids: ['A', 'C'],
      exhaustive: true,
      exactCount: 2,
    });
    expect(collection.record('C')).toBeUndefined();
    expect([...collection.selection.selected]).toEqual(['B']);
    expect(calls.length).toBe(rootCallsBeforeReply);

    const partial = collection.previewSelectedGroup(1);
    previews[2]!.resolve({
      status: 'available',
      snapshot: 'members',
      ids: ['A'],
      exhaustive: false,
    });
    await partial;
    expect(collection.groupPreview).toEqual({
      status: 'available',
      snapshot: 'members',
      ids: ['A'],
      exhaustive: false,
    });

    const expired = collection.previewSelectedGroup(1);
    previews[3]!.resolve({ status: 'expired' });
    await expired;
    expect(collection.groupPreview).toEqual({ status: 'expired' });
    const retry = collection.previewSelectedGroup(1);
    expect(previews[4]!.request.snapshot).toBe('members');
    previews[4]!.resolve({ status: 'expired' });
    await retry;
    collection.clearGroupSelection();
    collection.selectWholeGroup('G');
    const fresh = collection.previewSelectedGroup(1);
    expect(previews[5]!.request.snapshot).toBeUndefined();
    previews[5]!.resolve({ status: 'unavailable' });
    await fresh;
    expect(collection.groupPreview).toEqual({ status: 'unavailable' });
  });

  it.each(['clearOnQueryChange', 'retainIds'] as const)(
    'retires an ignored preview after accepted filter changes with %s',
    async (retention) => {
      const { collection, calls, previews } = remoteGroups({
        selection: { ...multiple, retention },
        query: { initial: { text: 'F' } },
      });
      calls[0]!.resolve(page(rec('A')));
      await settle();
      collection.select('A');
      collection.selectWholeGroup('G');
      const first = collection.previewSelectedGroup(3);
      collection.excludeGroupMember('B');
      const second = collection.previewSelectedGroup(3);
      expect(previews[0]!.signal.aborted).toBe(true);
      previews[0]!.reject(new Error('obsolete'));
      await first;
      expect(collection.groupPreview).toEqual({ status: 'pending' });

      collection.setQuery({ text: 'F2' });
      expect(previews[1]!.signal.aborted).toBe(true);
      previews[1]!.resolve({
        status: 'available',
        snapshot: 'obsolete',
        ids: ['A', 'C'],
        exhaustive: true,
      });
      await second;
      expect(collection.groupSelection).toBeUndefined();
      expect(collection.groupPreview).toBeUndefined();
      expect([...collection.selection.selected]).toEqual(retention === 'retainIds' ? ['A'] : []);
    },
  );

  it('sends nothing for a rejected controlled proposal and invalidates accepted clear/disposal', async () => {
    let value = $state.raw<RemoteGroupSelection | undefined>(undefined);
    let proposed: RemoteGroupSelection | undefined;
    const { collection, previews, disconnect } = remoteGroups({
      groupSelection: { value: () => value },
      onGroupSelectionChange: (next) => {
        proposed = next;
      },
    });
    collection.selectWholeGroup('G');
    await collection.previewSelectedGroup(1);
    expect(proposed).toMatchObject({ groupKey: 'G' });
    expect(collection.groupSelection).toBeUndefined();
    expect(previews).toHaveLength(0);

    value = proposed;
    flushSync();
    const first = collection.previewSelectedGroup(1);
    collection.excludeGroupMember('B');
    expect(proposed?.excludedIds).toEqual(['B']);
    expect(collection.groupSelection?.excludedIds).toEqual([]);
    expect(previews[0]!.signal.aborted).toBe(false);

    expect(collection.selection.selected.size).toBe(0);
    collection.clearSelection();
    expect(proposed).toBeUndefined();
    value = proposed;
    flushSync();
    expect(previews[0]!.signal.aborted).toBe(true);
    previews[0]!.resolve({ status: 'unavailable' });
    await first;
    expect(collection.groupPreview).toBeUndefined();

    collection.selectWholeGroup('G');
    value = proposed;
    flushSync();
    const second = collection.previewSelectedGroup(1);
    disconnect();
    expect(previews[1]!.signal.aborted).toBe(true);
    previews[1]!.reject(new Error('disposed'));
    await second;
    expect(collection.groupPreview).toBeUndefined();
    await collection.previewSelectedGroup(1);
    expect(previews).toHaveLength(2);
  });

  it('keeps a snapshot across equal filters and blocks invalid controlled queries without recapturing', async () => {
    const filter = { kind: 'compare', property: 'name', operator: '=', value: 'A' } as const;
    let query = $state.raw<CollectionQuery>({ filter });
    let intent = $state.raw<RemoteGroupSelection | undefined>(undefined);
    const { collection, previews } = remoteGroups(
      {
        query: { value: () => query },
        groupSelection: { value: () => intent },
        onGroupSelectionChange: (next) => {
          intent = next;
        },
      },
      { ...ALL_CAPABILITIES, sorting: false },
    );
    collection.selectWholeGroup('G');
    const initial = collection.previewSelectedGroup(1);
    query = { filter: { ...filter } };
    flushSync();
    expect(previews[0]!.signal.aborted).toBe(false);
    previews[0]!.resolve({
      status: 'available',
      snapshot: 'scope-a',
      ids: ['A'],
      exhaustive: true,
    });
    await initial;

    const blocked = collection.previewSelectedGroup(1);
    query = { filter, sort: [{ columnId: 'name', direction: 'asc' }] };
    flushSync();
    expect(collection.error).toBeDefined();
    expect(collection.groupSelection).toBeUndefined();
    expect(previews[1]!.signal.aborted).toBe(true);
    previews[1]!.resolve({ status: 'expired' });
    await blocked;
    query = { filter };
    flushSync();
    const restored = collection.previewSelectedGroup(1);
    expect(previews[2]!.request.snapshot).toBe('scope-a');
    previews[2]!.resolve({
      status: 'available',
      snapshot: 'scope-a',
      ids: ['A'],
      exhaustive: true,
    });
    await restored;

    const nextScope = { filter: { ...filter, value: 'C' } };
    query = nextScope;
    intent = { groupKey: 'G', scope: nextScope, excludedIds: [] };
    flushSync();
    const replaced = collection.previewSelectedGroup(1);
    expect(previews[3]!.request).toEqual({
      groupKey: 'G',
      scope: nextScope,
      excludedIds: [],
      limit: 1,
    });
    previews[3]!.resolve({ status: 'unavailable' });
    await replaced;
  });

  it.each(['filter', 'clear'] as const)(
    'does not publish a stale group clear after the flat %s callback adopts a replacement',
    async (change) => {
      let intent = $state.raw<RemoteGroupSelection | undefined>(undefined);
      const groupChanges: (string | undefined)[] = [];
      const { collection, calls } = remoteGroups({
        query: { initial: { text: 'F' } },
        groupSelection: { value: () => intent },
        onGroupSelectionChange: (next) => {
          groupChanges.push(next?.groupKey);
          intent = next;
        },
        onSelectionChange: (next) => {
          if (next.selected.size === 0) {
            collection.selectWholeGroup('H');
          }
        },
      });
      calls[0]!.resolve(page(rec('A')));
      await settle();
      collection.select('A');
      collection.selectWholeGroup('G');
      if (change === 'filter') {
        collection.setQuery({ text: 'F2' });
      } else {
        collection.clearSelection();
      }
      expect(groupChanges).toEqual(['G', 'H']);
      expect(collection.groupSelection?.groupKey).toBe('H');
    },
  );

  it('keeps each previously retired controlled intent retired when its old filter returns', () => {
    const first: RemoteGroupSelection = { groupKey: 'G', scope: { text: 'F' }, excludedIds: [] };
    const second: RemoteGroupSelection = { groupKey: 'G', scope: { text: 'F2' }, excludedIds: [] };
    let value = $state.raw(first);
    const { collection, previews } = remoteGroups({
      query: { initial: { text: 'F' } },
      groupSelection: { value: () => value },
    });
    collection.setQuery({ text: 'F2' });
    value = second;
    flushSync();
    expect(collection.groupSelection).toBe(second);
    collection.setQuery({ text: 'F3' });
    value = first;
    collection.setQuery({ text: 'F' });
    expect(collection.groupSelection).toBeUndefined();
    expect(previews).toHaveLength(0);
  });

  it('refuses unsupported sources and client-only eligibility', async () => {
    const withoutCapability = connected({ selection: multiple }).collection;
    const { collection, previews } = remoteGroups({ isDisabled: () => false });
    expect(remoteGroups().collection.canPreviewGroupSelection).toBe(true);
    for (const candidate of [withoutCapability, collection]) {
      expect(candidate.canPreviewGroupSelection).toBe(false);
      candidate.selectWholeGroup('G');
      await candidate.previewSelectedGroup(1);
      expect(candidate.groupSelection).toBeUndefined();
      expect(candidate.groupPreview).toBeUndefined();
    }
    expect(previews).toHaveLength(0);
  });
});
