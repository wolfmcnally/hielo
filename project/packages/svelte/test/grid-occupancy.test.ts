import { describe, expect, it } from 'vitest';

import { gridOccupancy } from '../src/lib/table/base/grid-occupancy.js';

describe('grid row-group occupancy', () => {
  it('tracks mixed row and column spans for logical keyboard targets', () => {
    const grid = gridOccupancy(
      [
        [
          { cell: 'Name', rowSpan: 3 },
          { cell: 'Usage', colSpan: 3 },
          { cell: 'Actions', rowSpan: 3 },
        ],
        [
          { cell: 'Actual', rowSpan: 2 },
          { cell: 'Forecast', colSpan: 2 },
        ],
        [{ cell: 'Low' }, { cell: 'High' }],
      ],
      5,
    );
    expect(grid.placementOf('Forecast')).toEqual({
      cell: 'Forecast',
      row: 1,
      column: 2,
      colSpan: 2,
      rowSpan: 1,
    });
    expect(grid.at(1, 3)).toBe(grid.placementOf('Forecast'));
    expect(grid.at(2, 3)?.cell).toBe('High');
    expect(grid.at(2, 2)?.cell).toBe('Low');
    expect(grid.at(2, 1)).toBe(grid.placementOf('Actual'));
    expect(grid.at(2, 0)).toBe(grid.placementOf('Name'));
    expect(grid.at(2, 4)).toBe(grid.placementOf('Actions'));
  });

  it('moves a colliding colspan beyond existing spans without overwriting them', () => {
    const grid = gridOccupancy(
      [
        [{ cell: 'A' }, { cell: 'B', rowSpan: 2 }, { cell: 'C' }, { cell: 'D', rowSpan: 2 }],
        [{ cell: 'E', colSpan: 2 }, { cell: 'F' }],
      ],
      7,
    );
    expect(grid.at(1, 0)).toBeUndefined();
    expect(grid.at(1, 1)?.cell).toBe('B');
    expect(grid.at(1, 2)).toBeUndefined();
    expect(grid.at(1, 3)?.cell).toBe('D');
    expect(grid.placementOf('E')).toMatchObject({ row: 1, column: 4, colSpan: 2 });
    expect(grid.at(1, 6)?.cell).toBe('F');
  });

  it('clips to the row group and column bounds and preserves the HTML zero-span case', () => {
    const grid = gridOccupancy(
      [
        [{ cell: 'A', rowSpan: 0 }, { cell: 'B' }],
        [{ cell: 'C', rowSpan: 999, colSpan: 999 }, { cell: 'D' }],
        [],
      ],
      3,
    );
    expect(grid.at(2, 0)).toBe(grid.placementOf('A'));
    expect(grid.placementOf('A')?.rowSpan).toBe(3);
    expect(grid.placementOf('C')).toMatchObject({ row: 1, column: 1, rowSpan: 2, colSpan: 2 });
    expect(grid.placementOf('D')).toBeUndefined();
    expect(grid.at(3, 0)).toBeUndefined();
    expect(grid.at(2, 3)).toBeUndefined();
    expect(grid.at(-1, 0)).toBeUndefined();
    expect(grid.at(0, -1)).toBeUndefined();
  });

  it('ignores hidden cells and falls back to unit spans for invalid values', () => {
    const grid = gridOccupancy(
      [
        [
          { cell: 'Hidden', hidden: true, rowSpan: 2, colSpan: 2 },
          { cell: 'A', rowSpan: -1, colSpan: NaN },
        ],
        [{ cell: 'B', colSpan: 0 }],
      ],
      2,
    );
    expect(grid.placementOf('Hidden')).toBeUndefined();
    expect(grid.placementOf('A')).toMatchObject({ row: 0, column: 0, rowSpan: 1, colSpan: 1 });
    expect(grid.placementOf('B')).toMatchObject({ row: 1, column: 0, rowSpan: 1, colSpan: 1 });
    expect(grid.at(1, 1)).toBeUndefined();
    expect(gridOccupancy([[{ cell: 'A' }]], 0).placementOf('A')).toBeUndefined();
  });
});
