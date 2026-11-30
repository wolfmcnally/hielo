// Seeded property checks: small random forests, fixed seeds, so failures are reproducible.
import { describe, expect, it } from 'vitest';

import { projectCollection } from '../src/index';
import type { ProjectionInput, ResourceRecord, SortRule } from '../src/index';

interface Node {
  readonly name: string;
  readonly size: number;
}

function random(seed: number): () => number {
  let state = seed >>> 0;
  return () => {
    state = (state + 0x6d2b79f5) >>> 0;
    let t = state;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function forest(seed: number): ResourceRecord<Node>[] {
  const next = random(seed);
  const count = 1 + Math.floor(next() * 40);
  const letters = 'abcde';
  return Array.from({ length: count }, (_, index) => {
    const parent = index === 0 || next() < 0.3 ? undefined : Math.floor(next() * index);
    const name = Array.from(
      { length: 1 + Math.floor(next() * 3) },
      () => letters[Math.floor(next() * letters.length)],
    ).join('');
    return {
      id: `r${index}`,
      value: { name, size: Math.floor(next() * 5) },
      ...(parent === undefined ? {} : { parentId: `r${parent}` }),
    };
  });
}

const access: ProjectionInput<Node>['access'] = {
  searchable: (value) => [value.name],
  property: (value, property) => (value as unknown as Record<string, unknown>)[property],
};
const columns: ProjectionInput<Node>['columns'] = {
  name: { value: (value) => value.name },
  size: { value: (value) => value.size },
};
const sorts: SortRule[][] = [
  [],
  [{ columnId: 'name', direction: 'asc' }],
  [
    { columnId: 'size', direction: 'desc' },
    { columnId: 'name', direction: 'asc' },
  ],
];
const seeds = Array.from({ length: 60 }, (_, index) => index + 1);

describe('projection properties', () => {
  it.each(seeds)('sorting never changes which records are shown (seed %i)', (seed) => {
    const records = forest(seed);
    const everything = new Set(records.map((record) => record.id));
    for (const sort of sorts) {
      const shown = projectCollection({
        records,
        query: { sort },
        expanded: everything,
        access,
        columns,
      }).rows.map((row) => row.record.id);
      expect(new Set(shown)).toEqual(everything);
      expect(shown.length).toBe(records.length);
    }
  });

  it.each(seeds)(
    'every displayed match has all its ancestors displayed, and nothing else is shown (seed %i)',
    (seed) => {
      const records = forest(seed);
      const byId = new Map(records.map((record) => [record.id, record]));
      const text = 'ab';
      const result = projectCollection({
        records,
        query: { text },
        expanded: new Set(),
        access,
        columns,
      });
      const shown = new Set(result.rows.map((row) => row.record.id));
      const expected = new Set<string>();
      for (const record of records) {
        if (record.value.name.includes(text)) {
          for (
            let at: ResourceRecord<Node> | undefined = record;
            at !== undefined;
            at = at.parentId === undefined ? undefined : byId.get(at.parentId)
          ) {
            expected.add(at.id);
          }
        }
      }
      expect(shown).toEqual(expected);
      expect(result.matchingCount).toBe(
        records.filter((record) => record.value.name.includes(text)).length,
      );
    },
  );

  it.each(seeds)('pages partition the sorted roots exactly once (seed %i)', (seed) => {
    const records = forest(seed);
    const query = { sort: sorts[2]! };
    const all = projectCollection({ records, query, expanded: new Set(), access, columns });
    const size = 1 + (seed % 4);
    const paged: string[] = [];
    for (let index = 1; index <= Math.max(1, Math.ceil(all.rootCount / size)); index += 1) {
      paged.push(
        ...projectCollection({
          records,
          query: { ...query, page: { kind: 'offset', index, size } },
          expanded: new Set(),
          access,
          columns,
        }).rows.map((row) => row.record.id),
      );
    }
    expect(paged).toEqual(all.rows.map((row) => row.record.id));
  });
});
