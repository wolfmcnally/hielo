import { describe, expect, it } from 'vitest';

import { planExpansion } from '../src/index';
import type { ExpansionNode } from '../src/index';

// A tree written as `id: [children]`; ids ending in `?` need a listing.
function tree(shape: Record<string, readonly string[] | undefined>): ExpansionNode[] {
  return Object.entries(shape).map(([key, children]) => {
    const needsLoad = key.endsWith('?');
    const id = needsLoad ? key.slice(0, -1) : key;
    return { id, children, needsLoad, expandable: needsLoad || (children?.length ?? 0) > 0 };
  });
}
const ids = (set: ReadonlySet<string>) => [...set].sort();

describe('expansion planner', () => {
  const local = tree({ a: ['a1', 'a2'], a1: ['x', 'y'], a2: [], x: [], y: [], b: ['b1'], b1: [] });

  it('opens every displayed branch breadth first within the row limit', () => {
    const plan = planExpansion(local, new Set(), {
      roots: ['a', 'b'],
      scope: 'all',
      maxRows: 5,
      maxLoads: 0,
    });
    expect(ids(plan.expanded)).toEqual(['a', 'a1', 'b']);
    expect(plan).toMatchObject({ added: 3, rows: 5, loads: 0, stopped: undefined });
  });

  it('stops before the branch that would pass the row limit, at exactly the limit', () => {
    const plan = planExpansion(local, new Set(), {
      roots: ['a', 'b'],
      scope: 'all',
      maxRows: 3,
      maxLoads: 0,
    });
    expect(ids(plan.expanded)).toEqual(['a', 'b']);
    expect(plan).toMatchObject({ rows: 3, stopped: 'rows' });
  });

  it('counts the subtree of a descendant that stayed expanded under a closed parent', () => {
    // a is closed but a1 is still expanded: opening a shows a1, a2, x and y.
    const plan = planExpansion(local, new Set(['a1']), {
      roots: ['a'],
      scope: 'all',
      maxRows: 3,
      maxLoads: 0,
    });
    expect(plan).toMatchObject({ added: 0, stopped: 'rows' });
  });

  it('charges a listing for an exposed descendant that needs one, even when it is not new', () => {
    const remote = tree({ p: ['q'], 'q?': undefined });
    const blocked = planExpansion(remote, new Set(['q']), {
      roots: ['p'],
      scope: 'all',
      maxRows: 10,
      maxLoads: 0,
    });
    expect(blocked).toMatchObject({ added: 0, loads: 0, stopped: 'loads' });
    const allowed = planExpansion(remote, new Set(['q']), {
      roots: ['p'],
      scope: 'all',
      maxRows: 10,
      maxLoads: 1,
    });
    // p's child q, and q's loading row.
    expect(allowed).toMatchObject({ added: 1, rows: 2, loads: 1, stopped: undefined });
  });

  it('counts both the retained rows and a listing for a stale node', () => {
    const stale = tree({ 's?': ['s1', 's2'], s1: [], s2: [] });
    const plan = planExpansion(stale, new Set(), {
      roots: ['s'],
      scope: 'all',
      maxRows: 10,
      maxLoads: 5,
    });
    expect(plan).toMatchObject({ added: 1, rows: 3, loads: 1 });
  });

  it('opens only the siblings of an item, one level', () => {
    const plan = planExpansion(local, new Set(['a']), {
      roots: ['a', 'b'],
      scope: { siblingsOf: 'a1' },
      maxRows: 100,
      maxLoads: 0,
    });
    // a1 opens; a2 has no children; nothing below a1 or under b.
    expect(ids(plan.expanded)).toEqual(['a', 'a1']);
  });

  it('touches only the given roots and their descendants', () => {
    const plan = planExpansion(local, new Set(), {
      roots: ['b'],
      scope: 'all',
      maxRows: 100,
      maxLoads: 0,
    });
    expect(ids(plan.expanded)).toEqual(['b']);
  });

  it('opens shallower branches first, whether their parent was already open or not', () => {
    // A and A1 stay open from before; B is closed. Level by level: B, then B1, then A11.
    const mixed = tree({ a: ['a1'], a1: ['a11'], a11: ['x'], x: [], b: ['b1'], b1: ['y'], y: [] });
    const plan = planExpansion(mixed, new Set(['a', 'a1']), {
      roots: ['a', 'b'],
      scope: 'all',
      maxRows: 2,
      maxLoads: 0,
    });
    expect(ids(plan.expanded)).toEqual(['a', 'a1', 'b', 'b1']);
    expect(plan).toMatchObject({ rows: 2, stopped: 'rows' });
  });

  it('counts the state row a branch shows, so an empty branch does not open at no rows', () => {
    const empty: ExpansionNode[] = [
      { id: 'e', children: [], needsLoad: false, expandable: true, stateRows: 1 },
    ];
    expect(
      planExpansion(empty, new Set(), { roots: ['e'], scope: 'all', maxRows: 0, maxLoads: 0 }),
    ).toMatchObject({ added: 0, stopped: 'rows' });
  });

  it('opens nothing for siblings of an item that is not displayed', () => {
    // c1 sits under a closed root: it is not displayed on this page.
    const plan = planExpansion(local, new Set(), {
      roots: ['a', 'b'],
      scope: { siblingsOf: 'x' },
      maxRows: 100,
      maxLoads: 0,
    });
    expect(plan).toMatchObject({ added: 0, stopped: undefined });
    expect(
      planExpansion(local, new Set(), {
        roots: ['a', 'b'],
        scope: { siblingsOf: 'unknown' },
        maxRows: 100,
        maxLoads: 0,
      }),
    ).toMatchObject({ added: 0 });
  });

  it('walks a very deep chain of open branches without exhausting the stack', () => {
    const depth = 50_000;
    const chain: ExpansionNode[] = Array.from({ length: depth }, (_, n) => ({
      id: `n${n}`,
      children: n + 1 < depth ? [`n${n + 1}`] : [],
      needsLoad: false,
      expandable: n + 1 < depth,
    }));
    const open = new Set(chain.slice(1).map((node) => node.id));
    const plan = planExpansion(chain, open, {
      roots: ['n0'],
      scope: 'all',
      maxRows: depth,
      maxLoads: 0,
    });
    expect(plan).toMatchObject({ added: 1, rows: depth - 1 });
  });
});
