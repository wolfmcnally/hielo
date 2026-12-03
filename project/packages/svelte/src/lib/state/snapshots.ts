import { queriesEqual, scopesEqual } from '@wolfmcnally/hielo-core';
import type {
  CollectionQuery,
  CoordinatorState,
  ResourceId,
  ResourceRecord,
} from '@wolfmcnally/hielo-core';

// Expansion and provenance are immutable snapshots: each change builds a new value, which the
// controller then holds or derives. Svelte's reactive collections would be the wrong tool.

export const NO_IDS: ReadonlySet<ResourceId> = new Set();

export function copyIds(ids: Iterable<ResourceId>): ReadonlySet<ResourceId> {
  return new Set(ids);
}

/** Records by id, as an immutable snapshot. */
export function indexRecords<T>(
  records: readonly ResourceRecord<T>[],
): ReadonlyMap<ResourceId, ResourceRecord<T>> {
  const byId = new Map<ResourceId, ResourceRecord<T>>();
  for (const record of records) {
    byId.set(record.id, record);
  }
  return byId;
}

export function withId(ids: ReadonlySet<ResourceId>, id: ResourceId): ReadonlySet<ResourceId> {
  return new Set([...ids, id]);
}

export function withoutId(ids: ReadonlySet<ResourceId>, id: ResourceId): ReadonlySet<ResourceId> {
  return new Set([...ids].filter((candidate) => candidate !== id));
}

/**
 * How each loaded remote record relates to the effective query: `scope` when the target it came
 * from matches the query's text, filter and sort; `page` when, for a root, its page matches too
 * (children are not paged). Nothing is current while the query is invalid.
 */
export interface Provenance<T> {
  readonly scope: ReadonlySet<ResourceId>;
  readonly page: ReadonlySet<ResourceId>;
  /** The records of current-scope targets, each with the parent link of the list it came from. */
  readonly records: readonly ResourceRecord<T>[];
}

export const NO_PROVENANCE: Provenance<never> = { scope: NO_IDS, page: NO_IDS, records: [] };

export function provenanceOf<T>(state: CoordinatorState<T>, query: CollectionQuery): Provenance<T> {
  const scope = new Set<ResourceId>();
  const page = new Set<ResourceId>();
  const records: ResourceRecord<T>[] = [];
  const roots = state.roots;
  if (roots.itemsQuery !== undefined && scopesEqual(roots.itemsQuery, query)) {
    const samePage = queriesEqual(roots.itemsQuery, query);
    for (const record of roots.items) {
      scope.add(record.id);
      records.push(record);
      if (samePage) {
        page.add(record.id);
      }
    }
  }
  for (const target of state.children.values()) {
    if (target.itemsQuery !== undefined && scopesEqual(target.itemsQuery, query)) {
      for (const record of target.items) {
        scope.add(record.id);
        page.add(record.id);
        records.push(record);
      }
    }
  }
  return { scope, page, records };
}
