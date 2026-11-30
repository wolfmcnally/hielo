import { projectCollection } from '@wolfmcnally/hielo-core';
import type { ResourceRecord, SourceCapabilities } from '@wolfmcnally/hielo-core';
import { describe, expect, it } from 'vitest';

import {
  arrangeColumns,
  columnData,
  groupedOrder,
  placeColumn,
  queryFromPreferences,
  stepColumn,
  stickyOffsets,
} from '../src/lib/table/columns';
import { firstPage } from '../src/lib/query/query';
import type { TableColumn } from '../src/lib/table/columns';
import { englishMessages } from '../src/lib/locale/messages';

const reasons = englishMessages.preferences;

type File = { readonly name: string; readonly size: number; readonly kind: string };
const columns: TableColumn<File>[] = [
  { id: 'name', header: 'Name', value: (f) => f.name },
  { id: 'size', header: 'Size', value: (f) => f.size, minWidth: 100, maxWidth: 300 },
  { id: 'kind', header: 'Type', value: (f) => f.kind, searchable: false },
];
const ids = (arranged: { column: { id: string } }[]) => arranged.map((entry) => entry.column.id);

describe('arrangeColumns', () => {
  it('orders listed columns first, then the rest, ignoring unknown and repeated ids', () => {
    const arranged = arrangeColumns(columns, {
      version: 1,
      columns: [
        { id: 'kind', visible: true },
        { id: 'gone', visible: true },
        { id: 'size', visible: false },
        { id: 'kind', visible: false },
      ],
    });
    expect(ids(arranged)).toEqual(['kind', 'name']);
  });

  it('clamps widths to the column bounds', () => {
    const arranged = arrangeColumns(columns, {
      version: 1,
      columns: [
        { id: 'size', visible: true, width: 40 },
        { id: 'name', visible: true, width: 5000 },
      ],
    });
    expect(arranged.map((entry) => entry.width)).toEqual([100, 1200, undefined]);
  });

  it('keeps the row-header column and non-hideable columns when everything is hidden', () => {
    const fixed = [...columns.slice(0, 2), { ...columns[2]!, hideable: false }];
    const arranged = arrangeColumns(fixed, {
      version: 1,
      columns: fixed.map((column) => ({ id: column.id, visible: false })),
    });
    expect(ids(arranged)).toEqual(['name', 'kind']);
  });
});

describe('columnData', () => {
  const records: ResourceRecord<File>[] = [
    { id: 'b', value: { name: 'beta', size: 2, kind: 'csv' } },
    { id: 'a', value: { name: 'alpha', size: 10, kind: 'log' } },
    { id: 'c', value: { name: 'gamma', size: 1, kind: 'csv' } },
  ];
  const project = (query: Parameters<typeof projectCollection>[0]['query']) =>
    projectCollection({ records, query, expanded: new Set(), ...columnData(columns) }).rows.map(
      (row) => row.record.id,
    );

  it('sorts by the column value and its comparator', () => {
    expect(project({ sort: [{ columnId: 'size', direction: 'asc' }] })).toEqual(['c', 'b', 'a']);
    const reversed = columnData([
      { ...columns[0]!, compare: (x, y) => String(y).localeCompare(String(x)) },
    ]);
    const rows = projectCollection({
      records,
      query: { sort: [{ columnId: 'name', direction: 'asc' }] },
      expanded: new Set(),
      ...reversed,
    }).rows;
    expect(rows.map((row) => row.record.id)).toEqual(['c', 'b', 'a']);
  });

  it('searches a number column by its raw value, not by locale display text', () => {
    const big: ResourceRecord<File>[] = [
      { id: 'k', value: { name: 'kilo', size: 1234.5, kind: 'csv' } },
    ];
    const { access } = columnData([
      columns[0]!,
      { id: 'size', header: 'Size', value: (v: File) => v.size, searchable: true },
    ]);
    expect(access.searchable(big[0]!.value), 'search read formatted text').toEqual([
      'kilo',
      '1234.5',
    ]);
  });

  it('searches only searchable text columns and filters by column id', () => {
    expect(project({ text: 'csv' })).toEqual([]);
    expect(project({ text: 'alp' })).toEqual(['a']);
    expect(
      project({ filter: { kind: 'compare', property: 'kind', operator: '=', value: 'csv' } }),
    ).toEqual(['b', 'c']);
  });
});

describe('queryFromPreferences and firstPage', () => {
  const all: SourceCapabilities = {
    textSearch: true,
    filtering: true,
    sorting: true,
    paging: ['offset', 'cursor'],
    totalCount: true,
    matchingCount: true,
    selectAllMatching: false,
  };
  const saved = {
    version: 1 as const,
    pageSize: 50,
    sort: [
      { columnId: 'size', direction: 'desc' as const },
      { columnId: 'gone', direction: 'asc' as const },
    ],
  };

  it('prefers offset pages, then cursor pages, then none', () => {
    expect(queryFromPreferences(saved, all, columns)).toEqual({
      page: { kind: 'offset', index: 1, size: 50 },
      sort: [{ columnId: 'size', direction: 'desc' }],
    });
    expect(queryFromPreferences(undefined, { ...all, paging: ['cursor'] }).page).toEqual({
      kind: 'cursor',
      size: 20,
    });
    expect(queryFromPreferences(saved, { ...all, paging: [] }, columns).page).toBeUndefined();
  });

  it('seeds no sort for a source that cannot sort', () => {
    expect(queryFromPreferences(saved, { ...all, sorting: false }, columns).sort).toBeUndefined();
  });

  it('drops a cursor and resets an offset index on a scope change', () => {
    expect(firstPage({ text: 'x', page: { kind: 'cursor', cursor: 'c9', size: 20 } })).toEqual({
      text: 'x',
      page: { kind: 'cursor', size: 20 },
    });
    expect(firstPage({ page: { kind: 'offset', index: 4, size: 20 } }, 50).page).toEqual({
      kind: 'offset',
      index: 1,
      size: 50,
    });
    expect(firstPage({ text: 'x' })).toEqual({ text: 'x' });
  });
});

describe('stickyOffsets', () => {
  it('offsets leading columns from the start and trailing ones from the end, marking the edges', () => {
    // Selection (32), two data columns, the rest scrolling, actions (48).
    const places = stickyOffsets([32, 100, 120, 90, 48], 3, 1);
    expect(places).toEqual([
      { side: 'start', offset: 0, edge: false },
      { side: 'start', offset: 32, edge: false },
      { side: 'start', offset: 132, edge: true },
      undefined,
      { side: 'end', offset: 0, edge: true },
    ]);
  });

  it('always leaves a column to scroll: the trailing count gives way first', () => {
    expect(stickyOffsets([10, 10, 10], 2, 2).map((place) => place?.side)).toEqual([
      'start',
      'start',
      undefined,
    ]);
    expect(stickyOffsets([10, 10], 5, 0).map((place) => place?.side)).toEqual(['start', undefined]);
  });
});

describe('groupedOrder', () => {
  const groups: Record<string, string> = { b: 'g', d: 'g' };
  const of = (id: string) => groups[id];
  const entries = (ids: string) => [...ids].map((id) => ({ id }));
  it('gathers a group at its first member, members in their relative order', () => {
    expect(
      groupedOrder(entries('abcd'), of)
        .map((e) => e.id)
        .join(''),
    ).toBe('abdc');
    expect(
      groupedOrder(entries('dcab'), of)
        .map((e) => e.id)
        .join(''),
    ).toBe('dbca');
  });

  it('leaves an already contiguous order, and ungrouped entries, as they are', () => {
    expect(
      groupedOrder(entries('abdc'), of)
        .map((e) => e.id)
        .join(''),
    ).toBe('abdc');
    expect(
      groupedOrder(entries('ace'), of)
        .map((e) => e.id)
        .join(''),
    ).toBe('ace');
  });
});

describe('stepColumn and placeColumn', () => {
  // x and y are ungrouped; g1 and g2 form one group.
  const groups: Record<string, string> = { g1: 'g', g2: 'g' };
  const of = (id: string) => groups[id];
  const entries = (...ids: string[]) => ids.map((id) => ({ id }));
  const ids = (result: { id: string }[] | string) =>
    typeof result === 'string' ? result : result.map((entry) => entry.id).join(' ');

  it('moves a grouped column only among its group', () => {
    expect(ids(stepColumn(entries('g1', 'g2', 'x'), 'g1', 1, of, reasons))).toBe('g2 g1 x');
    expect(ids(stepColumn(entries('x', 'g1', 'g2'), 'g1', -1, of, reasons))).toBe(
      'Stays with its group',
    );
    expect(ids(stepColumn(entries('g1', 'g2', 'x'), 'g2', 1, of, reasons))).toBe(
      'Stays with its group',
    );
  });

  it('moves any other column past a whole group in one step', () => {
    expect(ids(stepColumn(entries('x', 'g1', 'g2', 'y'), 'x', 1, of, reasons))).toBe('g1 g2 x y');
    expect(ids(stepColumn(entries('x', 'g1', 'g2', 'y'), 'y', -1, of, reasons))).toBe('x y g1 g2');
    expect(ids(stepColumn(entries('x', 'y'), 'x', -1, of, reasons))).toBe('Already first');
  });

  it('places a grouped column only beside a member of its group', () => {
    expect(ids(placeColumn(entries('g1', 'g2', 'x'), 'g1', 'x', 'after', of, reasons))).toBe(
      'Stays with its group',
    );
    expect(ids(placeColumn(entries('g1', 'g2', 'x'), 'g1', 'g2', 'after', of, reasons))).toBe(
      'g2 g1 x',
    );
  });

  it('places any other column beside a whole group, never inside it', () => {
    expect(ids(placeColumn(entries('x', 'g1', 'g2', 'y'), 'x', 'g1', 'after', of, reasons))).toBe(
      'g1 g2 x y',
    );
    expect(ids(placeColumn(entries('x', 'g1', 'g2', 'y'), 'y', 'g2', 'before', of, reasons))).toBe(
      'x y g1 g2',
    );
    expect(ids(placeColumn(entries('x', 'y'), 'x', 'y', 'before', of, reasons))).toBe(
      'Already here',
    );
  });
});
