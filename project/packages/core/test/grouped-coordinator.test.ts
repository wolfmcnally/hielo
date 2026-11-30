import { describe, expect, it } from 'vitest';

import { cloneQuery, createGroupedRequestCoordinator, UnsupportedQueryError } from '../src/index';
import type {
  AbortSignalLike,
  CollectionQuery,
  GroupedResourceSource,
  ResourceGroupChildrenRequest,
  ResourceGroupChildrenResult,
  ResourceGroupItem,
  ResourceGroupPage,
  SourceCapabilities,
} from '../src/index';
import { ALL_CAPABILITIES, createTestAbortHandle, drain } from './controllable-source';

type Call<Args, Reply> = {
  args: Args;
  signal: AbortSignalLike;
  resolve(reply: Reply): void;
  reject(error: unknown): void;
};

function loader<Args, Reply>(calls: Call<Args, Reply>[]) {
  return (args: Args, signal: AbortSignalLike) =>
    new Promise<Reply>((resolve, reject) => calls.push({ args, signal, resolve, reject }));
}

const group = (key: string): Extract<ResourceGroupItem<string>, { kind: 'group' }> => ({
  kind: 'group',
  group: { key, label: key },
});
const resource = (id: string): ResourceGroupItem<string> => ({
  kind: 'resource',
  record: { id, value: id },
});

function fixture(query?: CollectionQuery, capabilities: SourceCapabilities = ALL_CAPABILITIES) {
  const roots: Call<CollectionQuery, ResourceGroupPage>[] = [];
  const children: Call<ResourceGroupChildrenRequest, ResourceGroupChildrenResult<string>>[] = [];
  const source: GroupedResourceSource<string> = {
    loadGroupPage: loader(roots),
    loadGroupChildren: loader(children),
  };
  const coordinator = createGroupedRequestCoordinator({
    source,
    capabilities,
    createAbortHandle: createTestAbortHandle,
    ...(query === undefined ? {} : { query }),
  });
  const rows = () => coordinator.state.rows.map((row) => row.key);
  const page = (keys: string[], snapshot = 'page') => ({
    snapshot,
    groups: keys.map((key) => group(key).group),
  });
  const available = (
    items: ResourceGroupItem<string>[],
    nextCursor?: string,
  ): ResourceGroupChildrenResult<string> => ({
    status: 'available',
    items,
    ...(nextCursor === undefined ? {} : { nextCursor }),
  });
  return { coordinator, roots, children, rows, page, available };
}

describe('grouped request coordinator', () => {
  it('refuses a query part the source does not declare, as the resource coordinator does', async () => {
    // It once forwarded any query to the provider, so the same unsupported sort was an error
    // from one coordinator and a silent provider call from the other.
    const unsorted = { ...ALL_CAPABILITIES, sorting: false };
    const sorted: CollectionQuery = { sort: [{ columnId: 'name', direction: 'asc' }] };
    expect(() => fixture(sorted, unsorted)).toThrow(UnsupportedQueryError);

    const { coordinator, roots } = fixture({ text: 'scope' }, unsorted);
    coordinator.resume();
    await drain();
    expect(() => coordinator.setQuery(sorted)).toThrow(UnsupportedQueryError);
    await drain();
    expect(coordinator.state.query).toEqual({ text: 'scope' });
    expect(roots, 'the refused query reached the provider').toHaveLength(1);
  });

  it('retires same-query refresh generations even if the provider repeats the snapshot', async () => {
    const { coordinator, roots, children, rows, page, available } = fixture({ text: 'scope' });
    coordinator.setExpanded(new Set(['a']));
    coordinator.resume();
    await drain();
    coordinator.reload();
    await drain();
    expect(roots[0]!.signal.aborted).toBe(true);
    roots[1]!.resolve(page(['a']));
    await drain();
    expect(coordinator.state.revision).toBe(1);
    roots[0]!.resolve(page(['stale']));
    await drain();
    expect(rows()).toEqual(['#classification:a']);

    const old = children[0]!;
    old.signal.addEventListener('abort', () => {
      expect(coordinator.state.rows).toEqual([]);
      expect(coordinator.state.children.size).toBe(0);
    });
    coordinator.reload();
    await drain();
    roots[2]!.resolve(page(['a']));
    await drain();
    expect(old.signal.aborted).toBe(true);
    expect(children[1]!.args).toEqual(old.args);
    children[1]!.resolve(available([resource('current')]));
    await drain();
    old.resolve({ status: 'expired' });
    await drain();
    expect(rows()).toEqual(['#classification:a', '=current']);
    expect(coordinator.state.rootStatus).toBe('loaded');
    expect(coordinator.state.revision).toBe(2);
    coordinator.setQuery(cloneQuery({ text: 'scope' }));
    await drain();
    expect(roots).toHaveLength(3);
  });

  it('retires a child reparented to another visible branch and never accepts old results', async () => {
    const { coordinator, roots, children, rows, page, available } = fixture();
    coordinator.setExpanded(new Set(['a', 'b', 'nested']));
    coordinator.resume();
    await drain();
    roots[0]!.resolve(page(['a', 'b']));
    await drain();
    children[0]!.resolve(available([group('nested')]));
    children[1]!.resolve(available([group('nested')]));
    await drain();
    const old = children[2]!;
    expect(old.args.groupKey).toBe('nested');
    coordinator.setExpanded(new Set(['b', 'nested']));
    await drain();
    expect(old.signal.aborted).toBe(true);
    expect(children[3]!.args).toEqual(old.args);
    expect(
      coordinator.state.rows.find((row) => row.key === '#classification:nested'),
    ).toMatchObject({
      parentGroupKey: 'b',
    });
    children[3]!.resolve(available([resource('under-b')]));
    old.resolve(available([resource('under-a')]));
    await drain();
    expect(rows()).toEqual([
      '#classification:a',
      '#classification:b',
      '#classification:nested',
      '=under-b',
    ]);
  });

  it('cancels a hidden descendant and starts anew on re-expansion without dropping settled ancestors', async () => {
    const { coordinator, roots, children, rows, page, available } = fixture();
    coordinator.setExpanded(new Set(['a', 'nested']));
    coordinator.resume();
    await drain();
    roots[0]!.resolve(page(['a']));
    await drain();
    children[0]!.resolve(available([group('nested')]));
    await drain();
    coordinator.setExpanded(new Set(['nested']));
    await drain();
    expect(children[1]!.signal.aborted).toBe(true);
    expect(rows()).toEqual(['#classification:a']);
    coordinator.setExpanded(new Set(['a', 'nested']));
    await drain();
    expect(children.map(({ args }) => args.groupKey)).toEqual(['a', 'nested', 'nested']);
    children[1]!.reject(new Error('obsolete'));
    children[2]!.resolve(available([resource('visible')]));
    await drain();
    expect(rows()).toEqual(['#classification:a', '#classification:nested', '=visible']);
  });

  it('appends only accepted child continuations, retries a failed cursor and rejects cursor loops', async () => {
    const { coordinator, roots, children, rows, page, available } = fixture();
    coordinator.resume();
    coordinator.setExpanded(new Set(['a']));
    await drain();
    roots[0]!.resolve(page(['a']));
    await drain();
    children[0]!.resolve(available([resource('first')], 'c1'));
    await drain();
    coordinator.loadMore('a');
    coordinator.loadMore('a');
    await drain();
    expect(children).toHaveLength(2);
    expect(children[1]!.args.cursor).toBe('c1');
    children[1]!.reject(new Error('offline'));
    await drain();
    expect(coordinator.state.children.get('a')?.status).toBe('error');
    expect(rows()).toEqual(['#classification:a', '=first']);
    coordinator.retryGroup('a');
    await drain();
    expect(children[2]!.args.cursor).toBe('c1');
    children[2]!.resolve(available([resource('second')], 'c2'));
    await drain();
    coordinator.loadMore('a');
    await drain();
    expect(children[3]!.args.cursor).toBe('c2');
    children[3]!.resolve(available([resource('malformed')], 'c1'));
    await drain();
    expect(coordinator.state.children.get('a')?.error).toEqual(
      new Error('The source repeated a group child cursor.'),
    );
    expect(rows()).toEqual(['#classification:a', '=first', '=second']);
  });

  it('accepts the same continuation only after an explicit load following collapse', async () => {
    const { coordinator, roots, children, rows, page, available } = fixture();
    coordinator.setExpanded(new Set(['a']));
    coordinator.resume();
    await drain();
    roots[0]!.resolve(page(['a']));
    await drain();
    children[0]!.resolve(available([resource('first')], 'append'));
    await drain();
    coordinator.loadMore('a');
    await drain();
    coordinator.setExpanded(new Set());
    coordinator.setExpanded(new Set(['a']));
    await drain();
    expect(children).toHaveLength(2);
    expect(children[1]!.signal.aborted).toBe(true);
    expect(rows()).toEqual(['#classification:a', '=first']);
    coordinator.loadMore('a');
    await drain();
    expect(children[2]!.args).toEqual(children[1]!.args);
    children[1]!.resolve(available([resource('stale')]));
    children[2]!.resolve(available([resource('second')]));
    await drain();
    expect(rows()).toEqual(['#classification:a', '=first', '=second']);
  });

  it('drops an older descendant cache when its ancestor moves to another branch', async () => {
    const { coordinator, roots, children, rows, page, available } = fixture();
    coordinator.setExpanded(new Set(['a', 'b', 'nested', 'deep']));
    coordinator.resume();
    await drain();
    roots[0]!.resolve(page(['a', 'b']));
    await drain();
    children[0]!.resolve(available([group('nested')]));
    children[1]!.resolve(available([group('nested')]));
    await drain();
    children[2]!.resolve(available([group('deep')]));
    await drain();
    children[3]!.resolve(available([resource('former-cache')]));
    await drain();
    expect(rows()).toContain('=former-cache');

    coordinator.setExpanded(new Set(['b', 'nested', 'deep']));
    await drain();
    children[4]!.resolve(available([group('deep')]));
    await drain();
    expect(children[5]!.args.groupKey).toBe('deep');
    expect(rows()).not.toContain('=former-cache');
    children[5]!.resolve(available([resource('current-cache')]));
    await drain();
    expect(rows()).toContain('=current-cache');
  });

  it('invalidates the whole listing on current expiry and keeps a grouped root cursor independent', async () => {
    const firstPage = { page: { kind: 'cursor', size: 1 } } satisfies CollectionQuery;
    const { coordinator, roots, children, page, available, rows } = fixture(firstPage);
    coordinator.setExpanded(new Set(['a', 'b', 'nested']));
    coordinator.resume();
    await drain();
    roots[0]!.resolve({ ...page(['a']), nextCursor: 'next-root' });
    await drain();
    children[0]!.resolve(available([group('nested')]));
    await drain();
    const nextPage = { page: { ...firstPage.page, cursor: coordinator.state.root!.nextCursor! } };
    coordinator.setQuery(nextPage);
    await drain();
    expect(children[1]!.signal.aborted).toBe(true);
    expect(roots[1]!.args).toEqual(nextPage);
    roots[1]!.resolve({ ...page(['b'], 'next-page'), matchingGroupCount: 2 });
    await drain();
    expect(children[2]!.args).toEqual({ groupKey: 'b', snapshot: 'next-page' });
    children[2]!.resolve(available([group('nested')], 'next-child'));
    await drain();
    coordinator.loadMore('b');
    await drain();
    expect(children[4]!.args.cursor).toBe('next-child');
    children[3]!.resolve({ status: 'expired' });
    await drain();
    expect(children[4]!.signal.aborted).toBe(true);
    expect(coordinator.state.rootStatus).toBe('expired');
    expect(coordinator.state.root).toBeUndefined();
    expect(rows()).toEqual([]);
    children[4]!.resolve(available([resource('late')]));
    await drain();
    expect(coordinator.state.rootStatus).toBe('expired');
    expect(roots).toHaveLength(2);
    coordinator.reload();
    await drain();
    expect(roots[2]!.args).toEqual(nextPage);
  });

  it('suspends and disposes without publishing a retired reply or starting hidden loads', async () => {
    const { coordinator, roots, children, page, available } = fixture();
    const published: string[] = [];
    coordinator.subscribe((state) => published.push(state.rootStatus));
    coordinator.setExpanded(new Set(['a', 'hidden']));
    coordinator.resume();
    await drain();
    coordinator.suspend();
    expect(roots[0]!.signal.aborted).toBe(true);
    roots[0]!.reject(new Error('obsolete'));
    await drain();
    expect(coordinator.state.rootStatus).toBe('idle');
    coordinator.resume();
    await drain();
    roots[1]!.resolve(page(['a']));
    await drain();
    expect(children).toHaveLength(1);
    coordinator.suspend();
    expect(children[0]!.signal.aborted).toBe(true);
    coordinator.resume();
    await drain();
    coordinator.dispose();
    expect(children[1]!.signal.aborted).toBe(true);
    const previous = [...published];
    children[1]!.resolve(available([resource('obsolete')]));
    coordinator.resume();
    coordinator.reload();
    await drain();
    expect(published).toEqual(previous);
    expect(coordinator.state.connected).toBe(false);
    expect(coordinator.state.rows).toEqual([]);
  });
});
