import { describe, expect, it } from 'vitest';

import type { AbortSignalLike, ResourceRecord } from '../src/index';
import { treeRecords } from './fixture-records';
import { createRemoteObjectStore } from './remote-object-store';

// A minimal signal; core's own type check has no DOM. The Svelte package checks that a
// native AbortSignal satisfies AbortSignalLike.
function signal(aborted = false): AbortSignalLike {
  return {
    aborted,
    reason: aborted ? new Error('aborted') : undefined,
    addEventListener: () => {},
    removeEventListener: () => {},
  };
}

// The server also holds a child of prefix:archive/, which the shared fixture lists as having
// children that are not loaded.
type TreeValue = (typeof treeRecords)[number]['value'];
const archived: ResourceRecord<TreeValue> = {
  id: 'object:archive/2024.tar',
  parentId: 'prefix:archive/',
  value: {
    id: 'object:archive/2024.tar',
    parentId: 'prefix:archive/',
    name: '2024.tar',
    kind: 'object',
    size: 734003200,
    modified: '2024-12-31T23:59:00Z',
    storageClass: 'GLACIER',
  },
};
const source = createRemoteObjectStore([...treeRecords, archived]);

describe('a simulated remote object store', () => {
  it('declares cursor paging only and no counts', () => {
    expect(source.capabilities).toEqual({
      textSearch: false,
      filtering: false,
      sorting: false,
      paging: ['cursor'],
      totalCount: false,
      matchingCount: false,
      selectAllMatching: false,
    });
  });

  it('pages through every root by cursor at the requested size, claiming no count', async () => {
    const pages: string[][] = [];
    let cursor: string | undefined;
    for (let page = 0; page < 10; page += 1) {
      const result = await source.loadRoots(
        { page: { kind: 'cursor', size: 3, ...(cursor === undefined ? {} : { cursor }) } },
        signal(),
      );
      expect(result.totalCount).toBeUndefined();
      expect(result.matchingCount).toBeUndefined();
      pages.push(result.items.map((item) => item.id));
      if (result.nextCursor !== undefined) {
        expect(Number(result.nextCursor)).toBeGreaterThan(Number(cursor ?? 0));
      }
      cursor = result.nextCursor;
      if (cursor === undefined) {
        break;
      }
    }
    expect(cursor).toBeUndefined();
    expect(pages.map((page) => page.length)).toEqual([3, 3, 1]);
    expect(pages.flat()).toEqual(
      treeRecords.filter((record) => record.parentId === undefined).map((record) => record.id),
    );
  });

  it('pages through the children of a prefix by cursor', async () => {
    const first = await source.loadChildren!(
      'prefix:logs/',
      { page: { kind: 'cursor', size: 2 } },
      signal(),
    );
    expect(first.items.map((item) => item.id)).toEqual([
      'object:logs/2026-11-01.log',
      'object:logs/2026-11-02.log',
    ]);
    expect(first.nextCursor).toBe('2');
    const second = await source.loadChildren!(
      'prefix:logs/',
      { page: { kind: 'cursor', size: 2, cursor: '2' } },
      signal(),
    );
    expect(second).toEqual({
      items: [{ id: 'prefix:logs/old/', parentId: 'prefix:logs/', value: expect.anything() }],
    });
  });

  it('rejects a page size or cursor it cannot honour', async () => {
    await expect(source.loadRoots({ page: { kind: 'cursor', size: 0 } }, signal())).rejects.toThrow(
      'invalid page size: 0',
    );
    await expect(
      source.loadRoots({ page: { kind: 'cursor', size: 3, cursor: 'garbage' } }, signal()),
    ).rejects.toThrow('invalid cursor: garbage');
    await expect(
      source.loadRoots({ page: { kind: 'offset', index: 1, size: 3 } }, signal()),
    ).rejects.toThrow('this source pages by cursor only');
  });

  it('lists a prefix lazily, with unknown children for nested prefixes', async () => {
    const result = await source.loadChildren!('prefix:logs/', {}, signal());
    const byId = new Map(result.items.map((item) => [item.id, item]));
    expect([...byId.keys()]).toEqual([
      'object:logs/2026-11-01.log',
      'object:logs/2026-11-02.log',
      'prefix:logs/old/',
    ]);
    expect(byId.get('prefix:logs/old/')?.hasChildren).toBeUndefined();
    expect(byId.get('object:logs/2026-11-01.log')?.hasChildren).toBe(false);
  });

  it('distinguishes an unloaded prefix from an empty one', async () => {
    const archive = await source.loadChildren!('prefix:archive/', {}, signal());
    const empty = await source.loadChildren!('prefix:empty/', {}, signal());
    expect(archive.items.map((item) => item.id)).toEqual(['object:archive/2024.tar']);
    expect(empty).toEqual({ items: [] });
  });

  it('rejects a load whose signal is already aborted, with that signal reason', async () => {
    const aborted = signal(true);
    await expect(source.loadRoots({}, aborted)).rejects.toBe(aborted.reason);
  });
});
