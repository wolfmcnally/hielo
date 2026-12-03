import { describe, expect, it } from 'vitest';

import { validateHierarchy } from '../src/index';
import type { ResourceRecord } from '../src/index';

function record(
  id: string,
  parentId?: string,
  hasChildren?: boolean,
  value: unknown = null,
): ResourceRecord<unknown> {
  return {
    id,
    value,
    ...(parentId === undefined ? {} : { parentId }),
    ...(hasChildren === undefined ? {} : { hasChildren }),
  };
}

describe('validateHierarchy', () => {
  it('accepts a tree whose children are unknown or not yet loaded', () => {
    expect(
      validateHierarchy([
        record('root', undefined, true),
        record('child', 'root'),
        record('unloaded', undefined, true),
        record('unknown'),
        record('leaf', 'root', false),
      ]),
    ).toEqual([]);
  });

  it('reports a repeated identity once with its count, whatever the values', () => {
    expect(
      validateHierarchy([
        record('a', undefined, undefined, 1),
        record('b'),
        record('a', undefined, undefined, 2),
        record('a', undefined, undefined, 3),
      ]),
    ).toEqual([{ kind: 'duplicate-id', id: 'a', count: 3 }]);
  });

  it('reports a parent that is not present', () => {
    expect(validateHierarchy([record('a'), record('b', 'gone')])).toEqual([
      { kind: 'missing-parent', id: 'b', parentId: 'gone' },
    ]);
  });

  it('reports a self-parent and a longer loop once each, members sorted', () => {
    expect(
      validateHierarchy([
        record('self', 'self'),
        record('c', 'b'),
        record('a', 'c'),
        record('b', 'a'),
        record('tail', 'a'),
      ]),
    ).toEqual([
      { kind: 'cycle', ids: ['a', 'b', 'c'] },
      { kind: 'cycle', ids: ['self'] },
    ]);
  });

  it('reports hasChildren: false on a record whose children are present', () => {
    expect(validateHierarchy([record('a', undefined, false), record('b', 'a')])).toEqual([
      { kind: 'children-contradiction', id: 'a' },
    ]);
  });

  it('lets no duplicate hide a missing parent or a loop, in any input order', () => {
    const records = [record('a', 'b'), record('a', 'x'), record('b', 'a')];
    const expected = [
      { kind: 'duplicate-id', id: 'a', count: 2 },
      { kind: 'missing-parent', id: 'a', parentId: 'x' },
      { kind: 'cycle', ids: ['a', 'b'] },
    ];
    expect(validateHierarchy(records)).toEqual(expected);
    expect(validateHierarchy([...records].reverse())).toEqual(expected);
  });

  it('orders the missing parents of one identity by parent, whatever the input order', () => {
    const records = [record('a', 'y'), record('a', 'x')];
    const expected = [
      { kind: 'duplicate-id', id: 'a', count: 2 },
      { kind: 'missing-parent', id: 'a', parentId: 'x' },
      { kind: 'missing-parent', id: 'a', parentId: 'y' },
    ];
    expect(validateHierarchy(records)).toEqual(expected);
    expect(validateHierarchy([...records].reverse())).toEqual(expected);
  });

  it('reports a missing parent for every occurrence, however the identities are spelled', () => {
    expect(
      validateHierarchy([
        record('b', 'gone'),
        record('b', 'gone'),
        record('a', 'b\u0000c'),
        record('a\u0000b', 'c'),
      ]),
    ).toEqual([
      { kind: 'duplicate-id', id: 'b', count: 2 },
      { kind: 'missing-parent', id: 'a', parentId: 'b\u0000c' },
      { kind: 'missing-parent', id: 'a\u0000b', parentId: 'c' },
      { kind: 'missing-parent', id: 'b', parentId: 'gone' },
      { kind: 'missing-parent', id: 'b', parentId: 'gone' },
    ]);
  });

  it('reports entries that are not resource records by position, without throwing', () => {
    const entries = [
      null,
      { id: Number.NaN, value: null },
      { id: 'a', value: null, parentId: 3 },
      record('ok'),
    ] as unknown as ResourceRecord<unknown>[];
    expect(validateHierarchy(entries)).toEqual([
      { kind: 'invalid-record', index: 0 },
      { kind: 'invalid-record', index: 1 },
      { kind: 'invalid-record', index: 2 },
    ]);
  });

  it('detects self-loops, multi-node cycles, and tails into cycles without duplicates', () => {
    expect(
      validateHierarchy([
        record('self', 'self'),
        record('tail', 'a'),
        record('a', 'b'),
        record('b', 'a'),
        record('tail2', 'b'),
      ]),
    ).toEqual([
      { kind: 'cycle', ids: ['a', 'b'] },
      { kind: 'cycle', ids: ['self'] },
    ]);
  });
});
