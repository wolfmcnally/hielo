// The contracts beneath every table: column width bounds, and the context through which a table
// tells its rows and cells whether it is a grid and which section they are in. It depends on
// nothing in the table area, so the public primitives and `ResourceTable` both build on it.
import { getContext, setContext } from 'svelte';

export const MIN_COLUMN_WIDTH = 80;
export const MAX_COLUMN_WIDTH = 1200;

export interface WidthBounds {
  readonly minWidth: number;
  readonly maxWidth: number;
}

/** A column's width bounds; the maximum is never below the minimum. */
export function widthBounds(minWidth?: number, maxWidth?: number): WidthBounds {
  const min = minWidth ?? MIN_COLUMN_WIDTH;
  return { minWidth: min, maxWidth: Math.max(min, maxWidth ?? MAX_COLUMN_WIDTH) };
}

/** A width rounded to a whole pixel within its bounds. */
export function clampToBounds(width: number, bounds: WidthBounds): number {
  return Math.round(Math.min(Math.max(width, bounds.minWidth), bounds.maxWidth));
}

/** What every row and cell of a table reads from its root. */
export interface TableContext {
  /** The root is `role="grid"` or `role="treegrid"`: rows and cells carry grid roles and indices. */
  readonly grid: boolean;
  /** The root is `role="treegrid"`: rows also carry their level, position and expanded state. */
  readonly treegrid: boolean;
}

/** The table section a cell is in: header cells are column headers in the head, row headers in the body. */
export type TableSection = 'head' | 'body';

const CONTEXT = Symbol('hielo-table');
const SECTION = Symbol('hielo-table-section');
const NATIVE: TableContext = { grid: false, treegrid: false };

export function setTableContext(context: TableContext): void {
  setContext(CONTEXT, context);
}

/** The enclosing table's context; outside a table root, a native table's. */
export function tableContext(): TableContext {
  return getContext<TableContext | undefined>(CONTEXT) ?? NATIVE;
}

export function setTableSection(section: TableSection): void {
  setContext(SECTION, section);
}

/** The enclosing section; outside a head or body, the body. */
export function tableSection(): TableSection {
  return getContext<TableSection | undefined>(SECTION) ?? 'body';
}

/**
 * A virtualized table's logical body rows, which the keyboard engines move over when only some
 * rows are rendered. Private to the package: `ResourceTable` provides it to its root through
 * context, and a composition of the public primitives has none, so its engines read the DOM.
 */
export interface RowModel {
  /** How many body rows there are, rendered or not. */
  count(): number;
  /** A body row's identity as the engines read it: `=<row key>` or `#<row kind>`. */
  identity(index: number): string;
  indexOf(identity: string): number | undefined;
  /** A body row's place in the hierarchy, for the treegrid. */
  item(index: number): {
    readonly depth: number;
    readonly expandable: boolean;
    readonly expanded: boolean;
  };
  /**
   * Has the row rendered and scrolled into view, and resolves to it once it is (or
   * `undefined` if it is gone). `wanted` is asked again before scrolling: a move that has
   * been superseded neither scrolls nor keeps its row rendered.
   */
  reveal(identity: string, wanted: () => boolean): Promise<HTMLElement | undefined>;
  /** The engine did not take a revealed row after all: it need not stay rendered. */
  release(identity: string): void;
}

const ROW_MODEL = Symbol('hielo-table-row-model');

export function setRowModel(model: RowModel): void {
  setContext(ROW_MODEL, model);
}

export function rowModel(): RowModel | undefined {
  return getContext<RowModel | undefined>(ROW_MODEL);
}

/** Where a sticky cell stays: its side, its inline offset in pixels, and whether it is the
 * innermost sticky cell on that side (which draws the separator). */
export interface StickyPlace {
  readonly side: 'start' | 'end';
  readonly offset: number;
  /** Draws the separator on its inner side; leave it out for a sticky cell that is not the edge. */
  readonly edge?: boolean | undefined;
}
