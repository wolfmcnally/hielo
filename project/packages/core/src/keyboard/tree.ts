/** One visible item of a tree, in display order. */
export interface TreeKeyItem {
  readonly depth: number;
  readonly expandable: boolean;
  readonly expanded: boolean;
}

/** What a tree key does: move focus to an item, or expand or collapse one. */
export type TreeKeyResult =
  { readonly focus: number } | { readonly expand: number } | { readonly collapse: number };

export interface TreeKeyOptions {
  readonly key: string;
  /** The focused item. */
  readonly index: number;
  /** How many items are displayed, and each one by position: read only as the key needs. */
  readonly count: number;
  readonly item: (index: number) => TreeKeyItem;
  /** How far Page Up and Page Down move; without it they are not handled. */
  readonly pageItems?: number;
}

/**
 * The effect of a navigation key in a tree (WAI-ARIA tree view pattern), or `undefined` for a
 * key it does not handle or one with no effect. Movement clamps; it never wraps. Right expands
 * a collapsed parent or moves to the first child of an expanded one; Left collapses an
 * expanded parent or moves to the item's parent.
 */
export function nextTreeItem(options: TreeKeyOptions): TreeKeyResult | undefined {
  const { key, index, count, pageItems } = options;
  if (index < 0 || index >= count) {
    return undefined;
  }
  const item = options.item(index);
  const to = (target: number): TreeKeyResult => ({
    focus: Math.min(Math.max(target, 0), count - 1),
  });
  switch (key) {
    case 'ArrowDown':
      return to(index + 1);
    case 'ArrowUp':
      return to(index - 1);
    case 'Home':
      return to(0);
    case 'End':
      return to(count - 1);
    case 'PageDown':
      return pageItems === undefined ? undefined : to(index + pageItems);
    case 'PageUp':
      return pageItems === undefined ? undefined : to(index - pageItems);
    case 'ArrowRight':
      if (!item.expandable) {
        return undefined;
      }
      if (!item.expanded) {
        return { expand: index };
      }
      return index + 1 < count && options.item(index + 1).depth > item.depth
        ? { focus: index + 1 }
        : undefined;
    case 'ArrowLeft': {
      if (item.expandable && item.expanded) {
        return { collapse: index };
      }
      for (let i = index - 1; i >= 0; i -= 1) {
        if (options.item(i).depth < item.depth) {
          return { focus: i };
        }
      }
      return undefined;
    }
    default:
      return undefined;
  }
}
