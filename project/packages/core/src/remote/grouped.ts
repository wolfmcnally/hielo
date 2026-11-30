import type { CollectionQuery } from '../model/query.js';
import type { ResourceId } from '../model/resource.js';
import type {
  ResourceGroupChildrenPage,
  ResourceGroupItem,
  ResourceGroupKey,
  ResourceGroupPage,
} from '../model/source.js';
import { queriesEqual } from './coordinator.js';

/** A root listing and the query for which the caller accepted it. */
export interface LoadedGroupPage extends ResourceGroupPage {
  readonly query: CollectionQuery;
}

/** A contiguous listing starting at this group's first child page. */
export interface LoadedGroupChildren<T> extends ResourceGroupChildrenPage<T> {
  readonly groupKey: ResourceGroupKey;
  /** The visible parent of this group when loading began. Omit for a top-level group. */
  readonly parentGroupKey?: ResourceGroupKey;
  readonly query: CollectionQuery;
  readonly snapshot: string;
}

export interface GroupedProjectionInput<T> {
  readonly query: CollectionQuery;
  readonly root: LoadedGroupPage;
  readonly children: ReadonlyMap<ResourceGroupKey, LoadedGroupChildren<T>>;
  readonly expanded: ReadonlySet<ResourceGroupKey>;
}

export type ProjectedGroupRow<T> = {
  readonly depth: number;
  readonly parentGroupKey?: ResourceGroupKey;
} & (
  | (Extract<ResourceGroupItem<T>, { kind: 'group' }> & {
      readonly key: `#classification:${ResourceGroupKey}`;
      readonly expanded: boolean;
      readonly childListing: 'empty' | 'unloaded' | 'partial' | 'loaded';
    })
  | (Extract<ResourceGroupItem<T>, { kind: 'resource' }> & {
      readonly key: `=${ResourceId}`;
    })
);

/**
 * Flattens one accepted group page and current child listings in provider order. A caller
 * accepts settlements using its request generation before projecting them. The projection
 * also rejects mismatched query, snapshot and parent keys. Providers supply one group path per
 * resource within the snapshot. If a key repeats (including a cycle), only its first visible
 * occurrence is projected. A missing row leaves membership unresolved.
 */
export function projectLoadedGroups<T>({
  query,
  root,
  children,
  expanded,
}: GroupedProjectionInput<T>): ProjectedGroupRow<T>[] {
  if (!queriesEqual(query, root.query)) {
    return [];
  }

  const rows: ProjectedGroupRow<T>[] = [];
  const seenGroups = new Set<ResourceGroupKey>();
  const seenResources = new Set<ResourceId>();
  const stack: {
    item: ResourceGroupItem<T>;
    depth: number;
    parentGroupKey: ResourceGroupKey | undefined;
  }[] = [...root.groups]
    .reverse()
    .map((group) => ({ item: { kind: 'group', group }, depth: 0, parentGroupKey: undefined }));
  while (stack.length > 0) {
    const { item, depth, parentGroupKey } = stack.pop()!;
    const position = { depth, ...(parentGroupKey === undefined ? {} : { parentGroupKey }) };
    if (item.kind === 'resource') {
      if (!seenResources.has(item.record.id)) {
        seenResources.add(item.record.id);
        rows.push({ ...item, ...position, key: `=${item.record.id}` });
      }
      continue;
    }
    const { group } = item;
    if (seenGroups.has(group.key)) {
      continue;
    }
    seenGroups.add(group.key);
    const candidate = children.get(group.key);
    const listing =
      candidate?.groupKey === group.key &&
      candidate.parentGroupKey === parentGroupKey &&
      candidate.snapshot === root.snapshot &&
      queriesEqual(candidate.query, query)
        ? candidate
        : undefined;
    let childListing: 'empty' | 'unloaded' | 'partial' | 'loaded' = 'unloaded';
    if (
      group.hasChildren === false ||
      (listing?.items.length === 0 && listing.nextCursor === undefined)
    ) {
      childListing = 'empty';
    } else if (listing !== undefined) {
      childListing = listing.nextCursor === undefined ? 'loaded' : 'partial';
    }
    const isExpanded = childListing !== 'empty' && expanded.has(group.key);
    rows.push({
      ...item,
      ...position,
      key: `#classification:${group.key}`,
      expanded: isExpanded,
      childListing,
    });
    if (isExpanded && listing !== undefined) {
      for (let i = listing.items.length - 1; i >= 0; i--) {
        stack.push({ item: listing.items[i]!, depth: depth + 1, parentGroupKey: group.key });
      }
    }
  }
  return rows;
}
