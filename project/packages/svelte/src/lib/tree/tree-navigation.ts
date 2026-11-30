import { createTypeahead, nextTreeItem } from '@wolfmcnally/hielo-core';
import type { TreeKeyItem } from '@wolfmcnally/hielo-core';

// Tree view keyboard model (ADR-006, the WAI-ARIA tree view pattern). Keys pressed on a tree
// item become commands over the tree's displayed items by position, whether or not each item
// is rendered (a virtualized tree renders only some). Up and Down move between displayed
// items, Home and End go to the ends, Right opens a closed parent or moves to its first child,
// Left closes an open parent or moves to the parent, `*` opens the item's siblings, and a
// printable character moves to the next item whose label starts with what was typed. Enter
// activates, Space selects and Shift+Space selects a range, F2 renames, and Shift+F10 or the
// context-menu key opens the item's actions. The caller decides which events are the tree's:
// only those pressed on the item itself, not in a field or menu inside it.

/** The parts of a key event the tree reads. */
export interface TreeKeys {
  readonly key: string;
  readonly shiftKey: boolean;
  readonly ctrlKey: boolean;
  readonly metaKey: boolean;
  readonly altKey: boolean;
}

/** The tree's displayed items, in order, by position. */
export interface TreeModel {
  count(): number;
  item(index: number): TreeKeyItem;
  /** What typeahead matches: the item's visible name. */
  label(index: number): string;
}

export type TreeCommand =
  | { readonly kind: 'focus' | 'expand' | 'collapse' | 'expand-siblings'; readonly index: number }
  | { readonly kind: 'activate' | 'select' | 'range' | 'rename' | 'menu' };

export interface TreeNavigation {
  /** The command for a key pressed on the item at `index`, or `undefined` when it is not one. */
  command(keys: TreeKeys, index: number, model: TreeModel): TreeCommand | undefined;
}

export function createTreeNavigation(): TreeNavigation {
  const typeahead = createTypeahead({ now: () => Date.now() });
  return {
    command(keys, index, model) {
      if (keys.altKey) {
        return undefined;
      }
      if ((keys.key === 'F10' && keys.shiftKey) || keys.key === 'ContextMenu') {
        return { kind: 'menu' };
      }
      if (keys.ctrlKey || keys.metaKey) {
        return undefined;
      }
      switch (keys.key) {
        case 'Enter':
          return { kind: 'activate' };
        case ' ':
          return { kind: keys.shiftKey ? 'range' : 'select' };
        case 'F2':
          return { kind: 'rename' };
        case '*':
          return { kind: 'expand-siblings', index };
        default:
          break;
      }
      const count = model.count();
      if (keys.key.length === 1) {
        const labels = Array.from({ length: count }, (_, at) => model.label(at));
        const found = typeahead.match(keys.key, labels, index);
        return found === undefined ? undefined : { kind: 'focus', index: found };
      }
      const result = nextTreeItem({
        key: keys.key,
        index,
        count,
        item: (at) => model.item(at),
        pageItems: 10,
      });
      if (result === undefined) {
        return undefined;
      }
      if ('focus' in result) {
        return { kind: 'focus', index: result.focus };
      }
      return 'expand' in result
        ? { kind: 'expand', index: result.expand }
        : { kind: 'collapse', index: result.collapse };
    },
  };
}
