import { describe, expect, it } from 'vitest';

import {
  chipsToFilter,
  chipValue,
  DEFAULT_SELECTION_POLICY,
  deselectIds,
  filterToChips,
  nextGridCell,
  pageWindow,
  selectIds,
  toggleSort,
} from '../src/index';
import type { FilterChip, GridKeyOptions, PageControl, SelectionContext } from '../src/index';

describe('toggleSort', () => {
  it('sorts a new column ascending and toggles the primary column', () => {
    expect(toggleSort([], 'name')).toEqual([{ columnId: 'name', direction: 'asc' }]);
    expect(toggleSort([{ columnId: 'name', direction: 'asc' }], 'name')).toEqual([
      { columnId: 'name', direction: 'desc' },
    ]);
    expect(toggleSort([{ columnId: 'name', direction: 'desc' }], 'name')).toEqual([
      { columnId: 'name', direction: 'asc' },
    ]);
  });

  it('replaces every key without additive, even when the column is a secondary key', () => {
    const rules = [
      { columnId: 'size', direction: 'desc' as const },
      { columnId: 'name', direction: 'desc' as const },
    ];
    expect(toggleSort(rules, 'name')).toEqual([{ columnId: 'name', direction: 'asc' }]);
    expect(toggleSort(rules, 'type')).toEqual([{ columnId: 'type', direction: 'asc' }]);
  });

  it('appends a new key or toggles an existing key in place with additive', () => {
    const rules = [
      { columnId: 'size', direction: 'desc' as const },
      { columnId: 'name', direction: 'asc' as const },
    ];
    expect(toggleSort(rules, 'type', { additive: true })).toEqual([
      ...rules,
      { columnId: 'type', direction: 'asc' },
    ]);
    expect(toggleSort(rules, 'name', { additive: true })).toEqual([
      rules[0],
      { columnId: 'name', direction: 'desc' },
    ]);
  });
});

const show = (controls: PageControl[]) =>
  controls.map((control) => (control.kind === 'gap' ? '…' : String(control.index))).join(' ');

describe('pageWindow', () => {
  it('lists every page up to seven, and one page for an empty result', () => {
    expect(show(pageWindow(1, 0))).toBe('1');
    expect(show(pageWindow(3, 7))).toBe('1 2 3 4 5 6 7');
  });

  it('keeps seven entries with the first, current and last page beyond seven', () => {
    expect(show(pageWindow(1, 10))).toBe('1 2 3 4 5 … 10');
    expect(show(pageWindow(4, 10))).toBe('1 2 3 4 5 … 10');
    expect(show(pageWindow(5, 10))).toBe('1 … 4 5 6 … 10');
    expect(show(pageWindow(7, 10))).toBe('1 … 6 7 8 9 10');
    expect(show(pageWindow(10, 10))).toBe('1 … 6 7 8 9 10');
  });

  it('uses a gap only for two or more pages', () => {
    for (let count = 8; count <= 12; count += 1) {
      for (let current = 1; current <= count; current += 1) {
        const controls = pageWindow(current, count);
        expect(controls).toHaveLength(7);
        const pages = controls.flatMap((c) => (c.kind === 'page' ? [c.index] : []));
        expect(pages).toContain(current);
        controls.forEach((control, at) => {
          if (control.kind === 'gap') {
            const before = controls[at - 1] as { index: number };
            const after = controls[at + 1] as { index: number };
            expect(after.index - before.index).toBeGreaterThanOrEqual(3);
          }
        });
      }
    }
  });
});

describe('nextGridCell', () => {
  const grid: Omit<GridKeyOptions, 'key' | 'ctrl' | 'row' | 'column'> = {
    rows: 25,
    columns: 4,
    pageRows: 10,
  };
  const go = (key: string, row: number, column: number, ctrl = false) =>
    nextGridCell({ ...grid, key, ctrl, row, column });

  it('moves by arrows and clamps at every edge without wrapping', () => {
    expect(go('ArrowDown', 3, 1)).toEqual({ row: 4, column: 1 });
    expect(go('ArrowUp', 0, 1)).toEqual({ row: 0, column: 1 });
    expect(go('ArrowDown', 24, 1)).toEqual({ row: 24, column: 1 });
    expect(go('ArrowLeft', 3, 0)).toEqual({ row: 3, column: 0 });
    expect(go('ArrowRight', 3, 3)).toEqual({ row: 3, column: 3 });
  });

  it('goes to the row ends with Home and End and to the corners with Ctrl', () => {
    expect(go('Home', 5, 2)).toEqual({ row: 5, column: 0 });
    expect(go('End', 5, 1)).toEqual({ row: 5, column: 3 });
    expect(go('Home', 5, 2, true)).toEqual({ row: 0, column: 0 });
    expect(go('End', 5, 1, true)).toEqual({ row: 24, column: 3 });
  });

  it('moves a page of rows and clamps, and leaves other keys unhandled', () => {
    expect(go('PageDown', 5, 2)).toEqual({ row: 15, column: 2 });
    expect(go('PageDown', 20, 2)).toEqual({ row: 24, column: 2 });
    expect(go('PageUp', 5, 2)).toEqual({ row: 0, column: 2 });
    expect(go('Enter', 5, 2)).toBeUndefined();
    expect(go('a', 5, 2)).toBeUndefined();
  });
});

describe('filter chips', () => {
  const chips: FilterChip[] = [
    { property: 'type', operator: '=', value: 'csv' },
    { property: 'size', operator: '>', value: 1000 },
  ];

  it('round-trips no chips, one chip and several chips with either join', () => {
    for (const join of ['and', 'or'] as const) {
      for (const list of [[], chips.slice(0, 1), chips]) {
        const read = filterToChips(chipsToFilter(list, join));
        expect(read?.chips).toEqual(list);
        // One comparison has no join of its own; it reads back as AND.
        expect(read?.join).toBe(list.length > 1 ? join : 'and');
      }
    }
    expect(chipsToFilter([], 'or')).toBeUndefined();
    expect(chipsToFilter(chips.slice(0, 1), 'or'), 'one chip is not its comparison').toEqual({
      kind: 'compare',
      property: 'type',
      operator: '=',
      value: 'csv',
    });
  });

  it('refuses expressions that are not a flat list of comparisons', () => {
    const compare = chipsToFilter(chips.slice(0, 1))!;
    expect(filterToChips({ kind: 'or', operands: [] })).toBeUndefined();
    expect(filterToChips({ kind: 'and', operands: [] })).toEqual({ join: 'and', chips: [] });
    expect(
      filterToChips({ kind: 'or', operands: [compare, { kind: 'not', operand: compare }] }),
      'a NOT was read as a token',
    ).toBeUndefined();
    expect(filterToChips({ kind: 'not', operand: compare })).toBeUndefined();
    expect(filterToChips({ kind: 'text', text: 'q3' })).toBeUndefined();
    expect(
      filterToChips({ kind: 'compare', property: 'class', operator: '=', value: null }),
    ).toBeUndefined();
    expect(
      filterToChips({ kind: 'and', operands: [compare, { kind: 'or', operands: [compare] }] }),
    ).toBeUndefined();
  });

  it('converts entered text to the property kind', () => {
    expect(chipValue('number', ' 1024 ')).toBe(1024);
    expect(chipValue('number', '')).toBeUndefined();
    expect(chipValue('number', '12kb')).toBeUndefined();
    expect(chipValue('number', 'Infinity')).toBeUndefined();
    expect(chipValue('text', ' 12 ')).toBe(' 12 ');
    expect(chipValue('option', 'GLACIER')).toBe('GLACIER');
  });
});

describe('selectIds and deselectIds', () => {
  const records = ['a', 'b', 'c', 'd'].map((id) => ({ id, value: id }));
  const context = (overrides: Partial<SelectionContext<string>['policy']> = {}) => ({
    policy: { ...DEFAULT_SELECTION_POLICY, mode: 'multiple' as const, ...overrides },
    records,
    isDisabled: (id: string) => id === 'c',
  });
  const state = { selected: new Set(['z']), anchor: 'z' };

  it('adds exactly the selectable ids and keeps every other id and the anchor', () => {
    const next = selectIds(state, ['a', 'b', 'c'], context());
    expect([...next.selected].sort()).toEqual(['a', 'b', 'z']);
    expect(next.anchor).toBe('z');
    expect([...deselectIds(next, ['a', 'c'], context()).selected].sort()).toEqual(['b', 'z']);
  });

  it('does not cascade and is refused outside multiple mode', () => {
    const tree = [
      { id: 'p', value: 'p' },
      { id: 'p/x', value: 'x', parentId: 'p' },
    ];
    const cascade = { ...context({ hierarchyPolicy: 'cascade' }), records: tree };
    expect([...selectIds({ selected: new Set() }, ['p'], cascade).selected]).toEqual(['p']);
    expect([...deselectIds({ selected: new Set(['p', 'p/x']) }, ['p'], cascade).selected]).toEqual([
      'p/x',
    ]);
    for (const mode of ['single', 'none'] as const) {
      expect(selectIds(state, ['a'], context({ mode }))).toBe(state);
      expect(deselectIds(state, ['z'], context({ mode }))).toBe(state);
    }
  });
});
