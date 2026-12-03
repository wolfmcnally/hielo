import type { ResourceId } from '../model/resource.js';

/** One known resource of a tree, as the expansion planner sees it. */
export interface ExpansionNode {
  readonly id: ResourceId;
  /** The child ids that would display under it, or `undefined` when none are known yet. */
  readonly children: readonly ResourceId[] | undefined;
  /**
   * Opening or exposing it starts a child listing: its children were never loaded, or what
   * was loaded is out of date. A stale node can also have `children`.
   */
  readonly needsLoad: boolean;
  /** Whether it can be opened at all. */
  readonly expandable: boolean;
  /**
   * Rows shown under it when open that are not children: a loading, failed, further-page or
   * empty row, as the display shows them. Without it, one loading row when a listing is needed.
   */
  readonly stateRows?: number;
}

export interface ExpansionPlanOptions {
  /** The displayed root rows, in display order: the current page's roots. */
  readonly roots: readonly ResourceId[];
  /** Every displayed branch, or only the siblings of one item. */
  readonly scope: 'all' | { readonly siblingsOf: ResourceId };
  /** The most rows the plan may add to the display, counted as they are known now. */
  readonly maxRows: number;
  /** The most child listings the plan may start. */
  readonly maxLoads: number;
}

export interface ExpansionPlan {
  /** The resulting expansion: the earlier one with the opened nodes added. */
  readonly expanded: ReadonlySet<ResourceId>;
  /** How many nodes it opens. */
  readonly added: number;
  /**
   * How many rows it adds, as known now: the children it shows, the subtrees of descendants
   * that were already expanded, and one loading row per listing it starts. What those
   * listings return is not known yet and can add more.
   */
  readonly rows: number;
  /** How many child listings it starts. */
  readonly loads: number;
  /** Why it stopped before opening everything in scope, if it did. */
  readonly stopped: 'rows' | 'loads' | undefined;
}

/**
 * Plans a bounded "expand all" (or "expand siblings"): opens displayed branches breadth
 * first until opening the next one would add more rows or start more listings than allowed,
 * then stops. Opening a node shows its children and, below each child that was already
 * expanded, that child's displayed subtree; each node that becomes displayed while expanded
 * and needs a listing starts one. The plan is one step: it never counts on what a listing will
 * return.
 */
export function planExpansion(
  nodes: Iterable<ExpansionNode>,
  expanded: ReadonlySet<ResourceId>,
  options: ExpansionPlanOptions,
): ExpansionPlan {
  const byId = new Map<ResourceId, ExpansionNode>();
  for (const node of nodes) {
    byId.set(node.id, node);
  }
  const result = new Set(expanded);
  // Rows a node shows under it when open that are not its children: a loading row while a
  // listing is needed, else whatever state row its last listing left (failed, more, empty).
  const ownRows = (node: ExpansionNode) => node.stateRows ?? (node.needsLoad ? 1 : 0);

  // What opening `id` reveals, as rows and listings, given the expansion so far; it stops
  // counting once either limit is passed, since the step will not open the node then.
  function reveal(id: ResourceId, rowBudget: number, loadBudget: number) {
    let rows = 0;
    let loads = 0;
    const stack = [id];
    while (stack.length > 0 && rows <= rowBudget && loads <= loadBudget) {
      const node = byId.get(stack.pop()!);
      if (node === undefined) {
        continue;
      }
      rows += ownRows(node);
      loads += node.needsLoad ? 1 : 0;
      for (const child of node.children ?? []) {
        rows += 1;
        if (result.has(child)) {
          stack.push(child);
        }
      }
    }
    return { rows, loads };
  }

  let rows = 0;
  let loads = 0;
  let added = 0;
  let stopped: ExpansionPlan['stopped'];

  const scope = options.scope;
  if (scope !== 'all') {
    // Only an item displayed on the current page has siblings to open; find its sibling list
    // in display order and expand only that level without a second full-tree walk.
    let targetSiblings: readonly ResourceId[] | undefined;
    if (options.roots.includes(scope.siblingsOf)) {
      targetSiblings = options.roots;
    } else {
      const walk = [...options.roots];
      for (let at = 0; at < walk.length; at += 1) {
        const id = walk[at]!;
        if (!result.has(id)) {
          continue;
        }
        const children = byId.get(id)?.children;
        if (children === undefined) {
          continue;
        }
        if (children.includes(scope.siblingsOf)) {
          targetSiblings = children;
          break;
        }
        walk.push(...children);
      }
    }
    if (targetSiblings === undefined) {
      return { expanded: result, added: 0, rows: 0, loads: 0, stopped: undefined };
    }
    for (const id of targetSiblings) {
      const node = byId.get(id);
      if (node === undefined || result.has(id) || !node.expandable) {
        continue;
      }
      const growth = reveal(id, options.maxRows - rows, options.maxLoads - loads);
      if (rows + growth.rows > options.maxRows) {
        stopped = 'rows';
        break;
      }
      if (loads + growth.loads > options.maxLoads) {
        stopped = 'loads';
        break;
      }
      result.add(id);
      added += 1;
      rows += growth.rows;
      loads += growth.loads;
    }
    return { expanded: result, added, rows, loads, stopped };
  }

  // The displayed nodes, level by level from the roots: each open node's children follow
  // their level, whether it was open before or this step opened it.
  const queue = [...options.roots];
  for (let at = 0; at < queue.length; at += 1) {
    const id = queue[at]!;
    const node = byId.get(id);
    if (node === undefined) {
      continue;
    }
    if (!result.has(id) && node.expandable) {
      const growth = reveal(id, options.maxRows - rows, options.maxLoads - loads);
      if (rows + growth.rows > options.maxRows) {
        stopped = 'rows';
        break;
      }
      if (loads + growth.loads > options.maxLoads) {
        stopped = 'loads';
        break;
      }
      result.add(id);
      added += 1;
      rows += growth.rows;
      loads += growth.loads;
    }
    if (result.has(id)) {
      queue.push(...(node.children ?? []));
    }
  }
  return { expanded: result, added, rows, loads, stopped };
}
