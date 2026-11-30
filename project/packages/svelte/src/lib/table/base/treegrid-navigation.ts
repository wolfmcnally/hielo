import { nextTreeItem } from '@wolfmcnally/hielo-core';
import type { TreeKeyItem } from '@wolfmcnally/hielo-core';

import { createGridNavigation } from './grid-navigation.js';
import type { GridNavigation, RowFocus } from './grid-navigation.js';
import type { RowModel } from './contracts.js';

// Treegrid keyboard model (ADR-006, the WAI-ARIA treegrid pattern with row and cell focus),
// built on the grid engine. Body rows are focus targets and the treegrid lands on a row first.
// On a row: Up and Down, Home and End (with or without Ctrl), Page Up and Page Down move between
// rows; Right expands a collapsed parent, otherwise enters the row's first cell; Left collapses
// an expanded parent, otherwise moves to the parent row; Up from the first row enters the header;
// Space selects and Shift+Space selects a range; Enter on a row the table shows for a parent's
// children (loading, failed, more) presses its button. In a cell the grid model applies, and
// Left from the first cell returns to the row. Hierarchy is read from the rows' `aria-level`
// and `aria-expanded`, so any composition of the primitives gets the same behaviour.

export interface TreegridNavigationOptions {
  readonly pageRows: number;
  /** A row asks to be expanded or collapsed; `key` is its resource id. */
  readonly onExpandChange: (key: string, expanded: boolean) => void;
  /** Space on a row: select it, or with Shift select the range to it. */
  readonly onRowSelect?: ((key: string, intent: { readonly range: boolean }) => void) | undefined;
  /** The logical body rows of a virtualized table. */
  readonly model?: RowModel | undefined;
}

function itemOf(row: HTMLElement): TreeKeyItem {
  const expanded = row.getAttribute('aria-expanded');
  return {
    depth: Math.max(Number(row.getAttribute('aria-level') ?? '1') - 1, 0),
    expandable: expanded !== null,
    expanded: expanded === 'true',
  };
}

export function createTreegridNavigation(options: TreegridNavigationOptions): GridNavigation {
  const rows: RowFocus = {
    keydown(row, event, grid) {
      if (event.altKey) {
        return false;
      }
      const key = row.dataset['rowKey'];
      const item = itemOf(row);
      switch (event.key) {
        case 'ArrowRight':
          if (key !== undefined && item.expandable && !item.expanded) {
            options.onExpandChange(key, true);
          } else {
            grid.focusFirstCell(row);
          }
          return true;
        case ' ':
          if (key !== undefined) {
            options.onRowSelect?.(key, { range: event.shiftKey });
          }
          return true;
        case 'Enter': {
          if (key !== undefined) {
            return false;
          }
          const button = row.querySelector<HTMLElement>('button:not(:disabled)');
          button?.click();
          return button !== null;
        }
        default:
          break;
      }
      const index = grid.rowIndex(row);
      if (event.key === 'ArrowUp' && index === 0) {
        // Into the column headers: the last head row, under any group headers.
        grid.focusCell(Math.max(grid.headerRows() - 1, 0), 0);
        return true;
      }
      const result = nextTreeItem({
        key: event.key,
        index,
        count: grid.rowCount(),
        item: (at) => grid.itemAt(at),
        pageItems: options.pageRows,
      });
      if (result === undefined) {
        return ['ArrowUp', 'ArrowDown', 'ArrowLeft', 'Home', 'End', 'PageUp', 'PageDown'].includes(
          event.key,
        );
      }
      if ('focus' in result) {
        grid.focusRowAt(result.focus);
      } else {
        const target = grid.keyAt('expand' in result ? result.expand : result.collapse);
        if (target !== undefined) {
          options.onExpandChange(target, 'expand' in result);
        }
      }
      return true;
    },
  };
  return createGridNavigation({ pageRows: options.pageRows, rows, model: options.model });
}
