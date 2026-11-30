import type {
  CollectionPage,
  CollectionQuery,
  ResourceRecord,
  SourceCapabilities,
} from '@wolfmcnally/hielo-core';
import { flushSync } from 'svelte';
import { afterEach, expect, it } from 'vitest';

import {
  ALL_CAPABILITIES,
  createControllableSource,
  createTestAbortHandle,
  drain,
} from '../../core/test/controllable-source';
import { createResourceCollection } from '../src/lib/state/index';

type Value = { readonly n: number };
const UNCOUNTED: SourceCapabilities = {
  ...ALL_CAPABILITIES,
  paging: ['offset'],
  totalCount: false,
  matchingCount: false,
};

const cleanups: (() => void)[] = [];
afterEach(() => {
  while (cleanups.length > 0) cleanups.pop()!();
});

/** A connected remote offset collection of page size 5 whose source never reports a count. */
function listing(capabilities = UNCOUNTED, index = 1) {
  const { source, calls } = createControllableSource<Value>(capabilities);
  // Each root request's promise, so a test can act right after the controller sees a reply.
  const requests: Promise<CollectionPage<Value>>[] = [];
  const collection = createResourceCollection<Value>({
    source: {
      ...source,
      loadRoots: (query, signal) => {
        const request = source.loadRoots(query, signal);
        requests.push(request);
        return request;
      },
    },
    createAbortHandle: createTestAbortHandle,
    query: { initial: { page: { kind: 'offset', index, size: 5 } } },
  });
  cleanups.push(collection.connect());
  flushSync();
  const items = (count: number): CollectionPage<Value> => ({
    items: Array.from({ length: count }, (_, at): ResourceRecord<Value> => ({
      id: `${calls.length}-${at}`,
      value: { n: at },
    })),
  });
  /** Answers the latest request with `count` items, or `extra` fields, and settles. */
  async function answer(count: number, extra: Partial<CollectionPage<Value>> = {}) {
    calls.at(-1)!.resolve({ ...items(count), ...extra });
    await drain();
    flushSync();
  }
  async function next(count: number) {
    collection.nextPage();
    flushSync();
    await answer(count);
  }
  const frontier = () => collection.pageFrontier;
  return { collection, calls, requests, answer, next, frontier };
}

it('advances one confirmed page per full reply, ends on a short one and keeps that end', async () => {
  const { collection, answer, next, frontier } = listing();
  expect(frontier()).toEqual({ confirmed: 0, exhausted: false });
  await answer(5);
  expect(frontier()).toEqual({ confirmed: 1, exhausted: false });
  for (let page = 2; page <= 4; page += 1) await next(5);
  expect(frontier()).toEqual({ confirmed: 4, exhausted: false });
  await next(3);
  expect(frontier()).toEqual({ confirmed: 5, exhausted: true });
  collection.goToPage(2);
  flushSync();
  await answer(5);
  expect(frontier()).toEqual({ confirmed: 5, exhausted: true });
});

it('ends just before an empty probe and keeps that end when the full last page is revisited', async () => {
  const { collection, answer, next, frontier } = listing();
  await answer(5);
  for (let page = 2; page <= 5; page += 1) await next(5);
  await next(0);
  expect([collection.pageIndex, frontier()]).toEqual([6, { confirmed: 5, exhausted: true }]);
  collection.previousPage();
  flushSync();
  await answer(5);
  expect(frontier()).toEqual({ confirmed: 5, exhausted: true });
  // A full page beyond that end (the listing grew) reopens it.
  collection.goToPage(6);
  flushSync();
  await answer(5);
  expect(frontier()).toEqual({ confirmed: 6, exhausted: false });
});

it('ends on an empty first page', async () => {
  const { answer, frontier } = listing();
  await answer(0);
  expect(frontier()).toEqual({ confirmed: 1, exhausted: true });
});

it('counts a reply that settles before an immediate move to the next page', async () => {
  const { collection, requests, answer, next, frontier } = listing();
  await answer(5);
  for (let page = 2; page <= 4; page += 1) await next(5);
  collection.nextPage();
  flushSync();
  // Next follows page 5's reply at once, before any effect runs.
  void requests.at(-1)!.then(() => collection.nextPage());
  await answer(5);
  await answer(0);
  expect([collection.pageIndex, frontier()]).toEqual([6, { confirmed: 5, exhausted: true }]);
});

it('never invents an end from an empty page further out', async () => {
  const deep = listing(UNCOUNTED, 4);
  await deep.answer(0);
  expect(deep.frontier()).toEqual({ confirmed: 0, exhausted: false });

  const { collection, answer, next, frontier } = listing();
  await answer(5);
  await next(5);
  collection.goToPage(6);
  flushSync();
  await answer(0);
  expect(frontier()).toEqual({ confirmed: 2, exhausted: false });
});

it('follows a listing that shrinks under the same query', async () => {
  const { collection, calls, answer, next, frontier } = listing();
  await answer(5);
  for (let page = 2; page <= 4; page += 1) await next(5);
  collection.goToPage(3);
  flushSync();
  await answer(0);
  expect(frontier()).toEqual({ confirmed: 2, exhausted: false });
  // Reconnecting re-reads the same reply; it is not counted twice.
  cleanups.pop()!();
  cleanups.push(collection.connect());
  flushSync();
  expect([calls.length, frontier()]).toEqual([5, { confirmed: 2, exhausted: false }]);

  // A short page below the confirmed pages retires the higher ones.
  const short = listing();
  await short.answer(5);
  for (let page = 2; page <= 4; page += 1) await short.next(5);
  short.collection.goToPage(2);
  flushSync();
  await short.answer(2);
  expect(short.frontier()).toEqual({ confirmed: 2, exhausted: true });
});

it('confirms nothing while a page is pending or failed, and confirms it once a retry lands', async () => {
  const { collection, calls, answer, next, frontier } = listing();
  await answer(5);
  await next(5);
  collection.nextPage();
  flushSync();
  expect([collection.pageIndex, collection.rows.length, frontier()]).toEqual([
    3,
    5,
    { confirmed: 2, exhausted: false },
  ]);
  calls.at(-1)!.reject(new Error('offline'));
  await drain();
  flushSync();
  expect([collection.status, frontier()]).toEqual(['error', { confirmed: 2, exhausted: false }]);
  collection.retry();
  flushSync();
  await answer(5);
  expect(frontier()).toEqual({ confirmed: 3, exhausted: false });
});

it('starts again for a new search, filter, sort or page size, a reload or an invalidation', async () => {
  const { collection, answer, next, frontier } = listing();
  await answer(5);
  await next(5);
  const base = collection.query;
  const changes: CollectionQuery[] = [
    { ...base, text: 'a' },
    { ...base, filter: { kind: 'compare', property: 'n', operator: '=', value: 1 } },
    { ...base, sort: [{ columnId: 'n', direction: 'desc' }] },
    { ...base, page: { kind: 'offset', index: 2, size: 10 } },
  ];
  for (const query of changes) {
    collection.setQuery(base);
    flushSync();
    await answer(5);
    expect(frontier()).toEqual({ confirmed: 2, exhausted: false });
    collection.setQuery(query);
    flushSync();
    expect(frontier()).toEqual({ confirmed: 0, exhausted: false });
    await answer(5);
  }
  collection.setQuery(base);
  flushSync();
  await answer(5);
  collection.reload();
  flushSync();
  expect(frontier()).toEqual({ confirmed: 0, exhausted: false });
  await answer(5);
  expect(frontier()).toEqual({ confirmed: 2, exhausted: false });
  collection.invalidate();
  flushSync();
  expect(frontier()).toEqual({ confirmed: 0, exhausted: false });
});

it('never revives a retired listing when its query returns before any reply', async () => {
  const { collection, answer, next, frontier } = listing();
  await answer(5);
  for (let page = 2; page <= 4; page += 1) await next(5);
  await next(2);
  const a = collection.query;
  expect(frontier()).toEqual({ confirmed: 5, exhausted: true });
  for (const b of [
    { ...a, text: 'b', page: { kind: 'offset', index: 1, size: 5 } },
    { ...a, page: { kind: 'offset', index: 1, size: 10 } },
  ] satisfies CollectionQuery[]) {
    // Both replacement requests stay held.
    collection.setQuery(b);
    flushSync();
    collection.setQuery(a);
    flushSync();
    expect(frontier()).toEqual({ confirmed: 0, exhausted: false });
    await answer(2);
    expect(frontier()).toEqual({ confirmed: 5, exhausted: true });
  }
});

it('never confirms a page from a reply to a query that is no longer effective', async () => {
  const { source, calls } = createControllableSource<Value>(UNCOUNTED);
  let query = $state<CollectionQuery>({ page: { kind: 'offset', index: 1, size: 5 } });
  const collection = createResourceCollection<Value>({
    source,
    createAbortHandle: createTestAbortHandle,
    query: { value: () => query },
  });
  cleanups.push(collection.connect());
  flushSync();
  const full = { items: Array.from({ length: 5 }, (_, at) => ({ id: `${at}`, value: { n: at } })) };
  calls.at(-1)!.resolve(full);
  await drain();
  flushSync();
  query = { page: { kind: 'offset', index: 2, size: 5 } };
  flushSync();
  // Page 2's reply settles after the controlled query has already moved on to page 3.
  calls.at(-1)!.resolve(full);
  query = { page: { kind: 'offset', index: 3, size: 5 } };
  await drain();
  expect(collection.pageFrontier!.confirmed).toBeLessThan(3);
});

it('ignores a late reply from a retired search', async () => {
  const { collection, calls, answer, next, frontier } = listing();
  await answer(5);
  await next(5);
  collection.nextPage();
  flushSync();
  const retired = calls.at(-1)!;
  collection.setQuery({
    ...collection.query,
    text: 'b',
    page: { kind: 'offset', index: 1, size: 5 },
  });
  flushSync();
  await answer(5);
  retired.resolve({ items: [{ id: 'late', value: { n: 0 } }] });
  await drain();
  flushSync();
  expect(frontier()).toEqual({ confirmed: 1, exhausted: false });
});

it('drops every guess once a count is known, and starts afresh if counts stop', async () => {
  const counted = listing({ ...UNCOUNTED, matchingCount: true });
  await counted.answer(5);
  for (let page = 2; page <= 4; page += 1) await counted.next(5);
  expect(counted.frontier()).toEqual({ confirmed: 4, exhausted: false });
  counted.collection.goToPage(2);
  flushSync();
  await counted.answer(5, { matchingCount: 40 });
  expect(counted.frontier()).toBeUndefined();
  counted.collection.goToPage(3);
  flushSync();
  await counted.answer(5);
  expect(counted.frontier()).toEqual({ confirmed: 3, exhausted: false });
  counted.collection.goToPage(1);
  flushSync();
  await counted.answer(5);
  expect(counted.frontier()).toEqual({ confirmed: 3, exhausted: false });

  const local = createResourceCollection<Value>({
    local: {
      records: () => [{ id: 'a', value: { n: 1 } }],
      access: { searchable: () => [], property: () => undefined },
      columns: {},
    },
    query: { initial: { page: { kind: 'offset', index: 1, size: 5 } } },
  });
  expect(local.pageFrontier).toBeUndefined();
});
