// The one set of rules for moving and reordering resources, shared by the Move dialog and by
// dragging in the tree and the hierarchical table, so the two paths can never disagree.
import { createMoveIndex, validateMove, validatePlacement } from '@wolfmcnally/hielo-core';
import type {
  CollectionPage,
  MoveIndex,
  MoveRefusal,
  Placement,
  ResourceId,
  ResourceRecord,
  ResourceSource,
} from '@wolfmcnally/hielo-core';

import type { HieloMessages } from '../locale/messages.js';

/** The application's rules for where resources may go. */
export interface MoveRules<T> {
  /** Whether a resource can hold children, and so be a destination. */
  readonly isDestination: (record: ResourceRecord<T>) => boolean;
  /** The application's own rules: `true`, or why the destination is refused. */
  readonly canMove?:
    ((ids: readonly ResourceId[], target: ResourceId | null) => true | string) | undefined;
}

/** Turns on rearranging by drag in `ResourceTree` and a hierarchical `ResourceTable`. */
export interface Rearrange<T> extends MoveRules<T> {
  /** Moves `ids` under `target` (`null`: the top level). A promise's settlement is announced. */
  readonly onMove: (ids: readonly ResourceId[], target: ResourceId | null) => void | Promise<void>;
  /**
   * Turns on reordering among siblings, for one item at a time and only where the siblings are
   * all loaded and shown in the application's order (no sort, filter or search).
   */
  readonly reorder?:
    | { readonly onReorder: (id: ResourceId, placement: Placement) => void | Promise<void> }
    | undefined;
}

type Reasons = HieloMessages['rearranging'];

/** Only pages whose record parents agree with their listing may enter a destination tree. */
export function moveDestinationSource<T>(
  source: ResourceSource<T>,
  unverifiable: () => string,
): ResourceSource<T> {
  async function check(listing: Promise<CollectionPage<T>>, parent?: ResourceId) {
    const page = await listing;
    if (page.items.some((record) => record.parentId !== parent)) {
      throw new Error(unverifiable());
    }
    return page;
  }
  const loadChildren = source.loadChildren;
  return {
    capabilities: source.capabilities,
    loadRoots: (query, signal) => check(source.loadRoots(query, signal)),
    ...(loadChildren === undefined
      ? {}
      : {
          loadChildren: (parent, query, signal) =>
            check(loadChildren.call(source, parent, query, signal), parent),
        }),
  };
}

/** Add loaded destinations without overriding contradictory parent claims or lost move inputs. */
export function moveEvidence<T>(
  records: readonly ResourceRecord<T>[],
  loaded: readonly ResourceRecord<T>[],
  moving: readonly ResourceId[],
): readonly ResourceRecord<T>[] {
  const known = new Map<ResourceId, ResourceRecord<T> | undefined>(
    records.map((record) => [record.id, record]),
  );
  const movedIds = new Set(moving);
  for (const record of loaded) {
    const supplied = known.get(record.id);
    if (supplied === undefined && known.has(record.id)) {
      continue;
    }
    if (supplied !== undefined && supplied.parentId !== record.parentId) {
      known.set(record.id, undefined);
    } else if (supplied !== undefined || !movedIds.has(record.id)) {
      known.set(record.id, record);
    }
  }
  return [...known.values()].filter((record) => record !== undefined);
}

const REASONS: Record<MoveRefusal['kind'], (reasons: Reasons) => string> = {
  'unknown-resource': (reasons) => reasons.unavailable,
  'unknown-target': (reasons) => reasons.unavailable,
  'into-self': (reasons) => reasons.beingMoved,
  'into-descendant': (reasons) => reasons.insideMoved,
  'no-change': (reasons) => reasons.alreadyHere,
  unverifiable: (reasons) => reasons.unverifiable,
  'other-parent': (reasons) => reasons.notAmongSiblings,
  'invalid-anchor': (reasons) => reasons.notAmongSiblings,
};

/**
 * The destinations whose whole ancestry is known and can hold children, so a picker shows a
 * complete forest and a drop never lands under something the picker would not offer.
 */
export function destinationIds<T>(
  records: readonly ResourceRecord<T>[],
  isDestination: (record: ResourceRecord<T>) => boolean,
): ReadonlySet<ResourceId> {
  // Prototype-free indexes, so an id such as `constructor` is only ever a resource's id.
  const byId: Record<ResourceId, ResourceRecord<T>> = Object.create(null);
  for (const record of records) {
    byId[record.id] = record;
  }
  const known: Record<ResourceId, boolean> = Object.create(null);
  const closed = (start: ResourceRecord<T>): boolean => {
    // Walks up iteratively; a chain that loops or leaves the records is not closed.
    const chain: ResourceRecord<T>[] = [];
    let record: ResourceRecord<T> | undefined = start;
    let result: boolean | undefined;
    while (record !== undefined) {
      if (Object.hasOwn(known, record.id)) {
        result = known[record.id]!;
        break;
      }
      if (!isDestination(record) || chain.length > records.length) {
        result = false;
        break;
      }
      chain.push(record);
      if (record.parentId === undefined) {
        result = true;
        break;
      }
      record = Object.hasOwn(byId, record.parentId) ? byId[record.parentId] : undefined;
    }
    for (const visited of chain) {
      known[visited.id] = result ?? false;
    }
    return result ?? false;
  };
  return new Set(records.filter(closed).map((record) => record.id));
}

/**
 * Why `ids` cannot go under `target` (`null`: the top level), or `undefined` when they can: the
 * target must be an offered destination, the hierarchy must allow it, and so must the
 * application.
 */
export function moveRefusal<T>(
  records: readonly ResourceRecord<T>[],
  ids: readonly ResourceId[],
  target: ResourceId | null,
  rules: MoveRules<T>,
  reasons: Reasons,
  destinations: ReadonlySet<ResourceId> = destinationIds(records, rules.isDestination),
  index?: MoveIndex,
): string | undefined {
  if (target !== null && !destinations.has(target)) {
    return reasons.notDestination;
  }
  const refused =
    index === undefined ? validateMove(records, ids, target) : index.validateMove(ids, target);
  if (refused !== undefined) {
    return REASONS[refused.kind](reasons);
  }
  const allowed = rules.canMove?.(ids, target) ?? true;
  return allowed === true ? undefined : allowed;
}

/** Why `id` cannot be placed among its siblings as `placement` says, or `undefined`. */
export function placementRefusal<T>(
  records: readonly ResourceRecord<T>[],
  id: ResourceId,
  placement: Placement,
  order: readonly ResourceId[],
  reasons: Reasons,
  index?: MoveIndex,
): string | undefined {
  const refused =
    index === undefined
      ? validatePlacement(records, id, placement, order)
      : index.validatePlacement(id, placement, order);
  return refused === undefined ? undefined : REASONS[refused.kind](reasons);
}

export { createMoveIndex };

/**
 * The resources a move of the whole selection acts on, read from the hierarchy evidence rather
 * than the displayed items: every selected resource, in record order, except one inside another
 * selected resource (moving the ancestor moves it). A selected resource that is not among the
 * records has an ancestry that cannot be checked, so the batch is refused with its id.
 */
export function selectionSources<T>(
  selected: ReadonlySet<ResourceId>,
  records: readonly ResourceRecord<T>[],
): { readonly ids: readonly ResourceId[] } | { readonly missing: ResourceId } {
  // Prototype-free, so an id such as `constructor` is only ever a resource's id.
  const parentOf: Record<ResourceId, ResourceId | undefined> = Object.create(null);
  for (const record of records) {
    parentOf[record.id] = record.parentId;
  }
  for (const id of selected) {
    if (!Object.hasOwn(parentOf, id)) {
      return { missing: id };
    }
  }
  const insideSelected = (id: ResourceId) => {
    let parent = parentOf[id];
    // A chain that loops ends after as many steps as there are records.
    for (let steps = 0; parent !== undefined && steps < records.length; steps += 1) {
      if (selected.has(parent)) {
        return true;
      }
      parent = Object.hasOwn(parentOf, parent) ? parentOf[parent] : undefined;
    }
    return false;
  };
  return {
    ids: records.map((record) => record.id).filter((id) => selected.has(id) && !insideSelected(id)),
  };
}

/**
 * The resources a move acts on, for the keyboard and the pointer alike: the selected set when
 * the item acted on is selected (in display order, without descendants of a selected
 * ancestor), else that item alone.
 */
export function sourceIds(
  item: ResourceId,
  selected: ReadonlySet<ResourceId>,
  display: readonly { readonly id: ResourceId; readonly depth: number }[],
): ResourceId[] {
  if (!selected.has(item)) {
    return [item];
  }
  const ids: ResourceId[] = [];
  let coveredBelow = -1;
  for (const row of display) {
    if (coveredBelow >= 0 && row.depth > coveredBelow) {
      continue;
    }
    coveredBelow = -1;
    if (selected.has(row.id)) {
      ids.push(row.id);
      coveredBelow = row.depth;
    }
  }
  return ids;
}
