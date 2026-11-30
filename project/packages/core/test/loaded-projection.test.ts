import { describe, expect, it } from 'vitest';

import { projectLoaded } from '../src/index';
import type { ResourceRecord, TargetState } from '../src/index';

const rec = (id: string, parentId?: string): ResourceRecord<null> => ({
  id,
  value: null,
  ...(parentId === undefined ? {} : { parentId }),
});
const loaded = (...items: ResourceRecord<null>[]): TargetState<null> => ({
  status: 'loaded',
  items,
  stale: false,
  dropped: [],
});

describe('loaded projection', () => {
  const state = {
    roots: loaded(rec('z'), rec('a'), rec('m')),
    children: new Map([
      ['z', loaded(rec('z2', 'z'), rec('z1', 'z'))],
      ['a', loaded(rec('a1', 'a'))],
    ]),
  };

  it('keeps source order and shows children only under expanded, loaded parents', () => {
    const rows = projectLoaded(state, new Set(['z', 'm']));
    expect(rows.map((row) => [row.record.id, row.depth, row.context])).toEqual([
      ['z', 0, false],
      ['z2', 1, false],
      ['z1', 1, false],
      ['a', 0, false],
      ['m', 0, false],
    ]);
  });

  it('shows a repeated id once, at its first occurrence', () => {
    const rows = projectLoaded(
      { roots: loaded(rec('a'), rec('b'), rec('a')), children: new Map() },
      new Set(),
    );
    expect(rows.map((row) => row.record.id)).toEqual(['a', 'b']);
  });

  it('marks rows expandable unless they have no children or children cannot be loaded', () => {
    const facts = (childrenLoadable?: boolean) =>
      projectLoaded(
        {
          roots: loaded(rec('z'), { ...rec('leaf'), hasChildren: false }),
          children: new Map([['z', loaded(rec('z1', 'z'))]]),
        },
        new Set(['z', 'leaf']),
        childrenLoadable === undefined ? {} : { childrenLoadable },
      ).map((row) => [row.record.id, row.expandable, row.expanded]);
    expect(facts()).toEqual([
      ['z', true, true],
      ['z1', true, false],
      ['leaf', false, false],
    ]);
    expect(facts(false)).toEqual([
      ['z', false, false],
      ['leaf', false, false],
    ]);
  });
});
