import { describe, expect, it } from 'vitest';

import { hierarchyPositions } from '../src/index';

const at = (...depths: number[]) => depths.map((depth) => ({ depth }));
const triples = (items: Parameters<typeof hierarchyPositions>[0], options = {}) =>
  hierarchyPositions(items, options).map((p) => [p.level, p.positionInSet, p.setSize]);

describe('hierarchy positions', () => {
  it('counts siblings within each displayed group, across interleaved descendants', () => {
    // a, a1, a1x, a2, b, b1
    expect(triples(at(0, 1, 2, 1, 0, 1))).toEqual([
      [1, 1, 2],
      [2, 1, 2],
      [3, 1, 1],
      [2, 2, 2],
      [1, 2, 2],
      [2, 1, 1],
    ]);
  });

  it('places roots of a later page after the earlier pages, out of the known total', () => {
    expect(triples(at(0, 1, 0), { rootOffset: 10, rootTotal: 25 })).toEqual([
      [1, 11, 25],
      [2, 1, 1],
      [1, 12, 25],
    ]);
    expect(triples(at(0, 0), { rootOffset: 4 })).toEqual([
      [1, 5, 6],
      [1, 6, 6],
    ]);
    expect(triples(at(0, 0), { rootTotal: 'unknown' })).toEqual([
      [1, 1, -1],
      [1, 2, -1],
    ]);
  });

  it('counts a continuation as a peer and makes its group size unknown', () => {
    const items = [{ depth: 0 }, { depth: 1 }, { depth: 1 }, { depth: 1, continuation: true }];
    expect(triples(items)).toEqual([
      [1, 1, 1],
      [2, 1, -1],
      [2, 2, -1],
      [2, 3, -1],
    ]);
  });

  it('counts every displayed sibling, context rows included', () => {
    // A context ancestor and the matching sibling beside it are both displayed peers.
    expect(triples(at(0, 1, 2, 1))).toEqual([
      [1, 1, 1],
      [2, 1, 2],
      [3, 1, 1],
      [2, 2, 2],
    ]);
  });
});
