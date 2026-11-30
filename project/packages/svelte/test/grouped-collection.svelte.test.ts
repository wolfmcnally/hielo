import type {
  AbortSignalLike,
  CollectionQuery,
  ResourceGroupChildrenRequest,
  ResourceGroupChildrenResult,
  ResourceGroupItem,
  ResourceGroupPage,
  ResourceSource,
} from '@wolfmcnally/hielo-core';
import { flushSync } from 'svelte';
import { afterEach, describe, expect, it, vi } from 'vitest';

import {
  ALL_CAPABILITIES,
  createTestAbortHandle,
  drain,
} from '../../core/test/controllable-source';
import { createResourceCollection } from '../src/lib/state/index';
import type { ResourceCollectionOptions } from '../src/lib/state/index';

interface Call<Args, Reply> {
  readonly args: Args;
  readonly signal: AbortSignalLike;
  resolve(reply: Reply): void;
}

function loader<Args, Reply>(calls: Call<Args, Reply>[]) {
  return (args: Args, signal: AbortSignalLike) =>
    new Promise<Reply>((resolve) => calls.push({ args, signal, resolve }));
}

const group = (key: string): Extract<ResourceGroupItem<string>, { kind: 'group' }> => ({
  kind: 'group',
  group: { key, label: key },
});
const resource = (id: string): ResourceGroupItem<string> => ({
  kind: 'resource',
  record: { id, value: id },
});
const firstPage = { page: { kind: 'cursor', size: 1 } } satisfies CollectionQuery;
const cleanups: (() => void)[] = [];

afterEach(() => {
  for (const cleanup of cleanups.splice(0)) {
    cleanup();
  }
});

function fixture(
  options: Partial<ResourceCollectionOptions<string>> = {},
  capabilities = ALL_CAPABILITIES,
) {
  const roots: Call<CollectionQuery, ResourceGroupPage>[] = [];
  const children: Call<ResourceGroupChildrenRequest, ResourceGroupChildrenResult<string>>[] = [];
  const preview = vi.fn(async () => ({
    status: 'available' as const,
    snapshot: 'selection-snapshot',
    ids: ['unloaded-resource'],
    exhaustive: true,
  }));
  const flatLoad = vi.fn(async () => ({ items: [] }));
  const source: ResourceSource<string> = {
    capabilities,
    loadRoots: flatLoad,
    loadChildren: flatLoad,
    previewGroupSelection: preview,
    grouped: {
      loadGroupPage: loader(roots),
      loadGroupChildren: loader(children),
    },
  };
  const collection = createResourceCollection({
    ...options,
    source,
    grouped: true,
    createAbortHandle: createTestAbortHandle,
  });
  const disconnect = collection.connect();
  cleanups.push(disconnect);
  flushSync();
  const grouped = collection.grouped!;
  const keys = () => collection.displayRows.map((item) => item.key);
  const sendRoot = (index: number, groups: string[], extra: Partial<ResourceGroupPage> = {}) =>
    roots[index]!.resolve({
      groups: groups.map((key) => group(key).group),
      snapshot: 'group-listing',
      ...extra,
    });
  const sendChildren = (index: number, items: ResourceGroupItem<string>[], nextCursor?: string) =>
    children[index]!.resolve({
      status: 'available',
      items,
      ...(nextCursor === undefined ? {} : { nextCursor }),
    });
  return {
    collection,
    grouped,
    roots,
    children,
    preview,
    flatLoad,
    disconnect,
    keys,
    sendRoot,
    sendChildren,
  };
}

async function settle() {
  await drain();
  flushSync();
}

describe('grouped remote collection adapter', () => {
  it('loads only grouped roots and keeps nested display, selection and preview memberships separate', async () => {
    const { collection, grouped, children, keys, flatLoad, preview, sendRoot, sendChildren } =
      fixture({
        query: { initial: { ...firstPage, text: 'F' } },
        selection: { mode: 'multiple' },
      });
    await settle();
    sendRoot(0, ['same'], { matchingGroupCount: 4 });
    await settle();
    expect(collection.counts).toEqual({ matchingGroupCount: 4 });
    expect(keys()).toEqual(['#classification:same']);
    expect(children).toHaveLength(0);
    collection.select('same');
    expect(collection.selection.selected.size).toBe(0);
    grouped.toggle('same');
    await settle();
    expect(children[0]!.args).toEqual({ groupKey: 'same', snapshot: 'group-listing' });
    sendChildren(0, [resource('same'), group('nested')], 'append');
    await settle();
    grouped.toggle('nested');
    await settle();
    sendChildren(1, [resource('nested-row')]);
    await settle();
    grouped.loadMore('same');
    await settle();
    expect(children[2]!.args.cursor).toBe('append');
    sendChildren(2, [resource('last')]);
    await settle();
    expect(keys()).toEqual([
      '#classification:same',
      '=same',
      '#classification:nested',
      '=nested-row',
      '=last',
    ]);
    expect(grouped.state.rows.map((row) => row.key)).toEqual(keys());
    expect(collection.rows.map((row) => [row.record.id, row.depth])).toEqual([
      ['same', 1],
      ['nested-row', 2],
      ['last', 1],
    ]);
    expect(collection.record('nested')).toBeUndefined();
    collection.expand('same');
    expect(collection.expanded.size).toBe(0);
    collection.select('same');
    collection.selectRange('nested-row');
    expect(collection.selection.selected).toEqual(new Set(['same', 'nested-row']));

    collection.selectWholeGroup('same');
    await collection.previewSelectedGroup(3);
    expect(preview).toHaveBeenCalledWith(
      {
        groupKey: 'same',
        scope: { text: 'F' },
        excludedIds: [],
        limit: 3,
      },
      expect.anything(),
    );
    expect(collection.groupPreview).toMatchObject({ ids: ['unloaded-resource'], exactCount: 1 });
    expect(collection.record('unloaded-resource')).toBeUndefined();
    expect(collection.selection.selected).toEqual(new Set(['same', 'nested-row']));
    grouped.toggle('same');
    expect(keys()).toEqual(['#classification:same']);
    expect(collection.record('nested-row')?.id).toBe('nested-row');
    expect(flatLoad).not.toHaveBeenCalled();
  });

  it('prefers the accepted visible record when a provider repeats an ID in another branch', async () => {
    const { collection, grouped, keys, sendRoot, sendChildren } = fixture({
      selection: { mode: 'multiple', selectAllScope: 'loaded' },
    });
    await settle();
    sendRoot(0, ['a', 'b']);
    await settle();
    grouped.toggle('a');
    grouped.toggle('b');
    await settle();
    sendChildren(0, [resource('id')]);
    sendChildren(1, [{ kind: 'resource', record: { id: 'id', value: 'duplicate' } }]);
    await settle();
    expect(keys()).toEqual(['#classification:a', '=id', '#classification:b']);
    expect(collection.record('id')?.value).toBe('id');
    expect(collection.loadedRecords()).toEqual([{ id: 'id', value: 'id' }]);
    collection.selectAll();
    expect(collection.selection.selected).toEqual(new Set(['id']));
  });

  it('guards repeated grouped root cursors while allowing revisiting a known page', async () => {
    const { collection, roots, sendRoot } = fixture({ query: { initial: firstPage } });
    await settle();
    sendRoot(0, ['first'], { nextCursor: 'second' });
    await settle();
    expect(collection.counts).toEqual({});
    collection.nextPage();
    await settle();
    expect(roots[1]!.args).toEqual({ page: { ...firstPage.page, cursor: 'second' } });
    sendRoot(1, ['second'], { nextCursor: 'second' });
    await settle();
    expect(collection.pageIndex).toBe(2);
    expect(collection.canNextPage).toBe(false);
    collection.nextPage();
    await settle();
    expect(roots).toHaveLength(2);
    collection.previousPage();
    await settle();
    expect(roots[2]!.args).toEqual(firstPage);
    sendRoot(2, ['first'], { nextCursor: 'second' });
    await settle();
    expect(collection.canNextPage).toBe(true);
    collection.nextPage();
    await settle();
    expect(roots[3]!.args).toEqual(roots[1]!.args);
  });

  it('derives offset paging from matching group counts only', async () => {
    const initial = { page: { kind: 'offset', index: 1, size: 2 } } satisfies CollectionQuery;
    const { collection, roots, sendRoot } = fixture({ query: { initial } });
    await settle();
    sendRoot(0, ['a', 'b'], { matchingGroupCount: 5 });
    await settle();
    expect(collection.counts).toEqual({ matchingGroupCount: 5, pageCount: 3 });
    expect(collection.canNextPage).toBe(true);
    collection.goToPage(25);
    await settle();
    expect(roots[1]!.args).toEqual({ page: { ...initial.page, index: 3 } });
    sendRoot(1, ['c'], { matchingGroupCount: 5 });
    await settle();
    expect(collection.canNextPage).toBe(false);
    expect(collection.canPreviousPage).toBe(true);
  });

  it('replaces the offset frontier with an accepted group count and ignores a retired count', async () => {
    const initial = { page: { kind: 'offset', index: 1, size: 2 } } satisfies CollectionQuery;
    const { collection, roots, sendRoot } = fixture({ query: { initial } });
    await settle();
    sendRoot(0, ['a', 'b']);
    await settle();
    expect(collection.pageFrontier).toEqual({ confirmed: 1, exhausted: false });

    collection.nextPage();
    await settle();
    collection.goToPage(3);
    await settle();
    expect(roots[1]!.signal.aborted).toBe(true);
    sendRoot(1, ['retired'], { matchingGroupCount: 3 });
    await settle();
    expect(collection.counts).toEqual({});
    expect(collection.pageFrontier).toEqual({ confirmed: 1, exhausted: false });

    sendRoot(2, ['e', 'f']);
    await settle();
    expect(collection.pageFrontier).toEqual({ confirmed: 3, exhausted: false });

    collection.goToPage(1);
    await settle();
    sendRoot(3, ['a', 'b'], { matchingGroupCount: 8 });
    await settle();
    expect(collection.counts).toEqual({ matchingGroupCount: 8, pageCount: 4 });
    expect(collection.pageFrontier).toBeUndefined();

    collection.nextPage();
    await settle();
    sendRoot(4, ['c', 'd']);
    await settle();
    expect(collection.pageFrontier).toEqual({ confirmed: 2, exhausted: false });
    collection.nextPage();
    await settle();
    sendRoot(5, []);
    await settle();
    expect(collection.pageFrontier).toEqual({ confirmed: 2, exhausted: true });
  });

  it('keeps a rejected controlled page and immediately masks anything from an invalid accepted query', async () => {
    let value = $state.raw<CollectionQuery>(firstPage);
    const proposals: CollectionQuery[] = [];
    const { collection, grouped, roots, children, keys, sendRoot, sendChildren } = fixture(
      { query: { value: () => value }, onQueryChange: (next) => proposals.push(next) },
      { ...ALL_CAPABILITIES, sorting: false },
    );
    await settle();
    sendRoot(0, ['a'], { nextCursor: 'B' });
    await settle();
    collection.nextPage();
    expect(proposals).toEqual([{ page: { ...firstPage.page, cursor: 'B' } }]);
    expect(keys()).toEqual(['#classification:a']);
    expect(roots).toHaveLength(1);
    grouped.toggle('a');
    await settle();
    expect(children).toHaveLength(1);
    value = { ...firstPage, sort: [{ columnId: 'name', direction: 'asc' }] };
    expect(keys()).toEqual([]);
    expect(grouped.state.rootStatus).toBe('error');
    expect(collection.status).toBe('error');
    await settle();
    expect(children[0]!.signal.aborted).toBe(true);
    sendChildren(0, [resource('obsolete')]);
    await settle();
    expect(collection.record('obsolete')).toBeUndefined();

    value = proposals[0]!;
    expect(grouped.state.rows).toEqual([]);
    await settle();
    expect(roots[1]!.args).toEqual(proposals[0]);
    sendRoot(1, ['b']);
    await settle();
    expect(collection.pageIndex).toBe(2);
    expect(keys()).toEqual(['#classification:b']);
  });

  it('surfaces root expiry and reloads explicitly after invalidation or last disconnect', async () => {
    const { collection, grouped, roots, children, disconnect, sendRoot, sendChildren } = fixture();
    await settle();
    sendRoot(0, ['a']);
    await settle();
    grouped.toggle('a');
    await settle();
    children[0]!.resolve({ status: 'expired' });
    await settle();
    expect(grouped.state.rootStatus).toBe('expired');
    expect(collection.status).toBe('error');
    expect(collection.error).toEqual(new Error('The group listing expired. Reload to continue.'));
    expect(collection.counts).toEqual({});
    collection.retry();
    await settle();
    sendRoot(1, ['a'], { snapshot: 'refreshed' });
    await settle();
    expect(children[1]!.args.snapshot).toBe('refreshed');
    disconnect();
    expect(children[1]!.signal.aborted).toBe(true);
    sendChildren(1, [resource('obsolete')]);
    await settle();
    expect(collection.record('obsolete')).toBeUndefined();
    collection.reload();
    expect(grouped.state.rootStatus).toBe('idle');
    expect(grouped.state.rows).toEqual([]);
    expect(roots).toHaveLength(2);
    cleanups.push(collection.connect());
    await settle();
    expect(roots).toHaveLength(3);
  });

  it('requires an explicitly supported provider and leaves ordinary remote sources flat', async () => {
    const loadRoots = vi.fn(async () => ({ items: [] }));
    const source = { capabilities: ALL_CAPABILITIES, loadRoots };
    expect(() => createResourceCollection({ source, grouped: true })).toThrow(
      'Grouped collection requires a grouped resource source.',
    );
    const collection = createResourceCollection({ source });
    cleanups.push(collection.connect());
    await settle();
    expect(collection.grouped).toBeUndefined();
    expect(loadRoots).toHaveBeenCalledTimes(1);
  });
});
