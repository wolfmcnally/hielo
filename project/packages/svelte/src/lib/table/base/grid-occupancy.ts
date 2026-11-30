/** Cells in DOM order from one complete table row group. */
export interface GridOccupancyCell<T> {
  readonly cell: T;
  readonly colSpan?: number;
  /** Zero spans through the end of the row group, as in HTML. */
  readonly rowSpan?: number;
  /** A cell absent from layout (for example, display: none). */
  readonly hidden?: boolean;
}

export interface GridCellPlacement<T> {
  readonly cell: T;
  readonly row: number;
  readonly column: number;
  readonly rowSpan: number;
  readonly colSpan: number;
}

/**
 * Places cells in one complete row group without crossing its bounds. At a collision, move
 * to the first remaining clear run within the row; clip a run only at the right edge. A cell
 * without any occupied slot is omitted. Coordinates on a spanning cell share its placement.
 * Each header or body group is computed independently. Virtual spacers belong outside
 * any band that needs span occupancy.
 */
export function gridOccupancy<T>(
  rows: readonly (readonly GridOccupancyCell<T>[])[],
  columnCount: number,
): {
  readonly at: (row: number, column: number) => GridCellPlacement<T> | undefined;
  readonly placementOf: (cell: T) => GridCellPlacement<T> | undefined;
} {
  const width = Number.isSafeInteger(columnCount) ? Math.max(0, columnCount) : 0;
  const slots = rows.map(() => new Map<number, GridCellPlacement<T>>());
  const byCell = new Map<T, GridCellPlacement<T>>();
  const span = (value: number | undefined) =>
    value !== undefined && Number.isSafeInteger(value) && value > 0 ? value : 1;

  for (const [row, cells] of rows.entries()) {
    const current = slots[row]!;
    let column = 0;
    for (const cell of cells) {
      if (cell.hidden) continue;
      const wantedWidth = span(cell.colSpan);
      const height =
        cell.rowSpan === 0 ? rows.length - row : Math.min(span(cell.rowSpan), rows.length - row);
      while (column < width) {
        const end = Math.min(column + wantedWidth, width);
        let firstOccupied = column;
        while (firstOccupied < end && !current.has(firstOccupied)) {
          firstOccupied += 1;
        }
        if (firstOccupied < end) {
          column = firstOccupied + 1;
          continue;
        }
        const placement = { cell: cell.cell, row, column, rowSpan: height, colSpan: end - column };
        byCell.set(cell.cell, placement);
        for (let y = row; y < row + height; y += 1) {
          const line = slots[y]!;
          for (let x = column; x < end; x += 1) line.set(x, placement);
        }
        column = end;
        break;
      }
    }
  }

  return {
    at: (row, column) => slots[row]?.get(column),
    placementOf: (cell) => byCell.get(cell),
  };
}
