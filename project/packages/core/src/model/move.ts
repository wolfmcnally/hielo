import type { ResourceId, ResourceRecord } from './resource.js';

function indexRecords(
  records: readonly ResourceRecord<unknown>[],
): Map<ResourceId, ResourceRecord<unknown>> {
  const byId = new Map<ResourceId, ResourceRecord<unknown>>();
  for (const record of records) {
    byId.set(record.id, record);
  }
  return byId;
}

/** Why a move cannot be made. */
export type MoveRefusal =
  | { readonly kind: 'unknown-resource'; readonly id: ResourceId }
  | { readonly kind: 'unknown-target' }
  | { readonly kind: 'into-self' }
  | { readonly kind: 'into-descendant'; readonly id: ResourceId }
  | { readonly kind: 'no-change' }
  /** A reorder whose item is not a child of the placement's parent. */
  | { readonly kind: 'other-parent' }
  /** A reorder anchor that is the moved item, unknown, or not a sibling under the parent. */
  | { readonly kind: 'invalid-anchor' }
  /** The target's ancestry is incomplete or loops, so a cycle cannot be ruled out. */
  | { readonly kind: 'unverifiable' };

function validateMoveIndexed(
  byId: ReadonlyMap<ResourceId, ResourceRecord<unknown>>,
  ids: readonly ResourceId[],
  target: ResourceId | null,
): MoveRefusal | undefined {
  for (const id of ids) {
    if (!byId.has(id)) {
      return { kind: 'unknown-resource', id };
    }
  }
  const moved = new Set(ids);
  if (target !== null) {
    if (!byId.has(target)) {
      return { kind: 'unknown-target' };
    }
    if (moved.has(target)) {
      return { kind: 'into-self' };
    }
    const seen = new Set<ResourceId>([target]);
    let parent = byId.get(target)!.parentId;
    while (parent !== undefined) {
      if (moved.has(parent)) {
        return { kind: 'into-descendant', id: parent };
      }
      const record = byId.get(parent);
      if (record === undefined || seen.has(parent)) {
        return { kind: 'unverifiable' };
      }
      seen.add(parent);
      parent = record.parentId;
    }
  }
  const destination = target ?? undefined;
  if (ids.every((id) => byId.get(id)!.parentId === destination)) {
    return { kind: 'no-change' };
  }
  return undefined;
}

/**
 * Whether `ids` can be moved under `target` (`null`: to the roots), judged from `records`, the
 * evidence of the current hierarchy (for remote data, the loaded records). Returns `undefined`
 * for a valid move. Refuses an unknown moved resource or target, a target that is moved itself
 * or lies under a moved resource, a move that changes nothing, and a target whose ancestor
 * chain leaves `records` or loops before reaching a root. Hielo never performs the move.
 */
export function validateMove(
  records: readonly ResourceRecord<unknown>[],
  ids: readonly ResourceId[],
  target: ResourceId | null,
): MoveRefusal | undefined {
  return validateMoveIndexed(indexRecords(records), ids, target);
}

/** Where a reordered item goes among its siblings: before `before`, or last (`null`). */
export interface Placement {
  readonly parent: ResourceId | null;
  readonly before: ResourceId | null;
}

function validatePlacementIndexed(
  byId: ReadonlyMap<ResourceId, ResourceRecord<unknown>>,
  id: ResourceId,
  placement: Placement,
  order: readonly ResourceId[],
): MoveRefusal | undefined {
  const record = byId.get(id);
  if (record === undefined) {
    return { kind: 'unknown-resource', id };
  }
  const parentOf = (target: ResourceRecord<unknown>) => target.parentId ?? null;
  if (parentOf(record) !== placement.parent) {
    return { kind: 'other-parent' };
  }
  if (placement.before !== null) {
    const anchor = byId.get(placement.before);
    if (anchor === undefined || anchor.id === id || parentOf(anchor) !== placement.parent) {
      return { kind: 'invalid-anchor' };
    }
  }
  const rest = order.filter((sibling) => sibling !== id);
  const at = placement.before === null ? rest.length : rest.indexOf(placement.before);
  if (at === -1) {
    return { kind: 'invalid-anchor' };
  }
  const next = [...rest.slice(0, at), id, ...rest.slice(at)];
  return next.length === order.length && next.every((sibling, index) => sibling === order[index])
    ? { kind: 'no-change' }
    : undefined;
}

/**
 * Whether `id` can be placed among its siblings as `placement` says, judged from `records` and
 * the siblings' current `order` (the parent's children as the application orders them). A
 * reorder stays under the same parent, so a placement under another parent is refused (that is
 * a move, `validateMove`); the anchor must be another child of that parent; an unchanged order
 * is `no-change`. Returns `undefined` for a valid reorder. Hielo never performs it.
 */
export function validatePlacement(
  records: readonly ResourceRecord<unknown>[],
  id: ResourceId,
  placement: Placement,
  order: readonly ResourceId[],
): MoveRefusal | undefined {
  return validatePlacementIndexed(indexRecords(records), id, placement, order);
}

/**
 * Pre-indexed hierarchy evidence for repeated move and placement checks against the same
 * records without re-indexing on each call.
 */
export interface MoveIndex {
  validateMove(ids: readonly ResourceId[], target: ResourceId | null): MoveRefusal | undefined;
  validatePlacement(
    id: ResourceId,
    placement: Placement,
    order: readonly ResourceId[],
  ): MoveRefusal | undefined;
}

/** Builds a reusable `MoveIndex` over `records`. */
export function createMoveIndex(records: readonly ResourceRecord<unknown>[]): MoveIndex {
  const byId = indexRecords(records);
  return {
    validateMove(ids, target) {
      return validateMoveIndexed(byId, ids, target);
    },
    validatePlacement(id, placement, order) {
      return validatePlacementIndexed(byId, id, placement, order);
    },
  };
}
