/** One displayed item of a hierarchy, in display order. */
export interface PositionedItem {
  readonly depth: number;
  /**
   * A "show more" item: a peer in its group that says more siblings exist, so the group's
   * size is unknown.
   */
  readonly continuation?: boolean;
}

/** An item's place in its displayed group: `aria-level`, `aria-posinset`, `aria-setsize`. */
export interface HierarchyPosition {
  readonly level: number;
  readonly positionInSet: number;
  /** The group's size, or -1 when it is unknown (ARIA's value for an unknown total). */
  readonly setSize: number;
}

export interface PositionOptions {
  /** How many roots precede the first displayed root, as on a later page. */
  readonly rootOffset?: number;
  /** Every root across pages, when known; otherwise the displayed roots (and the offset). */
  readonly rootTotal?: number | 'unknown';
}

/**
 * The level, position and set size of each displayed item. Siblings are found from display
 * placement: the items directly under the same displayed parent, or the displayed roots.
 * Context rows are displayed, so they count as siblings. A continuation counts as a peer and
 * makes its group's size unknown. Root positions start after `rootOffset`.
 */
export function hierarchyPositions(
  items: readonly PositionedItem[],
  options: PositionOptions = {},
): HierarchyPosition[] {
  const rootOffset = options.rootOffset ?? 0;
  // Each group is identified by the index of its parent (-1 for the roots).
  const groupOf: number[] = [];
  const sizes = new Map<number, number>();
  const open = new Set<number>();
  const parents: number[] = [];
  items.forEach((item, index) => {
    parents.length = Math.min(parents.length, item.depth);
    const parent = item.depth === 0 ? -1 : (parents[item.depth - 1] ?? -1);
    groupOf.push(parent);
    sizes.set(parent, (sizes.get(parent) ?? 0) + 1);
    if (item.continuation === true) {
      open.add(parent);
    }
    parents[item.depth] = index;
  });
  const seen = new Map<number, number>();
  return items.map((item, index) => {
    const group = groupOf[index]!;
    const before = seen.get(group) ?? 0;
    seen.set(group, before + 1);
    const root = group === -1;
    const total = options.rootTotal;
    let setSize = sizes.get(group)!;
    if (open.has(group) || (root && total === 'unknown')) {
      setSize = -1;
    } else if (root) {
      setSize = typeof total === 'number' ? total : setSize + rootOffset;
    }
    return {
      level: item.depth + 1,
      positionInSet: before + 1 + (root ? rootOffset : 0),
      setSize,
    };
  });
}
