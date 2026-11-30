// Referential integrity of the hand-written acceptance vectors under fixtures/. The
// vectors are consumed by later phases' contract tests; a dangling id or a wrong depth
// here would otherwise surface there as an engine failure that is really a typo.
import { readFileSync } from 'node:fs';

import { describe, expect, it } from 'vitest';

function load(name) {
  return JSON.parse(readFileSync(new URL(`../fixtures/${name}`, import.meta.url), 'utf8'));
}

function index(dataset) {
  const byId = new Map();
  for (const record of dataset.records) {
    expect(byId.has(record.id), `duplicate id ${record.id}`).toBe(false);
    byId.set(record.id, record);
  }
  return byId;
}

function depthOf(byId, id) {
  const seen = new Set();
  let depth = 0;
  let record = byId.get(id);
  while (record.parentId !== null) {
    expect(seen.has(record.id), `cycle through ${record.id}`).toBe(false);
    seen.add(record.id);
    record = byId.get(record.parentId);
    depth += 1;
  }
  return depth;
}

function referencedIds(value) {
  if (Array.isArray(value)) {
    return value.flatMap(referencedIds);
  }
  if (value === null || typeof value !== 'object') {
    return [];
  }
  return Object.entries(value).flatMap(([key, item]) => {
    if (key === 'id' || key === 'expanded' || key === 'userExpanded' || key === 'disabled') {
      return [item].flat();
    }
    if (key === 'expect' && Array.isArray(item)) {
      return item;
    }
    return referencedIds(item);
  });
}

const tree = load('object-tree.json');
const byId = index(tree);

describe('fixture object-tree.json', () => {
  it('has a parent for every child and no cycle', () => {
    for (const record of tree.records) {
      if (record.parentId !== null) {
        expect(
          byId.has(record.parentId),
          `${record.id} names missing parent ${record.parentId}`,
        ).toBe(true);
      }
      depthOf(byId, record.id);
    }
  });
});

describe.each(['hierarchical-pagination.json', 'selection.json'])('fixture %s', (name) => {
  const fixture = load(name);

  it('uses the object tree', () => {
    expect(fixture.dataset).toBe('object-tree.json');
  });

  it('references only ids the dataset holds', () => {
    const missing = referencedIds(fixture.scenarios).filter((id) => !byId.has(id));
    expect(missing).toEqual([]);
  });
});

describe('fixture hierarchical-pagination.json rows', () => {
  it('give every row the depth of its ancestor chain', () => {
    for (const scenario of load('hierarchical-pagination.json').scenarios) {
      for (const step of scenario.steps) {
        for (const row of step.expect.rows) {
          expect(row.depth, `${scenario.name}: ${row.id}`).toBe(depthOf(byId, row.id));
        }
      }
    }
  });
});
