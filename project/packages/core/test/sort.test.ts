import { describe, expect, it } from 'vitest';

import { compareValues, createComparator } from '../src/index';
import type { SortColumn } from '../src/index';

interface Row {
  readonly id: string;
  readonly name?: unknown;
  readonly size?: unknown;
}
const columns: Record<string, SortColumn<Row>> = {
  name: { value: (row) => row.name },
  size: { value: (row) => row.size },
  length: { value: (row) => row.name, compare: (a, b) => String(a).length - String(b).length },
};
const ids = (rows: Row[]) => rows.map((row) => row.id);

describe('sorting', () => {
  it('keeps source order for ties and puts missing values last in both directions', () => {
    const rows: Row[] = [
      { id: 'a', name: 'b' },
      { id: 'b' },
      { id: 'c', name: 'a' },
      { id: 'd', name: 'b' },
      { id: 'e', name: null },
    ];
    expect(
      ids([...rows].sort(createComparator([{ columnId: 'name', direction: 'asc' }], columns))),
    ).toEqual(['c', 'a', 'd', 'b', 'e']);
    expect(
      ids([...rows].sort(createComparator([{ columnId: 'name', direction: 'desc' }], columns))),
    ).toEqual(['a', 'd', 'c', 'b', 'e']);
  });

  it('breaks ties with later keys in priority order', () => {
    const rows: Row[] = [
      { id: 'c', name: 'x', size: 1 },
      { id: 'b', name: 'y', size: 1 },
      { id: 'a', name: 'x', size: 2 },
    ];
    const comparator = createComparator(
      [
        { columnId: 'name', direction: 'asc' },
        { columnId: 'size', direction: 'desc' },
      ],
      columns,
    );
    expect(ids([...rows].sort(comparator))).toEqual(['a', 'c', 'b']);
  });

  it('orders numeric segments numerically, ignoring case and accents, independent of the host locale', () => {
    const names = ['file10', 'File2', 'file1', 'éclair', 'eclair', 'Zeta'];
    expect([...names].sort(compareValues)).toEqual([
      'eclair',
      'éclair',
      'file1',
      'File2',
      'file10',
      'Zeta',
    ]);
  });

  it('ranks mixed types consistently and treats NaN and invalid dates as missing', () => {
    const rows: Row[] = [
      { id: 's', size: 'x' },
      { id: 'n', size: 3 },
      { id: 'nan', size: Number.NaN },
      { id: 'd', size: new Date(0) },
      { id: 'bad', size: new Date('nope') },
      { id: 'b', size: true },
      { id: 'o', size: { a: 1 } },
    ];
    expect(
      ids([...rows].sort(createComparator([{ columnId: 'size', direction: 'asc' }], columns))),
    ).toEqual(['b', 'n', 'd', 's', 'nan', 'bad', 'o']);
  });

  it('lets a column supply its own comparator for present values', () => {
    const rows: Row[] = [{ id: 'a', name: 'aaa' }, { id: 'b', name: 'zz' }, { id: 'c' }];
    expect(
      ids([...rows].sort(createComparator([{ columnId: 'length', direction: 'asc' }], columns))),
    ).toEqual(['b', 'a', 'c']);
  });

  it('ignores a rule naming a column the record does not own, even a prototype member', () => {
    const rows: Row[] = [
      { id: 'a', size: 2 },
      { id: 'b', size: 1 },
    ];
    const rules = [
      { columnId: 'toString', direction: 'asc' as const },
      { columnId: 'size', direction: 'asc' as const },
    ];
    expect(ids([...rows].sort(createComparator(rules, columns)))).toEqual(['b', 'a']);
  });

  it('puts missing values last for a custom comparator in both directions', () => {
    const numeric: Record<string, SortColumn<Row>> = {
      size: { value: (row) => row.size, compare: (a, b) => (a as number) - (b as number) },
    };
    const rows: Row[] = [
      { id: 'a', size: Number.NaN },
      { id: 'b', size: 2 },
      { id: 'c' },
      { id: 'd', size: 1 },
      { id: 'e', size: new Date(Number.NaN) },
    ];
    const sortBy = (direction: 'asc' | 'desc') =>
      ids([...rows].sort(createComparator([{ columnId: 'size', direction }], numeric)));
    expect([sortBy('asc'), sortBy('desc')]).toEqual([
      ['d', 'b', 'a', 'c', 'e'],
      ['b', 'd', 'a', 'c', 'e'],
    ]);
  });

  it('orders strings by code point outside digit runs', () => {
    expect(compareValues('\uE000', '\u{1F600}')).toBe(-1);
    expect(compareValues('\u{1F600}a', '\u{1F600}b')).toBe(-1);
    expect(compareValues('a!', 'a2')).toBe(-1);
    expect(compareValues('!', '2')).toBe(-1);
    expect(compareValues('n0009007199254740993', 'n9007199254740992')).toBe(1);
    expect(compareValues('n000', 'n0')).toBe(1);
    expect(compareValues('n007', 'n7')).toBe(-1);
  });

  it('ranks missing and unsupported values consistently when called directly', () => {
    expect(compareValues(Number.NaN, Number.NEGATIVE_INFINITY)).toBe(1);
    expect(compareValues(Number.NEGATIVE_INFINITY, {})).toBe(-1);
    expect(compareValues(Number.NaN, {})).toBe(0);
  });
});
