import { describe, expect, it } from 'vitest';

import {
  changeComparisonJoin,
  cloneQuery,
  createComparisonGroup,
  evaluateFilter,
  filterEquals,
  filterToChips,
  moveGroupedOperand,
  projectGroupedComparisons,
  projectCollection,
  removeComparisonGroup,
  removeGroupedComparison,
  replaceGroupedComparison,
  ungroupComparisonGroup,
} from '../src/index';
import type { FilterExpression, GroupedComparisonPath } from '../src/index';

const compare = (value: string | number | boolean | null) => ({
  kind: 'compare' as const,
  property: 'name',
  operator: '=' as const,
  value,
});
const change = { property: 'name', operator: '!=' as const, value: 'new' };

const accepted = {
  kind: 'or',
  operands: [
    compare('duplicate'),
    { kind: 'and', operands: [compare('duplicate')] },
    { kind: 'or', operands: [compare('other'), compare('duplicate')] },
  ],
} satisfies FilterExpression;

describe('grouped comparison projection', () => {
  it('captures the exact singleton joins, order and repeated occurrences', () => {
    const projection = projectGroupedComparisons(accepted)!;
    expect(projection.basis).toEqual(accepted);
    expect(filterEquals(accepted, projection.basis)).toBe(true);
    expect(projection.join).toBe('or');
    expect(projection.entries).toMatchObject([
      { kind: 'comparison', path: [0], chip: { value: 'duplicate' } },
      { kind: 'group', path: [1], join: 'and', entries: [{ path: [1, 0] }] },
      {
        kind: 'group',
        path: [2],
        join: 'or',
        entries: [{ path: [2, 0] }, { path: [2, 1], chip: { value: 'duplicate' } }],
      },
    ]);
    const singleton: FilterExpression = { kind: 'and', operands: [accepted.operands[1]!] };
    expect(projectGroupedComparisons(singleton)?.basis).toEqual(singleton);
    expect(filterToChips(accepted)).toBeUndefined();
  });

  it('proposes only the addressed occurrence even against a structurally equal accepted clone', () => {
    const projection = projectGroupedComparisons(accepted);
    const clone = cloneQuery({ filter: accepted }).filter!;
    expect(clone.kind).toBe('or');
    if (clone.kind !== 'or') return;
    const result = replaceGroupedComparison(clone, projection, [2, 1], change);
    expect(result).toEqual({
      status: 'proposed',
      filter: {
        kind: 'or',
        operands: [
          accepted.operands[0],
          accepted.operands[1],
          {
            kind: 'or',
            operands: [compare('other'), { kind: 'compare', ...change }],
          },
        ],
      },
    });
    expect(
      replaceGroupedComparison(clone, projection, [0], {
        ...change,
        operator: '=',
        value: 'duplicate',
      }),
    ).toEqual({ status: 'unchanged' });
    expect(replaceGroupedComparison(clone, projection, [0], change)).toMatchObject({
      status: 'proposed',
      filter: {
        operands: [{ kind: 'compare', ...change }, accepted.operands[1], accepted.operands[2]],
      },
    });
    expect(clone).toEqual(accepted);
    if (result.status !== 'proposed' || result.filter.kind !== 'or') return;
    expect(result.filter.operands[0]).toBe(clone.operands[0]);
    expect(result.filter.operands[1]).toBe(clone.operands[1]);
  });

  it('refuses stale order, sibling changes, and mutations of the originally supplied tree', () => {
    const child = compare('before');
    const former = {
      kind: 'and',
      operands: [{ kind: 'or', operands: [child] }],
    } satisfies FilterExpression;
    const captured = projectGroupedComparisons(former);
    child.value = 'after';
    expect(captured?.basis).toEqual({
      kind: 'and',
      operands: [{ kind: 'or', operands: [compare('before')] }],
    });
    expect(replaceGroupedComparison(former, captured, [0, 0], change)).toEqual({ status: 'stale' });

    const projection = projectGroupedComparisons(accepted);
    for (const changed of [
      { ...accepted, operands: [...accepted.operands].reverse() },
      { ...accepted, operands: [compare('changed'), ...accepted.operands.slice(1)] },
      undefined,
    ]) {
      expect(replaceGroupedComparison(changed, projection, [1, 0], change)).toEqual({
        status: 'stale',
      });
    }
  });

  it('refuses unsupported trees and nonfinite comparisons without changing them', () => {
    const supported = compare('valid');
    const unsupported: (FilterExpression | undefined)[] = [
      undefined,
      supported,
      { kind: 'not', operand: supported },
      { kind: 'and', operands: [] },
      { kind: 'or', operands: [{ kind: 'and', operands: [] }] },
      { kind: 'and', operands: [supported, { kind: 'text', text: 'search' }] },
      ...[null, true, Infinity, -Infinity, NaN].map((value) => ({
        kind: 'or' as const,
        operands: [{ kind: 'and' as const, operands: [compare(value)] }],
      })),
    ];
    for (const filter of unsupported) {
      expect(projectGroupedComparisons(filter)).toBeUndefined();
      expect(replaceGroupedComparison(filter, undefined, [0], change)).toEqual({
        status: 'unsupported',
      });
    }
    expect(
      replaceGroupedComparison(accepted, projectGroupedComparisons(accepted), [1, 0], {
        ...change,
        value: Infinity,
      }),
    ).toEqual({ status: 'unsupported' });
  });

  it('refuses paths that are not a valid leaf occurrence', () => {
    const projection = projectGroupedComparisons(accepted);
    const invalid: GroupedComparisonPath[] = [
      [1],
      [3],
      [0, 0],
      [1, 1],
      [2, 0.5],
      [-1],
      [NaN],
      Array(2) as unknown as GroupedComparisonPath,
      [1, 0, 0] as unknown as GroupedComparisonPath,
    ];
    for (const path of invalid) {
      expect(replaceGroupedComparison(accepted, projection, path, change)).toEqual({
        status: 'invalid-path',
      });
    }
  });
});

describe('grouped comparison removal', () => {
  it('removes exactly one duplicate, retaining singleton joins and untouched references', () => {
    const root = cloneQuery({ filter: accepted }).filter!;
    const projection = projectGroupedComparisons(accepted);
    const result = removeGroupedComparison(root, projection, [2, 1]);
    expect(result).toEqual({
      status: 'proposed',
      filter: {
        kind: 'or',
        operands: [
          accepted.operands[0],
          accepted.operands[1],
          { kind: 'or', operands: [compare('other')] },
        ],
      },
    });
    if (result.status !== 'proposed' || result.filter.kind !== 'or' || root.kind !== 'or') return;
    expect(result.filter.operands[0]).toBe(root.operands[0]);
    expect(result.filter.operands[1]).toBe(root.operands[1]);
    expect(root).toEqual(accepted);
  });

  it('retains a root singleton when removing its direct comparison', () => {
    const subgroup = { kind: 'and', operands: [compare('nested')] } satisfies FilterExpression;
    const root = { kind: 'or', operands: [compare('direct'), subgroup] } satisfies FilterExpression;
    expect(removeGroupedComparison(root, projectGroupedComparisons(root), [0])).toEqual({
      status: 'proposed',
      filter: { kind: 'or', operands: [subgroup] },
    });
  });

  it.each(['and', 'or'] as const)('refuses emptying an explicit %s join', (join) => {
    const singleton = { kind: join, operands: [compare('last')] } satisfies FilterExpression;
    expect(removeGroupedComparison(singleton, projectGroupedComparisons(singleton), [0])).toEqual({
      status: 'would-empty-root',
    });
    const nested = {
      kind: 'and',
      operands: [compare('keep'), singleton],
    } satisfies FilterExpression;
    expect(removeGroupedComparison(nested, projectGroupedComparisons(nested), [1, 0])).toEqual({
      status: 'would-empty-group',
    });
    expect(nested.operands[1]).toBe(singleton);
    expect(singleton.operands).toEqual([compare('last')]);
  });

  it('refuses stale, invalid and unsupported occurrences using the replacement boundary', () => {
    const projection = projectGroupedComparisons(accepted);
    expect(
      removeGroupedComparison(
        { ...accepted, operands: [...accepted.operands].reverse() },
        projection,
        [1, 0],
      ),
    ).toEqual({ status: 'stale' });
    expect(removeGroupedComparison(accepted, projection, [1])).toEqual({ status: 'invalid-path' });
    expect(removeGroupedComparison(accepted, projection, [1, 1])).toEqual({
      status: 'invalid-path',
    });
    expect(removeGroupedComparison(accepted, undefined, [0])).toEqual({ status: 'unsupported' });
  });

  it('shows why explicit empty joins cannot be silently pruned or cleared', () => {
    const onlyOne = compare('a');
    const emptyAnd: FilterExpression = { kind: 'and', operands: [] };
    const emptyOr: FilterExpression = { kind: 'or', operands: [] };
    const matches = (filter?: FilterExpression) =>
      projectCollection({
        records: ['a', 'b'].map((id) => ({ id, value: id })),
        query: filter === undefined ? {} : { filter },
        expanded: new Set(),
        access: { searchable: (value) => [value], property: (value) => value },
        columns: {},
      }).matchingIds;

    expect(matches()).toEqual(['a', 'b']);
    expect(matches(emptyAnd)).toEqual(['a', 'b']);
    expect(matches(emptyOr)).toEqual([]);
    expect(filterEquals(undefined, emptyAnd)).toBe(false);
    expect(matches(onlyOne)).toEqual(['a']);
    expect(matches({ kind: 'or', operands: [onlyOne, emptyAnd] })).toEqual(['a', 'b']);
    expect(matches({ kind: 'and', operands: [onlyOne, emptyOr] })).toEqual([]);
  });
});

describe('explicit comparison group operations', () => {
  const matches = (filter: FilterExpression) =>
    ['a', 'b', 'c'].filter((value) =>
      evaluateFilter(filter, value, {
        searchable: (record) => [record],
        property: (record) => record,
      }),
    );

  it('wraps only a contiguous ordered slice and keeps untouched branches by reference', () => {
    const untouched = { kind: 'and', operands: [compare('c')] } satisfies FilterExpression;
    const root = {
      kind: 'or',
      operands: [untouched, compare('a'), compare('a'), compare('b')],
    } satisfies FilterExpression;
    const projection = projectGroupedComparisons(root);
    const clone = cloneQuery({ filter: root }).filter!;
    const result = createComparisonGroup(clone, projection, { start: 1, count: 2, join: 'or' });
    expect(result).toEqual({
      status: 'proposed',
      filter: {
        kind: 'or',
        operands: [untouched, { kind: 'or', operands: [compare('a'), compare('a')] }, compare('b')],
      },
    });
    if (result.status !== 'proposed' || result.filter.kind !== 'or' || clone.kind !== 'or') return;
    expect(result.filter.operands[0]).toBe(clone.operands[0]);
    expect(result.filter.operands[2]).toBe(clone.operands[3]);
    expect(clone).toEqual(root);
    const singleton = createComparisonGroup(root, projection, { start: 3, count: 1, join: 'and' });
    expect(singleton).toEqual({
      status: 'proposed',
      filter: {
        kind: 'or',
        operands: [
          untouched,
          compare('a'),
          compare('a'),
          { kind: 'and', operands: [compare('b')] },
        ],
      },
    });
  });

  it('keeps both joins when grouping an explicit singleton root', () => {
    const root = { kind: 'or', operands: [compare('a')] } satisfies FilterExpression;
    expect(
      createComparisonGroup(root, projectGroupedComparisons(root), {
        start: 0,
        count: 1,
        join: 'and',
      }),
    ).toEqual({
      status: 'proposed',
      filter: { kind: 'or', operands: [{ kind: 'and', operands: [compare('a')] }] },
    });
  });

  it.each([
    ['and', ['a']],
    ['or', ['a', 'b', 'c']],
  ] as const)(
    'preserves truth when wrapping and ungrouping comparisons under the root %s join',
    (join, matching) => {
      const root = {
        kind: join,
        operands: [
          compare('a'),
          { ...compare('c'), operator: '!=' },
          { ...compare('b'), operator: '!=' },
        ],
      } satisfies FilterExpression;
      expect(matches(root)).toEqual(matching);
      const next = createComparisonGroup(root, projectGroupedComparisons(root), {
        start: 0,
        count: 2,
        join,
      });
      expect(next.status).toBe('proposed');
      if (next.status !== 'proposed') return;
      expect(matches(next.filter)).toEqual(matches(root));
      const restored = ungroupComparisonGroup(
        next.filter,
        projectGroupedComparisons(next.filter),
        [0],
      );
      expect(restored).toEqual({ status: 'proposed', filter: root });
      if (restored.status === 'proposed') expect(matches(restored.filter)).toEqual(matches(root));
    },
  );

  it('makes a mixed-join change explicit without widening the untouched comparison', () => {
    const untouched = { ...compare('c'), operator: '!=' } satisfies FilterExpression;
    const root = {
      kind: 'and',
      operands: [compare('a'), compare('b'), untouched],
    } satisfies FilterExpression;
    const next = createComparisonGroup(root, projectGroupedComparisons(root), {
      start: 0,
      count: 2,
      join: 'or',
    });
    expect(next).toEqual({
      status: 'proposed',
      filter: {
        kind: 'and',
        operands: [{ kind: 'or', operands: [compare('a'), compare('b')] }, untouched],
      },
    });
    expect(matches(root)).toEqual([]);
    if (next.status === 'proposed') expect(matches(next.filter)).toEqual(['a', 'b']);
  });

  it('removes one explicit subgroup occurrence and keeps a singleton root', () => {
    const first = { kind: 'and', operands: [compare('a')] } satisfies FilterExpression;
    const second = { kind: 'and', operands: [compare('a')] } satisfies FilterExpression;
    const root = { kind: 'or', operands: [first, second] } satisfies FilterExpression;
    const result = removeComparisonGroup(root, projectGroupedComparisons(root), [1]);
    expect(result).toEqual({ status: 'proposed', filter: { kind: 'or', operands: [first] } });
    if (result.status === 'proposed' && result.filter.kind === 'or') {
      expect(result.filter.operands[0]).toBe(first);
      expect(result.filter.operands[0]).not.toBe(second);
    }

    const different = {
      kind: 'or',
      operands: [first, { kind: 'and', operands: [compare('b')] }],
    } satisfies FilterExpression;
    const removed = removeComparisonGroup(different, projectGroupedComparisons(different), [1]);
    expect(matches(different)).toEqual(['a', 'b']);
    expect(removed.status).toBe('proposed');
    if (removed.status === 'proposed') expect(matches(removed.filter)).toEqual(['a']);
  });

  it('ungroups exactly the addressed duplicate and keeps comparison order and references', () => {
    const first = { kind: 'or', operands: [compare('b'), compare('a')] } satisfies FilterExpression;
    const second = {
      kind: 'or',
      operands: [compare('b'), compare('a')],
    } satisfies FilterExpression;
    const root = { kind: 'or', operands: [first, second] } satisfies FilterExpression;
    const result = ungroupComparisonGroup(root, projectGroupedComparisons(root), [1]);
    expect(result).toEqual({
      status: 'proposed',
      filter: { kind: 'or', operands: [first, ...second.operands] },
    });
    if (result.status !== 'proposed' || result.filter.kind !== 'or') return;
    expect(result.filter.operands[0]).toBe(first);
    expect(result.filter.operands[1]).toBe(second.operands[0]);
    expect(result.filter.operands[2]).toBe(second.operands[1]);
  });

  it('refuses invalid direct ranges and group paths without changing the basis', () => {
    const projection = projectGroupedComparisons(accepted);
    for (const [start, count] of [
      [0, 0],
      [-1, 1],
      [0.5, 1],
      [0, 1.5],
      [0, 2],
      [9, 1],
    ] as const) {
      expect(createComparisonGroup(accepted, projection, { start, count, join: 'and' })).toEqual({
        status: 'invalid-path',
      });
    }
    expect(removeComparisonGroup(accepted, projection, [0])).toEqual({ status: 'invalid-path' });
    expect(
      removeComparisonGroup(accepted, projection, [1, 0] as unknown as readonly [number]),
    ).toEqual({ status: 'invalid-path' });
    expect(removeComparisonGroup(accepted, projection, [9])).toEqual({ status: 'invalid-path' });
    expect(ungroupComparisonGroup(accepted, projection, [0])).toEqual({ status: 'invalid-path' });
    expect(ungroupComparisonGroup(accepted, projection, [1])).toEqual({ status: 'unsupported' });
    expect(projection?.basis).toEqual(accepted);
  });

  it('refuses stale and unsupported inputs and never silently empties the root', () => {
    const range = { start: 0, count: 1, join: 'and' } as const;
    const projection = projectGroupedComparisons(accepted);
    const stale = { ...accepted, operands: [...accepted.operands].reverse() };
    expect(createComparisonGroup(stale, projection, range)).toEqual({ status: 'stale' });
    expect(removeComparisonGroup(stale, projection, [1])).toEqual({ status: 'stale' });
    expect(ungroupComparisonGroup(stale, projection, [2])).toEqual({ status: 'stale' });
    expect(createComparisonGroup(compare('bare'), undefined, range)).toEqual({
      status: 'unsupported',
    });
    expect(removeComparisonGroup(undefined, undefined, [0])).toEqual({ status: 'unsupported' });

    const singleton = {
      kind: 'or',
      operands: [{ kind: 'and', operands: [compare('a')] }],
    } satisfies FilterExpression;
    expect(removeComparisonGroup(singleton, projectGroupedComparisons(singleton), [0])).toEqual({
      status: 'would-empty-root',
    });
    expect(matches(singleton)).toEqual(['a']);
  });
});

describe('grouped sibling movement and join changes', () => {
  const matches = (filter: FilterExpression) =>
    ['a', 'b', 'c', 'duplicate', 'other'].filter((value) =>
      evaluateFilter(filter, value, {
        searchable: (record) => [record],
        property: (record) => record,
      }),
    );

  it.each(['and', 'or'] as const)(
    'moves a root subgroup within %s while preserving truth and references',
    (join) => {
      const root = { ...accepted, kind: join };
      const projection = projectGroupedComparisons(root);
      const moved = moveGroupedOperand(root, projection, [1], 'previous');
      expect(moved).toEqual({
        status: 'proposed',
        filter: { kind: join, operands: [root.operands[1], root.operands[0], root.operands[2]] },
      });
      if (moved.status !== 'proposed' || moved.filter.kind !== join) return;
      expect(moved.filter.operands[0]).toBe(root.operands[1]);
      expect(moved.filter.operands[2]).toBe(root.operands[2]);
      expect(matches(moved.filter)).toEqual(matches(root));
      expect(
        moveGroupedOperand(moved.filter, projectGroupedComparisons(moved.filter), [0], 'next'),
      ).toEqual({ status: 'proposed', filter: root });
    },
  );

  it('moves the chosen duplicate only within its subgroup and accepts an equal captured clone', () => {
    const projection = projectGroupedComparisons(accepted);
    const clone = cloneQuery({ filter: accepted }).filter!;
    const moved = moveGroupedOperand(clone, projection, [2, 1], 'previous');
    expect(moved).toEqual({
      status: 'proposed',
      filter: {
        kind: 'or',
        operands: [
          accepted.operands[0],
          accepted.operands[1],
          {
            kind: 'or',
            operands: [compare('duplicate'), compare('other')],
          },
        ],
      },
    });
    if (moved.status !== 'proposed' || moved.filter.kind !== 'or' || clone.kind !== 'or') return;
    expect(moved.filter.operands[1]).toBe(clone.operands[1]);
    expect(matches(moved.filter)).toEqual(matches(clone));
    expect(clone).toEqual(accepted);
  });

  it('changes the root or subgroup join intentionally and preserves all operand order', () => {
    const group = { kind: 'or', operands: [compare('a'), compare('b')] } satisfies FilterExpression;
    const root = { kind: 'or', operands: [compare('c'), group] } satisfies FilterExpression;
    const projection = projectGroupedComparisons(root);
    expect(matches(root)).toEqual(['a', 'b', 'c']);

    const rootChange = changeComparisonJoin(root, projection, [], 'and');
    expect(rootChange).toEqual({
      status: 'proposed',
      filter: { kind: 'and', operands: root.operands },
    });
    if (rootChange.status === 'proposed') {
      expect(matches(rootChange.filter)).toEqual([]);
      if (rootChange.filter.kind === 'and') expect(rootChange.filter.operands).toBe(root.operands);
    }

    const groupChange = changeComparisonJoin(root, projection, [1], 'and');
    expect(groupChange).toEqual({
      status: 'proposed',
      filter: {
        kind: 'or',
        operands: [root.operands[0], { kind: 'and', operands: group.operands }],
      },
    });
    if (groupChange.status === 'proposed') {
      expect(matches(groupChange.filter)).toEqual(['c']);
      if (groupChange.filter.kind === 'or')
        expect(groupChange.filter.operands[0]).toBe(root.operands[0]);
    }
  });

  it('retains explicit singleton join shapes for either level', () => {
    const subgroup = { kind: 'and', operands: [compare('a')] } satisfies FilterExpression;
    const root = { kind: 'or', operands: [subgroup] } satisfies FilterExpression;
    const projection = projectGroupedComparisons(root);
    expect(changeComparisonJoin(root, projection, [], 'and')).toEqual({
      status: 'proposed',
      filter: { kind: 'and', operands: [subgroup] },
    });
    expect(changeComparisonJoin(root, projection, [0], 'or')).toEqual({
      status: 'proposed',
      filter: { kind: 'or', operands: [{ kind: 'or', operands: [compare('a')] }] },
    });
    expect(moveGroupedOperand(root, projection, [0], 'next')).toEqual({ status: 'unchanged' });
    expect(moveGroupedOperand(root, projection, [0, 0], 'previous')).toEqual({
      status: 'unchanged',
    });
  });

  it('ignores equal adjacent siblings and reselecting the same join', () => {
    const duplicate = compare('a');
    const root = { kind: 'and', operands: [duplicate, compare('a')] } satisfies FilterExpression;
    const projection = projectGroupedComparisons(root);
    expect(moveGroupedOperand(root, projection, [0], 'next')).toEqual({ status: 'unchanged' });
    expect(changeComparisonJoin(root, projection, [], 'and')).toEqual({ status: 'unchanged' });
    expect(changeComparisonJoin(accepted, projectGroupedComparisons(accepted), [1], 'and')).toEqual(
      { status: 'unchanged' },
    );
  });

  it('refuses stale, malformed, unsupported and out-of-range operations', () => {
    const projection = projectGroupedComparisons(accepted);
    const stale = { ...accepted, operands: [...accepted.operands].reverse() };
    expect(moveGroupedOperand(stale, projection, [1], 'next')).toEqual({ status: 'stale' });
    expect(changeComparisonJoin(stale, projection, [], 'and')).toEqual({ status: 'stale' });
    expect(moveGroupedOperand(accepted, undefined, [1], 'next')).toEqual({ status: 'unsupported' });
    expect(changeComparisonJoin(undefined, undefined, [], 'or')).toEqual({ status: 'unsupported' });
    expect(moveGroupedOperand(accepted, projection, [1], 'other' as 'next')).toEqual({
      status: 'unsupported',
    });
    expect(changeComparisonJoin(accepted, projection, [], 'not' as 'and')).toEqual({
      status: 'unsupported',
    });

    for (const path of [[0, 0], [2, 5], [3], [-1], [0.5], Array(2), [1, 0, 0]]) {
      expect(
        moveGroupedOperand(accepted, projection, path as unknown as GroupedComparisonPath, 'next'),
      ).toEqual({
        status: 'invalid-path',
      });
    }
    for (const path of [[0], [9], [-1], Array(1), [1, 0]]) {
      expect(
        changeComparisonJoin(accepted, projection, path as unknown as readonly [number], 'and'),
      ).toEqual({
        status: 'invalid-path',
      });
    }
  });
});

describe('deeper comparison groups', () => {
  const duplicate = compare('duplicate');
  const inner = { kind: 'or', operands: [duplicate, duplicate] } satisfies FilterExpression;
  const untouched = compare('untouched');
  const outer = { kind: 'and', operands: [inner, inner] } satisfies FilterExpression;
  const root = { kind: 'or', operands: [outer, untouched] } satisfies FilterExpression;

  it('replaces the addressed duplicate and preserves each unchanged sibling', () => {
    const projection = projectGroupedComparisons(root);
    expect(projection?.basis).toEqual(root);
    const result = replaceGroupedComparison(root, projection, [0, 1, 1], change);
    const comparison = { kind: 'compare', ...change };
    expect(result).toEqual({
      status: 'proposed',
      filter: {
        ...root,
        operands: [
          { ...outer, operands: [inner, { ...inner, operands: [duplicate, comparison] }] },
          untouched,
        ],
      },
    });
    if (result.status !== 'proposed' || result.filter.kind !== 'or') {
      throw new Error('Expected edited root');
    }
    const [nextOuter, nextUntouched] = result.filter.operands;
    expect(nextUntouched).toBe(untouched);
    expect(nextOuter?.kind === 'and' && nextOuter.operands[0]).toBe(inner);
    expect(replaceGroupedComparison(result.filter, projection, [0, 1, 1], change)).toEqual({
      status: 'stale',
    });
  });

  it('removes a nested group without flattening the parent or emptying it', () => {
    const result = removeComparisonGroup(root, projectGroupedComparisons(root), [0, 1]);
    expect(result).toEqual({
      status: 'proposed',
      filter: { ...root, operands: [{ ...outer, operands: [inner] }, untouched] },
    });
    if (result.status !== 'proposed') throw new Error('Expected removal');
    expect(
      removeComparisonGroup(result.filter, projectGroupedComparisons(result.filter), [0, 0]),
    ).toEqual({ status: 'would-empty-group' });
  });

  it('projects deeply nested comparison groups without overflowing the call stack', () => {
    let deep: FilterExpression = compare('leaf');
    for (let depth = 0; depth < 2_000; depth += 1) {
      deep = { kind: depth % 2 === 0 ? 'and' : 'or', operands: [deep] };
    }
    const projection = projectGroupedComparisons(deep);
    expect(projection?.join).toBe('or');
    expect(projection?.entries).toHaveLength(1);
    let unsupported: FilterExpression = { kind: 'text', text: 'unsupported' };
    for (let depth = 0; depth < 5_000; depth += 1) {
      unsupported = { kind: 'and', operands: [unsupported] };
    }
    expect(projectGroupedComparisons(unsupported)).toBeUndefined();
  });
});
