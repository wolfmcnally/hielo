import { describe, expect, it, vi } from 'vitest';

import { cloneQuery, projectLoadedGroups } from '../src/index';
import type {
  CollectionQuery,
  GroupedResourceSource,
  LoadedGroupChildren,
  LoadedGroupPage,
  ResourceGroupItem,
} from '../src/index';
import { createTestAbortHandle } from './controllable-source';

const query = {
  text: 'matching',
  page: { kind: 'cursor', size: 1 },
} satisfies CollectionQuery;

const group = (key: string, hasChildren?: boolean) => ({
  kind: 'group' as const,
  group: { key, label: key, ...(hasChildren === undefined ? {} : { hasChildren }) },
});
const resource = (id: string): ResourceGroupItem<string> => ({
  kind: 'resource',
  record: { id, value: id, parentId: 'resource-parent' },
});

const root: LoadedGroupPage = {
  query,
  snapshot: 'root-view-1',
  groups: [group('west').group],
  nextCursor: 'next-group-page',
};
const children = (
  groupKey: string,
  items: readonly ResourceGroupItem<string>[],
  extra: Partial<LoadedGroupChildren<string>> = {},
): LoadedGroupChildren<string> => ({
  groupKey,
  query,
  snapshot: root.snapshot,
  items,
  ...extra,
});

describe('loaded remote grouped projection', () => {
  it('takes group-first pages and child continuations independently from a provider', async () => {
    const source: GroupedResourceSource<string> = {
      loadGroupPage: vi.fn(async (requested) => {
        if (requested.page?.kind === 'cursor' && requested.page.cursor === root.nextCursor) {
          return { groups: [group('east').group], snapshot: 'second-page', matchingGroupCount: 2 };
        }
        return root;
      }),
      loadGroupChildren: vi.fn(async ({ snapshot }) => {
        return snapshot === root.snapshot
          ? {
              status: 'available' as const,
              items: [resource('west'), group('nested')],
              nextCursor: 'next-child-page',
            }
          : { status: 'expired' as const };
      }),
    };
    const signal = createTestAbortHandle().signal;
    const accepted = { ...(await source.loadGroupPage(query, signal)), query };
    expect(accepted.matchingGroupCount).toBeUndefined();
    expect(accepted.nextCursor).toBe('next-group-page');
    const request = { groupKey: 'west', snapshot: accepted.snapshot };
    const loaded = await source.loadGroupChildren(request, signal);
    expect(source.loadGroupPage).toHaveBeenCalledExactlyOnceWith(query, signal);
    expect(source.loadGroupChildren).toHaveBeenCalledExactlyOnceWith(request, signal);
    expect(loaded).toMatchObject({ status: 'available', nextCursor: 'next-child-page' });
    if (loaded.status === 'expired') {
      throw new Error('the fixture snapshot should be current');
    }

    const rows = projectLoadedGroups({
      query: cloneQuery(query),
      root: accepted,
      expanded: new Set(['west', 'nested']),
      children: new Map([
        ['west', { ...loaded, query, ...request }],
        ['nested', children('nested', [resource('deep')], { parentGroupKey: 'west' })],
      ]),
    });
    expect(rows.map((row) => [row.key, row.depth])).toEqual([
      ['#classification:west', 0],
      ['=west', 1],
      ['#classification:nested', 1],
      ['=deep', 2],
    ]);
    expect(rows[0]).toMatchObject({ expanded: true, childListing: 'partial' });
    expect(rows[2]).toMatchObject({
      expanded: true,
      childListing: 'loaded',
      parentGroupKey: 'west',
    });
    expect(rows[1]).toMatchObject({ record: { id: 'west', parentId: 'resource-parent' } });
    const nextQuery = { ...query, page: { ...query.page, cursor: accepted.nextCursor! } };
    const second = { ...(await source.loadGroupPage(nextQuery, signal)), query: nextQuery };
    expect(second.matchingGroupCount).toBe(2);
    expect(
      projectLoadedGroups({
        query: nextQuery,
        root: second,
        expanded: new Set(),
        children: new Map(),
      }),
    ).toMatchObject([{ key: '#classification:east', depth: 0 }]);
    expect(source.loadGroupChildren).toHaveBeenCalledTimes(1);
    await expect(
      source.loadGroupChildren({ ...request, snapshot: 'obsolete' }, signal),
    ).resolves.toEqual({ status: 'expired' });
  });

  it('holds no rows for an obsolete root query and no old branches for a new root snapshot', () => {
    const listings = new Map([
      ['west', children('west', [group('nested'), resource('old')])],
      ['nested', children('nested', [resource('deep')], { parentGroupKey: 'west' })],
    ]);
    const input = { root, children: listings, expanded: new Set(['west', 'nested']) };
    const nextQuery = { ...query, page: { ...query.page, cursor: root.nextCursor! } };
    expect(projectLoadedGroups({ ...input, query: nextQuery })).toEqual([]);
    expect(projectLoadedGroups({ ...input, query: { ...query, text: 'new' } })).toEqual([]);
    expect(
      projectLoadedGroups({ ...input, root: { ...root, snapshot: 'root-view-2' }, query }),
    ).toEqual([expect.objectContaining({ key: '#classification:west', childListing: 'unloaded' })]);

    const staleChildQuery = new Map([
      ['west', children('west', [resource('old')], { query: nextQuery })],
    ]);
    expect(projectLoadedGroups({ ...input, query, children: staleChildQuery })).toEqual([
      expect.objectContaining({ key: '#classification:west', childListing: 'unloaded' }),
    ]);
  });

  it('uses the accepted parent for moved keys and avoids repeating cyclic rows or resource IDs', () => {
    const accepted = { ...root, groups: [group('east').group, group('west').group] };
    const input = {
      query,
      root: accepted,
      expanded: new Set(['west', 'east', 'nested']),
      children: new Map([
        ['east', children('east', [resource('first'), group('nested')])],
        ['west', children('west', [resource('first'), group('nested')])],
        [
          'nested',
          children('nested', [resource('stale'), group('west')], { parentGroupKey: 'west' }),
        ],
      ]),
    };
    expect(projectLoadedGroups(input).map((row) => row.key)).toEqual([
      '#classification:east',
      '=first',
      '#classification:nested',
      '#classification:west',
    ]);
    input.children.set(
      'nested',
      children('nested', [resource('current'), group('east')], {
        parentGroupKey: 'east',
      }),
    );
    expect(projectLoadedGroups(input).map((row) => row.key)).toEqual([
      '#classification:east',
      '=first',
      '#classification:nested',
      '=current',
      '#classification:west',
    ]);
  });

  it('keeps known-empty, collapsed and incomplete branches distinct', () => {
    const accepted = {
      ...root,
      groups: [
        group('west').group,
        group('empty').group,
        group('next').group,
        group('known', false).group,
      ],
      matchingGroupCount: 7,
    };
    const rows = projectLoadedGroups({
      root: accepted,
      query,
      expanded: new Set(['empty', 'next', 'known']),
      children: new Map([
        ['west', children('west', [resource('hidden')])],
        ['empty', children('empty', [])],
        ['next', children('next', [], { nextCursor: 'continue' })],
        ['known', children('known', [resource('ignored')])],
      ]),
    });
    expect(accepted.matchingGroupCount).toBe(7);
    expect(rows).toMatchObject([
      { key: '#classification:west', expanded: false, childListing: 'loaded' },
      { key: '#classification:empty', expanded: false, childListing: 'empty' },
      { key: '#classification:next', expanded: true, childListing: 'partial' },
      { key: '#classification:known', expanded: false, childListing: 'empty' },
    ]);
  });
});
