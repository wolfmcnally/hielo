import { nextGridCell } from '@wolfmcnally/hielo-core';
import type { TreeKeyItem } from '@wolfmcnally/hielo-core';

import { moveFocus, trackKeyboardInput } from '../../a11y/focus.js';
import type { RowModel } from './contracts.js';
import { gridOccupancy } from './grid-occupancy.js';

// Grid keyboard model (ADR-006) for a table rendered with role="grid". Rows carry
// `data-row-key` (a resource id) or `data-row-kind` (the table's own header and state rows),
// and cells `data-column-key` (a column id) or `data-column-kind` (selection, actions, state),
// so the active cell is remembered by an identity no consumer id can collide with, and found
// again after re-rendering.
//
// Navigation mode: one cell is the grid's single tab stop; arrows, Home, End, Page Up and
// Page Down move between cells; Tab leaves the grid. Enter or F2 enters content mode: the
// active cell's controls rejoin the tab order, the first is focused, Tab and Shift+Tab cycle
// among them, and Escape returns to the cell. A cell holding an element marked
// `data-grid-edit` starts editing on Enter or F2 instead. While focus is inside content, keys
// belong to the content; the grid handles only Escape and Tab there. An overlay a cell owns
// (a menu's popup) sits after its trigger in that cycle: Tab from it moves to the control after
// the trigger. Controls are the natively focusable elements and any element given a
// non-negative tabindex; one given a negative tabindex stays out of every tab order.
//
// The grid writes tabindex on cells and controls, records what each element had before, and
// restores it on detach, so a table that stops being a grid keeps its native tab order.

const NATIVE = [
  'a[href]',
  'button:not(:disabled)',
  'input:not([type="hidden"]):not(:disabled)',
  'select:not(:disabled)',
  'textarea:not(:disabled)',
  '[role="separator"][aria-valuenow]',
  '[contenteditable="true"]',
].join(',');
const CANDIDATES = `${NATIVE},[tabindex]`;

// A target is a cell, or with row focus a body row itself (`column: null`), so a row target can
// never collide with a column identity.
interface Key {
  readonly row: string;
  readonly column: string | null;
}

/** What a focused body row may do, for a grid with row focus (the treegrid). */
export interface RowFocus {
  /** Handles a key pressed on a focused row; true when it was handled. */
  keydown(row: HTMLElement, event: KeyboardEvent, grid: RowFocusGrid): boolean;
}

/** What a row-focus handler may ask of the grid. Body rows are counted logically: with a row
 * model, rows that are not rendered count too. */
export interface RowFocusGrid {
  rowCount(): number;
  /** How many header rows the grid has. */
  headerRows(): number;
  /** A rendered body row's position, or -1. */
  rowIndex(row: HTMLElement): number;
  itemAt(index: number): TreeKeyItem;
  /** A body row's resource key, or `undefined` for the table's own rows. */
  keyAt(index: number): string | undefined;
  /** Focuses a body row by position, rendering it first when it is not. */
  focusRowAt(index: number): void;
  /** Focuses a cell by its row (among all rows, the header first) and column position. */
  focusCell(row: number, column: number): void;
  focusFirstCell(row: HTMLElement): void;
}

export interface GridNavigationOptions {
  readonly pageRows: number;
  /** Body rows are focus targets too; their keys go to the handler. */
  readonly rows?: RowFocus;
  /** The logical body rows of a virtualized table; without it the engine reads the DOM. */
  readonly model?: RowModel | undefined;
}

export interface GridNavigation {
  /** Attach to the grid element; returns the detach. */
  attach(grid: HTMLElement): () => void;
  /** The active cell, the target to return focus to. */
  activeCell(): HTMLElement | undefined;
}

// Spacer rows of a virtualized body hold the height of rows that are not rendered; they are
// never targets.
const ROW = 'tr:not([data-hielo-spacer])';

function rowsOf(grid: HTMLElement): HTMLElement[] {
  return [
    ...grid.querySelectorAll<HTMLElement>(`:scope > thead > ${ROW}, :scope > tbody > ${ROW}`),
  ];
}

function bodyRowsOf(grid: HTMLElement): HTMLElement[] {
  return [...grid.querySelectorAll<HTMLElement>(`:scope > tbody > ${ROW}`)];
}

function hasRowIndexGap(rows: readonly HTMLElement[]): boolean {
  let firstIndex: number | undefined;
  return rows.some((row, offset) => {
    const index = row.getAttribute('aria-rowindex');
    if (index === null) return false;
    const start = Number(index) - offset;
    firstIndex ??= start;
    return !Number.isSafeInteger(start) || start < 1 || start !== firstIndex;
  });
}

function itemOf(row: HTMLElement): TreeKeyItem {
  const expanded = row.getAttribute('aria-expanded');
  return {
    depth: Math.max(Number(row.getAttribute('aria-level') ?? '1') - 1, 0),
    expandable: expanded !== null,
    expanded: expanded === 'true',
  };
}

function cellsOf(row: HTMLElement): HTMLElement[] {
  return [...row.children].filter((cell): cell is HTMLElement => cell instanceof HTMLElement);
}

// Columns are logical: a cell spanning several columns (a group header, a state row) covers
// each of them, so a vertical move keeps to the column it started from.
function spanOf(cell: HTMLElement): number {
  return Math.max(1, (cell as HTMLTableCellElement).colSpan || 1);
}

function cellAtColumn(row: HTMLElement, column: number): HTMLElement | undefined {
  const cells = cellsOf(row);
  let start = 0;
  for (const cell of cells) {
    const span = spanOf(cell);
    if (column < start + span) {
      return cell;
    }
    start += span;
  }
  return cells[cells.length - 1];
}

function columnOf(cell: HTMLElement): number {
  let start = 0;
  for (const candidate of cellsOf(cell.parentElement as HTMLElement)) {
    if (candidate === cell) {
      return start;
    }
    start += spanOf(candidate);
  }
  return -1;
}

function columnCount(row: HTMLElement): number {
  return cellsOf(row).reduce((sum, cell) => sum + spanOf(cell), 0);
}

function rowIdentity(row: HTMLElement | null | undefined): string | undefined {
  const kind = row?.dataset['rowKind'];
  const key = row?.dataset['rowKey'];
  return kind !== undefined ? `#${kind}` : key !== undefined ? `=${key}` : undefined;
}

function columnIdentity(cell: HTMLElement): string | undefined {
  const kind = cell.dataset['columnKind'];
  const key = cell.dataset['columnKey'];
  return kind !== undefined ? `#${kind}` : key !== undefined ? `=${key}` : undefined;
}

/** Inside an overlay the cell owns (a menu's popup), which manages its own focus. */
function overlayIn(cell: HTMLElement, element: Element): Element | undefined {
  const overlay = element.closest('[popover], dialog');
  return overlay !== null && cell.contains(overlay) ? overlay : undefined;
}

function shown(element: HTMLElement): boolean {
  return element.closest('[hidden], [inert]') === null && element.getClientRects().length > 0;
}

export function createGridNavigation(options: GridNavigationOptions): GridNavigation {
  const rowFocus = options.rows;
  const model = options.model;
  // Only the latest move is carried out: a key pressed before a row rendered supersedes it.
  let intent = 0;
  // With a row model, the active row's last logical body position.
  let lastBody: number | undefined;
  // The column a run of vertical moves started from.
  let preferredColumn: number | undefined;
  let grid: HTMLElement | undefined;
  let active: Key | undefined;
  // A column of -1 is the row itself. With row focus the grid starts on the first body row.
  let position = { row: 0, column: rowFocus === undefined ? 0 : -1 };
  let content = false;
  let ownsFocus = false;
  // The cell whose tab stops were last written as active.
  let applied: HTMLElement | undefined;
  // Each element's tabindex attribute before the grid first wrote it (null: none).
  const originals = new Map<HTMLElement, string | null>();

  function original(element: HTMLElement): string | null {
    return originals.has(element) ? originals.get(element)! : element.getAttribute('tabindex');
  }

  function setTabIndex(element: HTMLElement, value: number): void {
    if (!originals.has(element)) {
      originals.set(element, element.getAttribute('tabindex'));
    }
    if (element.getAttribute('tabindex') !== String(value)) {
      element.tabIndex = value;
    }
  }

  // The cell's controls in DOM order, outside any overlay it owns. An element the page gave a
  // negative tabindex is not one.
  function controlsOf(cell: HTMLElement): HTMLElement[] {
    return [...cell.querySelectorAll<HTMLElement>(CANDIDATES)].filter((element) => {
      if (overlayIn(cell, element) !== undefined) {
        return false;
      }
      const before = original(element);
      return before === null
        ? element.matches(NATIVE)
        : Number(before) >= 0 && !element.matches(':disabled');
    });
  }

  /** Controls focus can move to: those currently shown. */
  function focusable(cell: HTMLElement): HTMLElement[] {
    return controlsOf(cell).filter(shown);
  }

  function isBodyRow(element: Element | null | undefined): boolean {
    return (
      rowFocus !== undefined &&
      element instanceof HTMLElement &&
      element.tagName === 'TR' &&
      element.parentElement?.tagName === 'TBODY' &&
      element.parentElement.parentElement === grid
    );
  }

  // Span ownership is local to a complete native row group. ResourceTable renders the
  // complete span band in its own group, even when surrounding rows are virtual spacers.
  // Cached within a single synchronous turn (cleared on microtask and DOM mutation) so a
  // single keypress does not recompute getClientRects() + gridOccupancy 5 times.
  type RowGroupLayout = {
    readonly occupancy: ReturnType<typeof gridOccupancy<HTMLTableCellElement>>;
    readonly rows: HTMLElement[];
    readonly columns: number;
  };
  let sectionLayouts: Map<HTMLElement, RowGroupLayout | undefined> | undefined;
  let clearScheduled = false;

  function clearSectionLayouts(): void {
    sectionLayouts?.clear();
    clearScheduled = false;
  }

  function rowGroupLayout(row: HTMLElement): RowGroupLayout | undefined {
    const section = row.parentElement;
    if (section === null) {
      return undefined;
    }
    if (sectionLayouts !== undefined && sectionLayouts.has(section)) {
      return sectionLayouts.get(section);
    }
    const body = section.tagName === 'TBODY';
    let computed: RowGroupLayout | undefined;
    if (
      section.querySelector(':scope > tr > :is(td, th)[rowspan]') &&
      !(body && section.querySelector(':scope > tr[data-hielo-spacer]'))
    ) {
      const rows = [...section.querySelectorAll<HTMLElement>(`:scope > ${ROW}`)];
      if (!body || !hasRowIndexGap(rows)) {
        const cells = rows.map((row) => cellsOf(row) as HTMLTableCellElement[]);
        const declared = Number(grid?.getAttribute('aria-colcount'));
        const entries = cells.map((row) =>
          row.map((cell) => ({
            cell,
            colSpan: cell.colSpan,
            rowSpan: cell.rowSpan,
            hidden: cell.getClientRects().length === 0,
          })),
        );
        const occupancy = gridOccupancy(
          entries,
          declared > 0 ? declared : entries.flat().reduce((width, cell) => width + cell.colSpan, 0),
        );
        const columns = entries.flat().reduce(
          (width, { cell }) => {
            const position = occupancy.placementOf(cell);
            return position === undefined
              ? width
              : Math.max(width, position.column + position.colSpan);
          },
          declared > 0 ? declared : 0,
        );
        computed = { occupancy, rows, columns };
      }
    }
    if (sectionLayouts === undefined) {
      sectionLayouts = new Map();
    }
    sectionLayouts.set(section, computed);
    if (!clearScheduled) {
      clearScheduled = true;
      queueMicrotask(clearSectionLayouts);
    }
    return computed;
  }

  function rowTarget(
    row: HTMLElement,
    column: number,
    preferredIdentity?: string,
  ): HTMLElement | undefined {
    const layout = rowGroupLayout(row);
    if (layout === undefined) {
      const matching =
        preferredIdentity === undefined
          ? undefined
          : cellsOf(row).find((cell) => columnIdentity(cell) === preferredIdentity);
      return matching ?? cellAtColumn(row, column);
    }
    const at = layout.rows.indexOf(row);
    for (let x = Math.min(column, layout.columns - 1); x >= 0; x -= 1) {
      const found = layout.occupancy.at(at, x)?.cell;
      if (found !== undefined) return found;
    }
    return undefined;
  }

  // The target at a position: a row (column -1) when row focus applies and the row is a body
  // row, otherwise a cell. With row focus and no body row yet, the first header cell.
  function cellAt(row: number, column: number): HTMLElement | undefined {
    const rows = grid === undefined ? [] : rowsOf(grid);
    const target = rows[Math.min(Math.max(row, 0), rows.length - 1)];
    if (target === undefined) {
      return undefined;
    }
    if (column < 0) {
      if (isBodyRow(target)) {
        return target;
      }
      const body = grid === undefined ? [] : bodyRowsOf(grid);
      if (body[0] !== undefined) {
        return body[0];
      }
    }
    return rowTarget(target, Math.max(column, 0));
  }

  function locate(target: HTMLElement): { row: number; column: number } | undefined {
    const rows = grid === undefined ? [] : rowsOf(grid);
    if (isBodyRow(target)) {
      const row = rows.indexOf(target);
      return row < 0 ? undefined : { row, column: -1 };
    }
    const row = rows.findIndex((candidate) => candidate === target.parentElement);
    if (row < 0) return undefined;
    const layout = rowGroupLayout(rows[row]!);
    if (layout !== undefined) {
      const placement = layout.occupancy.placementOf(target as HTMLTableCellElement);
      return placement === undefined ? undefined : { row, column: placement.column };
    }
    return { row, column: columnOf(target) };
  }

  function keyOf(target: HTMLElement): Key | undefined {
    if (isBodyRow(target)) {
      const row = rowIdentity(target);
      return row === undefined ? undefined : { row, column: null };
    }
    const row = rowIdentity(target.parentElement);
    const column = columnIdentity(target);
    return row === undefined || column === undefined ? undefined : { row, column };
  }

  // The active cell by identity, else by its last position, else the first cell.
  function current(): HTMLElement | undefined {
    if (grid === undefined) {
      return undefined;
    }
    if (active !== undefined) {
      const row = rowsOf(grid).find((candidate) => rowIdentity(candidate) === active!.row);
      if (active.column === null) {
        if (row !== undefined && isBodyRow(row)) {
          return row;
        }
      } else {
        const cell = row && cellsOf(row).find((c) => columnIdentity(c) === active!.column);
        if (row !== undefined && cell !== undefined) {
          const layout = rowGroupLayout(row);
          if (
            layout === undefined ||
            layout.occupancy.placementOf(cell as HTMLTableCellElement) !== undefined
          ) {
            return cell;
          }
        }
      }
    }
    // With a row model the active row's place is logical: the row now at that place, if it
    // is rendered (otherwise `fallbackRow` reveals it).
    if (model !== undefined && lastBody !== undefined && model.count() > 0) {
      const row = renderedRow(model.identity(Math.min(lastBody, model.count() - 1)));
      if (row === undefined) {
        return undefined;
      }
      return position.column < 0 ? row : rowTarget(row, Math.max(position.column, 0));
    }
    return cellAt(position.row, position.column);
  }

  // The logical body row the fallback goes to, when the active row is gone.
  function fallbackRow(): number | undefined {
    return model === undefined || lastBody === undefined || model.count() === 0
      ? undefined
      : Math.min(lastBody, model.count() - 1);
  }

  function cellOf(node: EventTarget | null): HTMLElement | undefined {
    if (!(node instanceof Element) || grid === undefined) {
      return undefined;
    }
    const cell = node.closest<HTMLElement>('td, th');
    return cell !== null && cell.closest('table') === grid ? cell : undefined;
  }

  // The focus target an event belongs to: its cell, or a body row focused itself.
  function targetOf(node: EventTarget | null): HTMLElement | undefined {
    return isBodyRow(node as Element | null) ? (node as HTMLElement) : cellOf(node);
  }

  // One cell's tab stops: the cell itself while active in navigation mode, its controls while
  // active in content mode, neither otherwise.
  function write(cell: HTMLElement, isActive: boolean): void {
    setTabIndex(cell, isActive && !content ? 0 : -1);
    if (isBodyRow(cell)) {
      // A row target owns only its own tab stop; its cells are written as cells.
      return;
    }
    for (const control of controlsOf(cell)) {
      setTabIndex(control, isActive && content ? 0 : -1);
    }
  }

  // Every cell, after the grid's content changed.
  function normalize(): void {
    if (grid === undefined) {
      return;
    }
    for (const element of originals.keys()) {
      if (!element.isConnected) {
        originals.delete(element);
      }
    }
    const target = current();
    // Follow the active target to where it is now, so if it later goes away the fallback is
    // where it was last seen, not where it was first activated.
    const at = target === undefined ? undefined : locate(target);
    if (at !== undefined) {
      position = at;
    }
    const body = target === undefined ? undefined : bodyRowOf(target);
    if (model !== undefined && body !== undefined) {
      const index = bodyIndex(body);
      lastBody = index < 0 ? lastBody : index;
    }
    for (const row of rowsOf(grid)) {
      if (isBodyRow(row)) {
        write(row, row === target);
      }
      for (const cell of cellsOf(row)) {
        write(cell, cell === target);
      }
    }
    applied = target;
  }

  // Moving between cells rewrites only the cell left and the cell reached.
  function activate(cell: HTMLElement, inContent: boolean): void {
    active = keyOf(cell);
    position = locate(cell) ?? position;
    content = inContent;
    if (applied !== undefined && applied !== cell && applied.isConnected) {
      write(applied, false);
    }
    write(cell, true);
    applied = cell;
  }

  function focusCell(cell: HTMLElement | undefined): void {
    if (cell !== undefined) {
      activate(cell, false);
      moveFocus(cell);
      clearOfSticky(cell);
    }
  }

  // Scrolls the table's region so a focused cell is not covered by a sticky header or a sticky
  // column (focusing scrolls it into the region, but sticky surfaces cover part of it).
  function clearOfSticky(target: HTMLElement): void {
    const region = grid?.parentElement;
    if (grid === undefined || region === null || region === undefined) {
      return;
    }
    const view = region.getBoundingClientRect();
    let top = view.top;
    const head = (grid as HTMLTableElement).tHead;
    if (head !== null && !head.contains(target) && getComputedStyle(head).position === 'sticky') {
      top = Math.max(top, head.getBoundingClientRect().bottom);
    }
    let start = view.left;
    let end = view.right;
    const row = target.tagName === 'TR' ? undefined : target.parentElement;
    if (row !== null && row !== undefined && target.dataset['sticky'] === undefined) {
      const layout = rowGroupLayout(row);
      const rowIndex = layout?.rows.indexOf(row) ?? -1;
      const cells =
        layout === undefined
          ? cellsOf(row)
          : new Set(
              Array.from(
                { length: layout.columns },
                (_, column) => layout.occupancy.at(rowIndex, column)?.cell,
              ),
            );
      for (const cell of cells) {
        if (cell === undefined) continue;
        const side = cell.dataset['sticky'];
        const box = cell.getBoundingClientRect();
        if (side === 'start') {
          start = Math.max(start, box.right);
        } else if (side === 'end') {
          end = Math.min(end, box.left);
        }
      }
    }
    const box = target.getBoundingClientRect();
    if (box.top < top) {
      region.scrollTop -= top - box.top;
    } else if (box.bottom > view.bottom) {
      region.scrollTop += box.bottom - view.bottom;
    }
    if (box.left < start) {
      region.scrollLeft -= start - box.left;
    } else if (box.right > end && box.width <= end - start) {
      region.scrollLeft += box.right - end;
    }
  }

  // Where a Tab in content mode counts from: the control itself, or for an element inside an
  // overlay the cell owns, the trigger that controls it (else the control before it).
  function anchorOf(
    cell: HTMLElement,
    target: HTMLElement,
    controls: readonly HTMLElement[],
  ): HTMLElement | undefined {
    const overlay = overlayIn(cell, target);
    if (overlay === undefined) {
      return target;
    }
    const owner =
      overlay.id === ''
        ? undefined
        : controls.find((control) => control.getAttribute('aria-controls') === overlay.id);
    return (
      owner ??
      [...controls]
        .reverse()
        .find(
          (control) => control.compareDocumentPosition(overlay) & Node.DOCUMENT_POSITION_FOLLOWING,
        )
    );
  }

  function renderedRow(identity: string): HTMLElement | undefined {
    return grid === undefined
      ? undefined
      : bodyRowsOf(grid).find((row) => rowIdentity(row) === identity);
  }

  // Moves to a body row by logical position: at once when it is rendered, else once the view
  // has rendered it, if no later move came first and the grid still has focus.
  function goToRow(index: number, target: (row: HTMLElement) => HTMLElement | undefined): void {
    const mine = (intent += 1);
    if (model === undefined) {
      const row = grid === undefined ? undefined : bodyRowsOf(grid)[index];
      focusCell(row === undefined ? undefined : target(row));
      return;
    }
    const identity = model.identity(index);
    const now = renderedRow(identity);
    if (now !== undefined) {
      focusCell(target(now));
      return;
    }
    const wanted = () => mine === intent && ownsFocus;
    void model.reveal(identity, wanted).then((row) => {
      if (wanted() && row !== undefined && row.isConnected && rowIdentity(row) === identity) {
        focusCell(target(row));
      }
      // A covered coordinate can focus a cell in another row of this group.
      model.release(identity);
    });
  }

  function bodyIndex(row: HTMLElement): number {
    if (model !== undefined) {
      const identity = rowIdentity(row);
      return identity === undefined ? -1 : (model.indexOf(identity) ?? -1);
    }
    return grid === undefined ? -1 : bodyRowsOf(grid).indexOf(row);
  }

  // The body row a target is, or is in.
  function bodyRowOf(target: HTMLElement): HTMLElement | undefined {
    const row = target.tagName === 'TR' ? target : target.parentElement;
    return row?.parentElement?.tagName === 'TBODY' ? row : undefined;
  }

  const rowGrid: RowFocusGrid = {
    rowCount: () => model?.count() ?? (grid === undefined ? 0 : bodyRowsOf(grid).length),
    headerRows: () =>
      grid === undefined ? 0 : grid.querySelectorAll(`:scope > thead > ${ROW}`).length,
    rowIndex: bodyIndex,
    itemAt(index) {
      if (model !== undefined) {
        return model.item(index);
      }
      const row = grid === undefined ? undefined : bodyRowsOf(grid)[index];
      return row === undefined ? { depth: 0, expandable: false, expanded: false } : itemOf(row);
    },
    keyAt(index) {
      if (model !== undefined) {
        const identity = model.identity(index);
        return identity.startsWith('=') ? identity.slice(1) : undefined;
      }
      return (grid === undefined ? undefined : bodyRowsOf(grid)[index])?.dataset['rowKey'];
    },
    focusRowAt: (index) => goToRow(index, (row) => row),
    focusCell: (row, column) => focusCell(cellAt(row, column)),
    focusFirstCell: (row) => focusCell(rowTarget(row, 0)),
  };

  function onKeydown(event: KeyboardEvent): void {
    if (event.defaultPrevented || grid === undefined || !(event.target instanceof Node)) {
      return;
    }
    if (!grid.contains(event.target)) {
      return;
    }
    if (rowFocus !== undefined && isBodyRow(event.target as Element)) {
      if (rowFocus.keydown(event.target as HTMLElement, event, rowGrid)) {
        event.preventDefault();
      }
      return;
    }
    const cell = cellOf(event.target);
    if (cell === undefined) {
      return;
    }
    if (event.target !== cell) {
      // Content mode: keys belong to the content except Escape and Tab.
      if (event.key === 'Escape') {
        event.preventDefault();
        focusCell(cell);
      } else if (event.key === 'Tab') {
        const controls = focusable(cell);
        const from = anchorOf(cell, event.target as HTMLElement, controls);
        const at = from === undefined ? -1 : controls.indexOf(from);
        if (controls.length > 0 && at >= 0) {
          event.preventDefault();
          // Leaving an open overlay closes it.
          const overlay = overlayIn(cell, event.target as HTMLElement);
          if (overlay instanceof HTMLElement && overlay.matches(':popover-open')) {
            overlay.hidePopover();
          }
          const next =
            controls[(at + (event.shiftKey ? -1 : 1) + controls.length) % controls.length];
          next?.focus();
        }
      }
      return;
    }
    if (event.key === 'Enter' || event.key === 'F2') {
      const edit = cell.querySelector<HTMLElement>('[data-grid-edit]:not(:disabled)');
      const first = edit ?? focusable(cell)[0];
      if (first !== undefined) {
        event.preventDefault();
        activate(cell, true);
        if (edit !== null) {
          edit.click();
        } else {
          first.focus();
        }
      }
      return;
    }
    const at = locate(cell);
    const rows = rowsOf(grid);
    if (at === undefined) {
      return;
    }
    const inBody = cell.parentElement?.parentElement?.tagName === 'TBODY';
    const layout = rowGroupLayout(rows[at.row]!);
    const placement = layout?.occupancy.placementOf(cell as HTMLTableCellElement);
    // With row focus, Left from a body row's first cell returns to the row.
    if (
      event.key === 'ArrowLeft' &&
      at.column === 0 &&
      isBodyRow(cell.parentElement) &&
      !event.ctrlKey &&
      !event.metaKey
    ) {
      event.preventDefault();
      focusCell(cell.parentElement as HTMLElement);
      return;
    }
    // Left and Right step over whole cells, so a cell spanning several columns (a group
    // header) is left in one step; the column a run of vertical moves started from is
    // forgotten. No wrap at either end.
    if (
      (event.key === 'ArrowLeft' || event.key === 'ArrowRight') &&
      !event.ctrlKey &&
      !event.metaKey
    ) {
      const step = event.key === 'ArrowRight' ? 1 : -1;
      let next: HTMLElement | undefined;
      if (layout !== undefined && placement !== undefined) {
        const start = step > 0 ? placement.column + placement.colSpan : placement.column - 1;
        for (let x = start; x >= 0 && x < layout.columns; x += step) {
          next = layout.occupancy.at(placement.row, x)?.cell;
          if (next !== undefined) break;
        }
      } else {
        const cells = cellsOf(cell.parentElement as HTMLElement);
        next = cells[cells.indexOf(cell) + step];
      }
      event.preventDefault();
      preferredColumn = undefined;
      if (next !== undefined) {
        intent += 1;
        focusCell(next);
      }
      return;
    }
    // With a row model, rows count logically: the header rows, then every body row.
    const head = grid.querySelectorAll(`:scope > thead > ${ROW}`).length;
    const logical =
      model === undefined || !inBody ? at.row : head + bodyIndex(cell.parentElement as HTMLElement);
    // A vertical move keeps the column it started from, even through a wider cell.
    const span = placement?.colSpan ?? spanOf(cell);
    const from =
      preferredColumn !== undefined &&
      preferredColumn >= at.column &&
      preferredColumn < at.column + span
        ? preferredColumn
        : at.column;
    const rowCount = model === undefined ? rows.length : head + model.count();
    const next = nextGridCell({
      key: event.key,
      ctrl: event.ctrlKey || event.metaKey,
      row: logical + (event.key === 'ArrowDown' ? (placement?.rowSpan ?? 1) - 1 : 0),
      column: from,
      rows: rowCount,
      columns: layout?.columns ?? columnCount(rows[at.row]!),
      pageRows: options.pageRows,
    });
    preferredColumn = next !== undefined && next.column === from ? from : undefined;
    if (next !== undefined) {
      event.preventDefault();
      const endOfSpan = placement === undefined ? next.row : logical + placement.rowSpan;
      const row =
        event.key === 'PageDown' && next.row < endOfSpan
          ? Math.min(endOfSpan, rowCount - 1)
          : next.row;
      if (model === undefined || row < head) {
        intent += 1;
        focusCell(cellAt(row, next.column));
      } else {
        const column = next.column;
        // A vertical move keeps the column by identity; a corner key goes by position.
        const keep = next.column === from ? columnIdentity(cell) : undefined;
        goToRow(row - head, (row) => rowTarget(row, column, keep));
      }
    }
  }

  function onFocusin(event: FocusEvent): void {
    // Any focus change supersedes a move still waiting for its row.
    intent += 1;
    const cell = targetOf(event.target);
    if (cell !== undefined) {
      ownsFocus = true;
      const inContent = event.target !== cell;
      if (cell !== current() || inContent !== content) {
        activate(cell, inContent);
      }
    }
  }

  function onFocusout(event: FocusEvent): void {
    const to = event.relatedTarget;
    if (to instanceof Node && grid?.contains(to)) {
      return;
    }
    if (to !== null) {
      leave();
      return;
    }
    // Focus went nowhere: the focused node was removed, it was blurred, or the window lost
    // focus. Only a removal keeps ownership, so the next render can restore focus to the cell;
    // a node still connected was left on purpose. A window losing focus keeps its active
    // element, which says where focus is.
    const from = event.target;
    queueMicrotask(() => {
      const document = grid?.ownerDocument;
      const now = document?.activeElement ?? null;
      if (now !== null && now !== document?.body) {
        ownsFocus = grid?.contains(now) ?? false;
      } else if (from instanceof Node && from.isConnected) {
        leave();
      }
    });
  }

  function leave(): void {
    intent += 1;
    ownsFocus = false;
    if (content) {
      content = false;
      if (applied !== undefined) {
        write(applied, true);
      }
    }
  }

  function onMutation(records: MutationRecord[]): void {
    clearSectionLayouts();
    if (
      grid !== undefined &&
      applied !== undefined &&
      applied.isConnected &&
      records.length > 0 &&
      records.every(
        (record) =>
          record.type === 'attributes' &&
          record.attributeName !== 'rowspan' &&
          record.attributeName !== 'colspan' &&
          record.attributeName !== 'aria-colcount' &&
          record.attributeName !== 'aria-rowindex' &&
          record.attributeName !== 'data-hielo-spacer',
      )
    ) {
      const target = current();
      if (target === applied) {
        const touched = new Set<HTMLElement>();
        for (const record of records) {
          const cell = targetOf(record.target);
          if (cell !== undefined) {
            touched.add(cell);
          }
        }
        if (touched.size > 0) {
          for (const cell of touched) {
            write(cell, cell === target);
          }
        }
        return;
      }
    }
    normalize();
    const document = grid?.ownerDocument;
    const focused = document?.activeElement;
    if (ownsFocus && grid !== undefined && (focused === document?.body || focused === null)) {
      content = false;
      const target = current();
      const fallback = fallbackRow();
      if (target === undefined && fallback !== undefined) {
        const column = position.column;
        goToRow(fallback, (row) => (column < 0 ? row : rowTarget(row, Math.max(column, 0))));
      } else {
        focusCell(target);
      }
    }
  }

  return {
    attach(element) {
      trackKeyboardInput(element.ownerDocument);
      grid = element;
      const observer = new MutationObserver(onMutation);
      // Content changes, and controls becoming enabled, hidden or shown in place; never the
      // grid's own tabindex writes.
      observer.observe(element, {
        childList: true,
        subtree: true,
        attributes: true,
        attributeFilter: [
          'disabled',
          'hidden',
          'inert',
          'rowspan',
          'colspan',
          'aria-colcount',
          ...(model === undefined ? ['aria-rowindex', 'data-hielo-spacer'] : []),
        ],
      });
      // Keys are handled on the window, after Svelte's delegated component handlers have run
      // (Svelte attaches them at the application root), so a key a control consumed is
      // already marked as handled.
      const view = element.ownerDocument.defaultView;
      view?.addEventListener('keydown', onKeydown);
      element.addEventListener('focusin', onFocusin);
      element.addEventListener('focusout', onFocusout);
      normalize();
      return () => {
        observer.disconnect();
        view?.removeEventListener('keydown', onKeydown);
        element.removeEventListener('focusin', onFocusin);
        element.removeEventListener('focusout', onFocusout);
        for (const [target, before] of originals) {
          if (before === null) {
            target.removeAttribute('tabindex');
          } else {
            target.setAttribute('tabindex', before);
          }
        }
        originals.clear();
        grid = undefined;
        applied = undefined;
        ownsFocus = false;
        content = false;
      };
    },
    activeCell: () => current(),
  };
}
