import { describe, expect, it } from 'vitest';

import { createRequestCoordinator, projectLoaded, UnsupportedQueryError } from '../src/index';
import type {
  CollectionPage,
  CoordinatorState,
  ResourceRecord,
  SourceCapabilities,
} from '../src/index';
import {
  ALL_CAPABILITIES,
  createControllableSource,
  createTestAbortHandle,
  drain,
} from './controllable-source';

type Value = { readonly name: string };
const rec = (id: string, parentId?: string): ResourceRecord<Value> => ({
  id,
  value: { name: id },
  ...(parentId === undefined ? {} : { parentId }),
});
const page = (...items: ResourceRecord<Value>[]): CollectionPage<Value> => ({ items });
const ids = (items: readonly ResourceRecord<Value>[]) => items.map((item) => item.id);

function setup(
  capabilities: SourceCapabilities = ALL_CAPABILITIES,
  options: { cooperative?: boolean; children?: boolean; childPageSize?: number } = {},
) {
  const { source, calls, open } = createControllableSource<Value>(capabilities, options);
  const coordinator = createRequestCoordinator({
    source,
    createAbortHandle: createTestAbortHandle,
    ...(options.childPageSize === undefined ? {} : { childPageSize: options.childPageSize }),
  });
  const seen: CoordinatorState<Value>[] = [];
  coordinator.subscribe((state) => seen.push(state));
  return { coordinator, calls, open, seen };
}

async function loadedRoots(...items: ResourceRecord<Value>[]) {
  const context = setup();
  context.coordinator.resume();
  context.calls[0]!.resolve(page(...items));
  await drain();
  return context;
}

describe('request coordinator', () => {
  it('drops a superseded root result that settles late', async () => {
    const { coordinator, calls, seen } = setup();
    coordinator.resume();
    coordinator.setQuery({ text: 'b' });
    calls[0]!.resolve(page(rec('stale')));
    await drain();
    expect(seen.some((state) => state.roots.items.length > 0)).toBe(false);
    expect([coordinator.state.roots.status, coordinator.state.revision]).toEqual(['loading', 0]);
    calls[1]!.resolve(page(rec('fresh')));
    await drain();
    expect([ids(coordinator.state.roots.items), coordinator.state.revision]).toEqual([
      ['fresh'],
      1,
    ]);
  });

  it('drops a superseded failure that settles late', async () => {
    const { coordinator, calls, seen } = setup();
    coordinator.resume();
    coordinator.setQuery({ text: 'b' });
    const count = seen.length;
    calls[0]!.reject(new Error('late'));
    await drain();
    expect([seen.length, coordinator.state.roots.status]).toEqual([count, 'loading']);
    calls[1]!.resolve(page(rec('fresh')));
    await drain();
    expect([ids(coordinator.state.roots.items), coordinator.state.revision]).toEqual([
      ['fresh'],
      1,
    ]);
  });

  it('keeps only the last of rapid query changes, whatever the settlement order', async () => {
    const { coordinator, calls } = setup();
    coordinator.resume();
    for (const text of ['a', 'ab', 'abc', 'abcd', 'abcde']) {
      coordinator.setQuery({ text });
    }
    for (const [i, call] of [...calls].reverse().entries()) {
      call.resolve(page(rec(`r${i}`)));
    }
    await drain();
    expect(ids(coordinator.state.roots.items)).toEqual(['r0']);
    expect(calls.filter((call) => call.signal.aborted).length).toBe(calls.length - 1);
    expect(coordinator.state.roots.itemsQuery).toEqual({ text: 'abcde' });
  });

  it('never reports an aborted load as an error', async () => {
    const { coordinator, seen } = setup(ALL_CAPABILITIES, { cooperative: true });
    coordinator.resume();
    coordinator.setQuery({ text: 'a' });
    coordinator.setQuery({ text: 'b' });
    await drain();
    expect(seen.some((state) => state.roots.status === 'error')).toBe(false);
    expect(coordinator.state.roots.status).toBe('loading');
  });

  it('loads two parents independently and reuses a pending or loaded list', async () => {
    const { coordinator, calls } = await loadedRoots(rec('a'), rec('b'));
    coordinator.loadChildren('a');
    coordinator.loadChildren('b');
    coordinator.loadChildren('a');
    expect(calls.map((call) => call.target)).toEqual([null, 'a', 'b']);
    calls[2]!.resolve(page(rec('b1', 'b')));
    calls[1]!.resolve(page(rec('a1', 'a')));
    await drain();
    coordinator.loadChildren('a');
    expect(calls.length).toBe(3);
    expect(ids(coordinator.state.children.get('a')!.items)).toEqual(['a1']);
    expect(ids(coordinator.state.children.get('b')!.items)).toEqual(['b1']);
  });

  it('asks for children with the scope and a cursor page when the source pages by cursor', async () => {
    const { coordinator, calls } = await loadedRoots(rec('a'));
    coordinator.setQuery({ text: 'x', page: { kind: 'offset', index: 1, size: 5 } });
    coordinator.loadChildren('a');
    expect(calls[2]!.query).toEqual({ text: 'x', page: { kind: 'cursor', size: 100 } });
  });

  it('marks children stale on a scope change but not on a page change', async () => {
    const { coordinator, calls } = await loadedRoots(rec('a'));
    coordinator.loadChildren('a');
    calls[1]!.resolve(page(rec('a1', 'a')));
    await drain();
    coordinator.setQuery({ page: { kind: 'offset', index: 2, size: 1 } });
    expect(coordinator.state.children.get('a')!.stale).toBe(false);
    coordinator.setQuery({ text: 'x', page: { kind: 'offset', index: 2, size: 1 } });
    expect(coordinator.state.children.get('a')).toMatchObject({ stale: true, status: 'loaded' });
    expect(ids(coordinator.state.children.get('a')!.items)).toEqual(['a1']);
  });

  const retirements = {
    'a query change': (c: ReturnType<typeof setup>['coordinator']) => c.setQuery({ text: 'x' }),
    'a subtree invalidation': (c: ReturnType<typeof setup>['coordinator']) => c.invalidate('a'),
    'a disconnect': (c: ReturnType<typeof setup>['coordinator']) => c.suspend(),
  };
  for (const [name, retireBy] of Object.entries(retirements)) {
    for (const settle of ['success', 'failure'] as const) {
      it(`retires a pending child across ${name}, ignoring its late ${settle}`, async () => {
        const { coordinator, calls, open, seen } = await loadedRoots(rec('a'));
        coordinator.loadChildren('a');
        const pending = calls[1]!;
        retireBy(coordinator);
        expect(pending.signal.aborted).toBe(true);
        const loading = coordinator.state.children.get('a')!.status === 'loading';
        expect(loading).toBe(open().some((call) => call.target === 'a'));
        const count = seen.length;
        if (settle === 'success') {
          pending.resolve(page(rec('late', 'a')));
        } else {
          pending.reject(new Error('late'));
        }
        await drain();
        expect(seen.length).toBe(count);
        expect(coordinator.state.children.get('a')!.items).toEqual([]);
      });
    }
  }

  it("cancels a collapsed parent's loads and its descendants' but not other parents", async () => {
    const { coordinator, calls } = await loadedRoots(rec('a'), rec('b'));
    coordinator.loadChildren('a');
    calls[1]!.resolve(page(rec('a1', 'a')));
    await drain();
    coordinator.loadChildren('a1');
    coordinator.loadChildren('b');
    const [nested, other] = [calls[2]!, calls[3]!];
    coordinator.cancelChildren('a');
    expect([nested.signal.aborted, other.signal.aborted]).toEqual([true, false]);
    nested.resolve(page(rec('late', 'a1')));
    other.resolve(page(rec('b1', 'b')));
    await drain();
    expect(coordinator.state.children.get('a1')).toMatchObject({ status: 'idle', items: [] });
    expect(ids(coordinator.state.children.get('a')!.items)).toEqual(['a1']);
    expect(ids(coordinator.state.children.get('b')!.items)).toEqual(['b1']);
    coordinator.loadChildren('a1');
    expect(calls.length).toBe(5);
  });

  it('refuses query parts the source does not declare', () => {
    const none: SourceCapabilities = {
      ...ALL_CAPABILITIES,
      textSearch: false,
      filtering: false,
      sorting: false,
      paging: ['cursor'],
    };
    const { coordinator } = setup(none);
    expect(() => coordinator.setQuery({ text: 'a' })).toThrow(UnsupportedQueryError);
    expect(() => coordinator.setQuery({ sort: [{ columnId: 'n', direction: 'asc' }] })).toThrow(
      'sort',
    );
    expect(() => coordinator.setQuery({ page: { kind: 'offset', index: 1, size: 2 } })).toThrow(
      'page',
    );
    const { source } = createControllableSource<Value>(none);
    expect(() =>
      createRequestCoordinator({
        source,
        createAbortHandle: createTestAbortHandle,
        query: { filter: { kind: 'text', text: 'x' } },
      }),
    ).toThrow('filter');
  });

  it('keeps the previous items on a failure and leaves other targets alone until retried', async () => {
    const { coordinator, calls } = await loadedRoots(rec('a'), rec('b'));
    coordinator.loadChildren('b');
    calls[1]!.resolve(page(rec('b1', 'b')));
    await drain();
    coordinator.reload();
    calls[2]!.reject(new Error('down'));
    await drain();
    expect(coordinator.state.roots).toMatchObject({ status: 'error', error: new Error('down') });
    expect(ids(coordinator.state.roots.items)).toEqual(['a', 'b']);
    expect(coordinator.state.children.get('b')!.status).toBe('loaded');
    coordinator.retry();
    calls[3]!.resolve(page(rec('c')));
    await drain();
    expect([coordinator.state.roots.status, ids(coordinator.state.roots.items)]).toEqual([
      'loaded',
      ['c'],
    ]);
  });

  it('retries a superseded error once and waits for retry under the same query', async () => {
    const { coordinator, calls } = await loadedRoots(rec('a'));
    coordinator.loadChildren('a');
    calls[1]!.reject(new Error('down'));
    await drain();
    coordinator.loadChildren('a');
    expect(calls.length).toBe(2);
    coordinator.setQuery({ text: 'x' });
    coordinator.loadChildren('a');
    expect(calls.length).toBe(4);
    calls[3]!.reject(new Error('still down'));
    await drain();
    coordinator.loadChildren('a');
    expect(calls.length).toBe(4);
  });

  it('appends a continuation, coalesces repeats, and retries the failed cursor', async () => {
    const context = setup(ALL_CAPABILITIES, { childPageSize: 2 });
    const { coordinator, calls } = context;
    coordinator.resume();
    calls[0]!.resolve(page(rec('a')));
    await drain();
    coordinator.loadChildren('a');
    calls[1]!.resolve({ items: [rec('a1', 'a'), rec('a2', 'a')], nextCursor: 'c2' });
    await drain();
    coordinator.loadMoreChildren('a');
    coordinator.loadMoreChildren('a');
    calls[2]!.reject(new Error('down'));
    await drain();
    expect(coordinator.state.children.get('a')).toMatchObject({
      status: 'error',
      continuationFailed: true,
      nextCursor: 'c2',
    });
    coordinator.retry('a');
    calls[3]!.resolve(page(rec('a3', 'a')));
    await drain();
    expect(calls.slice(1).map((call) => call.query.page)).toEqual([
      { kind: 'cursor', size: 2 },
      { kind: 'cursor', size: 2, cursor: 'c2' },
      { kind: 'cursor', size: 2, cursor: 'c2' },
    ]);
    expect(ids(coordinator.state.children.get('a')!.items)).toEqual(['a1', 'a2', 'a3']);
  });

  it('invalidates one subtree or everything', async () => {
    const { coordinator, calls } = await loadedRoots(rec('a'), rec('b'));
    coordinator.loadChildren('a');
    coordinator.loadChildren('b');
    calls[1]!.resolve(page(rec('a1', 'a')));
    calls[2]!.resolve(page(rec('b1', 'b')));
    await drain();
    coordinator.loadChildren('a1');
    calls[3]!.resolve(page(rec('a11', 'a1')));
    await drain();
    coordinator.invalidate('a');
    expect(calls.map((call) => call.target).slice(4)).toEqual(['a']);
    expect(coordinator.state.children.get('a1')!.stale).toBe(true);
    expect(coordinator.state.children.get('b')!.stale).toBe(false);
    coordinator.invalidate();
    expect(calls.map((call) => call.target).slice(5)).toEqual([null]);
    expect(coordinator.state.children.get('b')!.stale).toBe(true);
  });

  it('changes the revision only when a root page replaces the roots', async () => {
    const { coordinator, calls } = await loadedRoots(rec('a'));
    const revision = () => coordinator.state.revision;
    expect(revision()).toBe(1);
    coordinator.setQuery({ text: 'x' });
    expect(revision()).toBe(1);
    calls[1]!.reject(new Error('down'));
    await drain();
    expect(revision()).toBe(1);
    coordinator.reload();
    coordinator.setQuery({ text: 'y' });
    calls[2]!.resolve(page(rec('late')));
    await drain();
    expect(revision()).toBe(1);
    calls[3]!.resolve(page(rec('y')));
    await drain();
    expect(revision()).toBe(2);
    coordinator.loadChildren('y');
    calls[4]!.resolve(page(rec('y1', 'y')));
    await drain();
    expect(revision()).toBe(2);
    coordinator.reload();
    calls[5]!.resolve(page(rec('y')));
    await drain();
    expect(revision()).toBe(3);
  });

  it('starts nothing until resumed, and starts idle or stale roots on every resume', async () => {
    const { coordinator, calls } = setup();
    coordinator.loadChildren('a');
    coordinator.reload();
    coordinator.invalidate();
    coordinator.retry();
    expect(calls.length).toBe(0);
    coordinator.resume();
    expect(calls.length).toBe(1);
    coordinator.suspend();
    expect([calls[0]!.signal.aborted, coordinator.state.roots.status]).toEqual([true, 'idle']);
    coordinator.resume();
    expect(calls.length).toBe(2);
    calls[1]!.resolve(page(rec('a')));
    await drain();
    coordinator.suspend();
    coordinator.resume();
    expect(calls.length).toBe(2);
  });

  it('drops repeated and cyclic ids from a page', async () => {
    const { coordinator, calls } = await loadedRoots(rec('a'), rec('b'));
    coordinator.loadChildren('a');
    calls[1]!.resolve(page(rec('a1', 'a'), rec('a'), rec('b'), rec('a1', 'a')));
    await drain();
    coordinator.loadChildren('a1');
    calls[2]!.resolve(page(rec('a', 'a1'), rec('a11', 'a1')));
    await drain();
    expect(coordinator.state.children.get('a')).toMatchObject({ dropped: ['a', 'b', 'a1'] });
    expect(coordinator.state.children.get('a1')).toMatchObject({ dropped: ['a'] });
    const rows = projectLoaded(coordinator.state, new Set(['a', 'a1']));
    expect(rows.map((row) => [row.record.id, row.depth])).toEqual([
      ['a', 0],
      ['a1', 1],
      ['a11', 2],
      ['b', 0],
    ]);
  });

  it('exposes counts only when the source declares them and the page reports them', async () => {
    const { coordinator, calls } = setup({ ...ALL_CAPABILITIES, totalCount: false });
    coordinator.resume();
    calls[0]!.resolve({ items: [rec('a')], totalCount: 9, matchingCount: 1 });
    await drain();
    expect(coordinator.state.roots.totalCount).toBeUndefined();
    expect(coordinator.state.roots.matchingCount).toBe(1);
  });

  it('publishes nothing after dispose and leaves no request open', async () => {
    const { coordinator, calls, open, seen } = await loadedRoots(rec('a'));
    coordinator.loadChildren('a');
    coordinator.reload();
    coordinator.dispose();
    expect(open()).toEqual([]);
    const count = seen.length;
    for (const call of calls) {
      call.resolve(page(rec('late')));
    }
    await drain();
    coordinator.setQuery({ text: 'x' });
    coordinator.resume();
    expect([seen.length, calls.length]).toEqual([count, 3]);
  });

  async function failedContinuation() {
    const context = setup(ALL_CAPABILITIES, { childPageSize: 2 });
    const { coordinator, calls } = context;
    coordinator.resume();
    calls[0]!.resolve(page(rec('a')));
    await drain();
    coordinator.loadChildren('a');
    calls[1]!.resolve({ items: [rec('a1', 'a'), rec('a2', 'a')], nextCursor: 'c2' });
    await drain();
    coordinator.loadMoreChildren('a');
    calls[2]!.reject(new Error('down'));
    await drain();
    return context;
  }

  it('restarts a failed continuation at page one once the scope has changed', async () => {
    const { coordinator, calls } = await failedContinuation();
    coordinator.setQuery({ text: 'x' });
    coordinator.retry('a');
    const retried = calls.find((call, i) => i > 2 && call.target === 'a')!;
    expect(retried.query.page).toEqual({ kind: 'cursor', size: 2 });
    retried.resolve(page(rec('a9', 'a')));
    await drain();
    expect(ids(coordinator.state.children.get('a')!.items)).toEqual(['a9']);
  });

  it('resumes a retry deferred while suspended at the failed cursor', async () => {
    const { coordinator, calls } = await failedContinuation();
    coordinator.suspend();
    coordinator.retry('a');
    coordinator.resume();
    coordinator.loadChildren('a');
    expect(calls[3]!.query.page).toEqual({ kind: 'cursor', size: 2, cursor: 'c2' });
    calls[3]!.resolve(page(rec('a3', 'a')));
    await drain();
    expect(ids(coordinator.state.children.get('a')!.items)).toEqual(['a1', 'a2', 'a3']);
  });

  it('ends disposal disconnected, with every pending target restored', async () => {
    const { coordinator, seen } = await loadedRoots(rec('a'));
    coordinator.loadChildren('a');
    coordinator.reload();
    const count = seen.length;
    coordinator.dispose();
    expect([
      coordinator.state.connected,
      coordinator.state.roots.status,
      coordinator.state.children.get('a')!.status,
      seen.length,
    ]).toEqual([false, 'loaded', 'idle', count]);
  });

  it('treats an active request aborted from outside as cancelled, whatever it settles with', async () => {
    const handles: ReturnType<typeof createTestAbortHandle>[] = [];
    const { source, calls } = createControllableSource<Value>();
    const coordinator = createRequestCoordinator({
      source,
      createAbortHandle: () => {
        const handle = createTestAbortHandle();
        handles.push(handle);
        return handle;
      },
    });
    coordinator.resume();
    handles[0]!.abort();
    calls[0]!.reject(new Error('aborted'));
    await drain();
    expect([coordinator.state.roots.status, coordinator.state.roots.error]).toEqual([
      'idle',
      undefined,
    ]);
    coordinator.reload();
    handles[1]!.abort();
    calls[1]!.resolve(page(rec('late')));
    await drain();
    expect([coordinator.state.roots.status, coordinator.state.revision]).toEqual(['idle', 0]);
  });

  it('ignores a stray cursor from a source that does not page by cursor', async () => {
    const offsetOnly = { ...ALL_CAPABILITIES, paging: ['offset' as const] };
    const { coordinator, calls } = setup(offsetOnly);
    coordinator.resume();
    calls[0]!.resolve(page(rec('a')));
    await drain();
    coordinator.loadChildren('a');
    calls[1]!.resolve({ items: [rec('a1', 'a')], nextCursor: 'c2' });
    await drain();
    coordinator.loadMoreChildren('a');
    expect([coordinator.state.children.get('a')!.nextCursor, calls.length]).toEqual([undefined, 2]);
  });

  it('lets a fresh page hold a resource that an earlier result placed elsewhere', async () => {
    const { coordinator, calls } = await loadedRoots(rec('a'));
    coordinator.loadChildren('a');
    calls[1]!.resolve(page(rec('b', 'a')));
    await drain();
    coordinator.setQuery({ text: 'x' });
    calls[2]!.resolve(page(rec('b')));
    await drain();
    expect([ids(coordinator.state.roots.items), coordinator.state.roots.dropped]).toEqual([
      ['b'],
      [],
    ]);
  });

  it('refuses text that local normalization would erase when the source cannot search', () => {
    const { coordinator } = setup({ ...ALL_CAPABILITIES, textSearch: false });
    expect(() => coordinator.setQuery({ text: '\u0301' })).toThrow(UnsupportedQueryError);
  });

  it('removes a moved resource from its earlier parent when a fresh page places it', async () => {
    const { coordinator, calls } = await loadedRoots(rec('A'));
    coordinator.loadChildren('A');
    calls[1]!.resolve(page(rec('B', 'A')));
    await drain();
    coordinator.setQuery({ text: 'x' });
    calls[2]!.resolve(page(rec('A'), rec('B')));
    await drain();
    expect([
      ids(coordinator.state.roots.items),
      coordinator.state.children.get('A')!.items,
    ]).toEqual([['A', 'B'], []]);
    coordinator.loadChildren('B');
    calls[3]!.resolve(page(rec('A', 'B')));
    await drain();
    expect(coordinator.state.children.get('B')).toMatchObject({ dropped: ['A'] });
  });

  it('lets a fresh page outrank an invalidated list whose refresh failed', async () => {
    const { coordinator, calls } = await loadedRoots(rec('A'));
    coordinator.loadChildren('A');
    calls[1]!.resolve(page(rec('B', 'A')));
    await drain();
    coordinator.invalidate('A');
    calls[2]!.reject(new Error('down'));
    await drain();
    coordinator.reload();
    calls[3]!.resolve(page(rec('A'), rec('B')));
    await drain();
    expect(ids(coordinator.state.roots.items)).toEqual(['A', 'B']);
  });

  it('starts a child list at page one after its scope changes and changes back', async () => {
    const { coordinator, calls } = await failedContinuation();
    coordinator.setQuery({ text: 'x' });
    coordinator.setQuery({});
    coordinator.loadChildren('a');
    expect(calls.at(-1)!.query.page).toEqual({ kind: 'cursor', size: 2 });
  });

  it('keeps a query value of its own, whatever the caller does to the object it passed', async () => {
    const { coordinator, calls } = await loadedRoots(rec('a'));
    const mutable = { text: 'old' };
    coordinator.setQuery(mutable);
    mutable.text = 'new';
    coordinator.setQuery(mutable);
    calls[1]!.resolve(page(rec('o')));
    await drain();
    expect([calls[1]!.query.text, calls[2]!.query.text]).toEqual(['old', 'new']);
    expect(coordinator.state.roots.itemsQuery).toEqual({});
  });

  it('starts a continuation asked for while suspended once it resumes', async () => {
    const context = setup(ALL_CAPABILITIES, { childPageSize: 2 });
    const { coordinator, calls } = context;
    coordinator.resume();
    calls[0]!.resolve(page(rec('a')));
    await drain();
    coordinator.loadChildren('a');
    calls[1]!.resolve({ items: [rec('a1', 'a')], nextCursor: 'c2' });
    await drain();
    coordinator.suspend();
    coordinator.loadMoreChildren('a');
    expect(calls.length).toBe(2);
    coordinator.resume();
    expect(calls[2]!.query.page).toEqual({ kind: 'cursor', size: 2, cursor: 'c2' });
    calls[2]!.resolve(page(rec('a2', 'a')));
    await drain();
    expect(ids(coordinator.state.children.get('a')!.items)).toEqual(['a1', 'a2']);
  });

  it('stops notifying when a listener disposes the coordinator', () => {
    const { source } = createControllableSource<Value>();
    const coordinator = createRequestCoordinator({
      source,
      createAbortHandle: createTestAbortHandle,
    });
    const later: unknown[] = [];
    coordinator.subscribe(() => coordinator.dispose());
    coordinator.subscribe((state) => later.push(state));
    coordinator.resume();
    expect(later).toEqual([]);
  });

  it('preserves placement duplicate detection when returning to an earlier query', async () => {
    const { coordinator, calls } = await loadedRoots(rec('a'), rec('b'));
    coordinator.loadChildren('a');
    calls[1]!.resolve(page(rec('x', 'a')));
    await drain();
    coordinator.setQuery({ text: 'other' });
    coordinator.setQuery({});
    calls[3]!.resolve(page(rec('a'), rec('b')));
    await drain();
    coordinator.loadChildren('b');
    calls[4]!.resolve(page(rec('x', 'b')));
    await drain();
    expect(ids(coordinator.state.children.get('b')!.items)).toEqual([]);
    expect(coordinator.state.children.get('b')!.dropped).toEqual(['x']);
  });
});
