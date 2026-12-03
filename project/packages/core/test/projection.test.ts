import { describe, expect, it } from 'vitest';

import { InvalidCollectionError, projectCollection } from '../src/index';
import type { ProjectionInput, ResourceRecord } from '../src/index';
import { flatRecords } from './fixture-records';

type Volume = (typeof flatRecords)[number]['value'];
const access: ProjectionInput<Volume>['access'] = {
  searchable: (value) => [value.name],
  property: (value, property) => (value as Record<string, unknown>)[property],
};
const columns: ProjectionInput<Volume>['columns'] = {
  name: { value: (value) => value.name },
  size: { value: (value) => value.size },
};
const flat = (query: ProjectionInput<Volume>['query']) =>
  projectCollection({ records: flatRecords, query, expanded: new Set(), access, columns });
const ids = (result: ReturnType<typeof flat>) => result.rows.map((row) => row.record.id);

describe('flat projection', () => {
  it('pages sorted roots and clamps an integer index to the pages that exist', () => {
    const sort = [{ columnId: 'size', direction: 'desc' as const }];
    const second = flat({ sort, page: { kind: 'offset', index: 2, size: 3 } });
    expect(ids(second)).toEqual(['volume:vol-0003', 'volume:vol-0001', 'volume:vol-0002']);
    expect([second.rootCount, second.pageCount, second.pageIndex]).toEqual([8, 3, 2]);
    expect(flat({ sort, page: { kind: 'offset', index: 9, size: 3 } }).pageIndex).toBe(3);
    expect(flat({ sort, page: { kind: 'offset', index: -4, size: 3 } }).pageIndex).toBe(1);
    expect(flat({ sort, page: { kind: 'offset', index: -1e20, size: 3 } }).pageIndex).toBe(1);
    expect(flat({ sort, page: { kind: 'offset', index: 1e20, size: 3 } }).pageIndex).toBe(3);
  });

  it('combines free text and a filter expression with AND', () => {
    const result = flat({
      text: 'cache',
      filter: { kind: 'compare', property: 'status', operator: '=', value: 'in-use' },
    });
    expect(ids(result)).toEqual(['volume:vol-0001']);
    expect(result.matchingIds).toEqual(['volume:vol-0001']);
  });

  it('shows one empty page for an empty result', () => {
    const result = flat({
      text: 'nothing matches this',
      page: { kind: 'offset', index: 1, size: 3 },
    });
    expect([
      result.rows.length,
      result.rootCount,
      result.matchingCount,
      result.pageCount,
      result.pageIndex,
    ]).toEqual([0, 0, 0, 1, 1]);
  });

  it('refuses cursor pages and malformed page numbers', () => {
    expect(() => flat({ page: { kind: 'cursor', size: 3 } })).toThrow(
      'local collections page by offset',
    );
    expect(() => flat({ page: { kind: 'offset', index: 1.5, size: 3 } })).toThrow(
      'invalid page index: 1.5',
    );
    expect(() => flat({ page: { kind: 'offset', index: Number.NaN, size: 3 } })).toThrow(
      'invalid page index: NaN',
    );
    expect(() => flat({ page: { kind: 'offset', index: 1, size: 0 } })).toThrow(
      'invalid page size: 0',
    );
  });

  it('refuses records that break the hierarchy invariants', () => {
    const records: ResourceRecord<Volume>[] = [...flatRecords, flatRecords[0]!];
    expect(() =>
      projectCollection({ records, query: {}, expanded: new Set(), access, columns }),
    ).toThrow(InvalidCollectionError);
  });

  it('projects a very deep chain without exhausting the stack', () => {
    const depth = 20000;
    const records: ResourceRecord<{ name: string }>[] = Array.from(
      { length: depth },
      (_, index) => ({
        id: `n${index}`,
        value: { name: `node ${index}` },
        ...(index === 0 ? {} : { parentId: `n${index - 1}` }),
      }),
    );
    const result = projectCollection({
      records,
      query: { text: `node ${depth - 1}` },
      expanded: new Set(),
      access: { searchable: (value) => [value.name], property: () => undefined },
      columns: {},
    });
    expect(result.rows.length).toBe(depth);
    expect(result.matchingIds).toEqual([`n${depth - 1}`]);
  });

  it('projects a very wide sibling group without exhausting the stack', () => {
    const width = 150_000;
    const records: ResourceRecord<{ name: string }>[] = [
      { id: 'root', value: { name: 'root' } },
      { id: 'middle', value: { name: 'middle' }, parentId: 'root' },
      ...Array.from({ length: width }, (_, index) => ({
        id: `leaf${index}`,
        value: { name: `leaf ${index}` },
        parentId: 'middle',
      })),
    ];
    const result = projectCollection({
      records,
      query: {},
      expanded: new Set(['root', 'middle']),
      access: { searchable: (value) => [value.name], property: () => undefined },
      columns: {},
    });
    expect([result.rows.length, result.matchingIds.length]).toEqual([width + 2, width + 2]);
  });
});

describe('row expansion facts', () => {
  type Named = { readonly name: string };
  const node = (id: string, parentId?: string, hasChildren?: boolean): ResourceRecord<Named> => ({
    id,
    value: { name: id },
    ...(parentId === undefined ? {} : { parentId }),
    ...(hasChildren === undefined ? {} : { hasChildren }),
  });
  // docs (no flag) ─ notes, readme;  empty (claims children, has none);  leaf
  const records = [
    node('docs'),
    node('notes', 'docs'),
    node('readme', 'docs'),
    node('empty', undefined, true),
    node('leaf'),
  ];
  const facts = (query: ProjectionInput<Named>['query'], expanded: string[]) =>
    projectCollection({
      records,
      query,
      expanded: new Set(expanded),
      access: { searchable: (value) => [value.name], property: () => undefined },
      columns: {},
    }).rows.map((row) => [row.record.id, row.expandable, row.expanded]);

  it('makes a local record expandable only when it has child records', () => {
    expect(facts({}, ['docs', 'empty', 'leaf'])).toEqual([
      ['docs', true, true],
      ['notes', false, false],
      ['readme', false, false],
      ['empty', false, false],
      ['leaf', false, false],
    ]);
    expect(facts({}, [])[0]).toEqual(['docs', true, false]);
  });

  it('shows every branch leading to a match open while searching, whatever the expansion', () => {
    expect(facts({ text: 'notes' }, [])).toEqual([
      ['docs', true, true],
      ['notes', false, false],
    ]);
  });

  it('skips searchable normalization when only a structured filter is active and caches sort keys', () => {
    let searchableCalls = 0;
    let sortValueCalls = 0;
    const result = projectCollection({
      records,
      query: {
        filter: { kind: 'compare', property: 'name', operator: '!=', value: 'empty' },
        sort: [{ columnId: 'name', direction: 'asc' }],
      },
      expanded: new Set(),
      access: {
        searchable: (value) => {
          searchableCalls += 1;
          return [value.name];
        },
        property: (value, property) => (property === 'name' ? value.name : undefined),
      },
      columns: {
        name: {
          value: (value) => {
            sortValueCalls += 1;
            return value.name;
          },
        },
      },
    });
    expect(searchableCalls).toBe(0);
    expect(sortValueCalls).toBeLessThanOrEqual(records.length);
    expect(result.rows.map((row) => row.record.id)).toEqual(['docs', 'notes', 'readme', 'leaf']);

    let unsortedCalls = 0;
    projectCollection({
      records,
      query: {},
      expanded: new Set(),
      access: { searchable: (value) => [value.name], property: () => undefined },
      columns: {
        name: {
          value: (value) => {
            unsortedCalls += 1;
            return value.name;
          },
        },
      },
    });
    expect(unsortedCalls).toBe(0);
  });
});
