/** A grid position; row 0 is the header row. */
export interface GridCell {
  readonly row: number;
  readonly column: number;
}

export interface GridKeyOptions extends GridCell {
  readonly key: string;
  /** Control (or Command) is held. */
  readonly ctrl: boolean;
  /** Rows, including the header row. */
  readonly rows: number;
  readonly columns: number;
  /** How far Page Up and Page Down move. */
  readonly pageRows: number;
}

/**
 * The cell a grid navigation key moves to (WAI-ARIA grid pattern), or `undefined` for a key
 * the grid does not handle. Movement clamps at the edges; it never wraps.
 */
export function nextGridCell(options: GridKeyOptions): GridCell | undefined {
  const { key, ctrl, row, column, rows, columns, pageRows } = options;
  const at = (r: number, c: number): GridCell => ({
    row: Math.min(Math.max(r, 0), rows - 1),
    column: Math.min(Math.max(c, 0), columns - 1),
  });
  switch (key) {
    case 'ArrowUp':
      return at(row - 1, column);
    case 'ArrowDown':
      return at(row + 1, column);
    case 'ArrowLeft':
      return at(row, column - 1);
    case 'ArrowRight':
      return at(row, column + 1);
    case 'Home':
      return ctrl ? at(0, 0) : at(row, 0);
    case 'End':
      return ctrl ? at(rows - 1, columns - 1) : at(row, columns - 1);
    case 'PageUp':
      return at(row - pageRows, column);
    case 'PageDown':
      return at(row + pageRows, column);
    default:
      return undefined;
  }
}
