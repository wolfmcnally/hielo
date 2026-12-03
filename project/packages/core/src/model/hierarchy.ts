import type { ResourceId, ResourceRecord } from './resource.js';

/** One broken identity or hierarchy invariant. */
export type HierarchyViolation =
  | { readonly kind: 'invalid-record'; readonly index: number }
  | { readonly kind: 'duplicate-id'; readonly id: ResourceId; readonly count: number }
  | { readonly kind: 'missing-parent'; readonly id: ResourceId; readonly parentId: ResourceId }
  | { readonly kind: 'cycle'; readonly ids: readonly ResourceId[] }
  | { readonly kind: 'children-contradiction'; readonly id: ResourceId };

const KIND_ORDER: readonly HierarchyViolation['kind'][] = [
  'invalid-record',
  'duplicate-id',
  'missing-parent',
  'cycle',
  'children-contradiction',
];

function compareIds(a: ResourceId, b: ResourceId): number {
  return a < b ? -1 : a > b ? 1 : 0;
}

function sortKey(violation: HierarchyViolation): readonly (string | number)[] {
  switch (violation.kind) {
    case 'invalid-record':
      return [violation.index];
    case 'missing-parent':
      return [violation.id, violation.parentId];
    case 'cycle':
      return violation.ids;
    default:
      return [violation.id];
  }
}

function compareKeys(a: readonly (string | number)[], b: readonly (string | number)[]): number {
  for (let i = 0; i < Math.min(a.length, b.length); i += 1) {
    const x = a[i]!;
    const y = b[i]!;
    if (x !== y) {
      return x < y ? -1 : 1;
    }
  }
  return a.length - b.length;
}

// The runtime boundary: typed callers always pass records, but deserialized or untyped input
// may not. Anything else is reported by position and takes no part in the other checks.
function isRecord(value: unknown): value is ResourceRecord<unknown> {
  if (typeof value !== 'object' || value === null) {
    return false;
  }
  const { id, parentId, hasChildren } = value as Record<string, unknown>;
  return (
    typeof id === 'string' &&
    (parentId === undefined || typeof parentId === 'string') &&
    (hasChildren === undefined || typeof hasChildren === 'boolean')
  );
}

/**
 * Every violation in a set of records, independent of their order: identities that occur more
 * than once, parents that are absent, parent chains that loop, and records that say
 * `hasChildren: false` while children of theirs are present. A record whose `hasChildren` is
 * unknown or `true` with no loaded children is valid.
 *
 * Every occurrence of a duplicated identity takes part in the other checks, so a duplicate
 * cannot hide a missing parent or a loop. Each duplicate is reported once with its count, each
 * missing parent once per occurrence, each loop once with its members sorted. An entry that is
 * not a resource record (an object with a string `id`, an optional string `parentId` and an
 * optional boolean `hasChildren`) is reported as `invalid-record` by its position; the function
 * never throws. Violations are sorted by kind, then by their identities.
 */
export function validateHierarchy(
  records: Iterable<ResourceRecord<unknown>>,
): HierarchyViolation[] {
  const violations: HierarchyViolation[] = [];
  const all: ResourceRecord<unknown>[] = [];
  let index = 0;
  for (const entry of records as Iterable<unknown>) {
    if (isRecord(entry)) {
      all.push(entry);
    } else {
      violations.push({ kind: 'invalid-record', index });
    }
    index += 1;
  }

  const counts = new Map<ResourceId, number>();
  let hasDuplicates = false;
  for (const record of all) {
    const count = (counts.get(record.id) ?? 0) + 1;
    counts.set(record.id, count);
    if (count > 1) {
      hasDuplicates = true;
    }
  }
  if (hasDuplicates) {
    for (const [id, count] of counts) {
      if (count > 1) {
        violations.push({ kind: 'duplicate-id', id, count });
      }
    }
  }

  const withChildren = new Set<ResourceId>();
  const parentOf = hasDuplicates ? undefined : new Map<ResourceId, ResourceId>();
  const parents = hasDuplicates ? new Map<ResourceId, Set<ResourceId>>() : undefined;
  if (parents !== undefined) {
    for (const id of counts.keys()) {
      parents.set(id, new Set());
    }
  }
  for (const record of all) {
    if (record.parentId === undefined) {
      continue;
    }
    if (counts.has(record.parentId)) {
      if (parentOf !== undefined) {
        parentOf.set(record.id, record.parentId);
      } else {
        parents!.get(record.id)?.add(record.parentId);
      }
      withChildren.add(record.parentId);
    } else {
      violations.push({ kind: 'missing-parent', id: record.id, parentId: record.parentId });
    }
  }
  for (const record of all) {
    if (record.hasChildren === false && withChildren.has(record.id)) {
      withChildren.delete(record.id);
      violations.push({ kind: 'children-contradiction', id: record.id });
    }
  }
  const foundCycles = parentOf !== undefined ? functionalLoops(parentOf) : loops(parents!);
  for (const ids of foundCycles) {
    violations.push({ kind: 'cycle', ids });
  }

  return violations.sort(
    (a, b) =>
      KIND_ORDER.indexOf(a.kind) - KIND_ORDER.indexOf(b.kind) ||
      compareKeys(sortKey(a), sortKey(b)),
  );
}

// Cycle detection when every id appears once (functional graph: out-degree <= 1).
// Every non-trivial SCC is a disjoint simple cycle; iterative so deep chains never overflow.
function functionalLoops(parentOf: ReadonlyMap<ResourceId, ResourceId>): ResourceId[][] {
  const state = new Map<ResourceId, 1 | 2>();
  const found: ResourceId[][] = [];
  for (const start of parentOf.keys()) {
    if (state.has(start)) {
      continue;
    }
    const path: ResourceId[] = [];
    let current: ResourceId | undefined = start;
    while (current !== undefined && !state.has(current)) {
      state.set(current, 1);
      path.push(current);
      current = parentOf.get(current);
    }
    if (current !== undefined && state.get(current) === 1) {
      const cycleStart = path.indexOf(current);
      found.push(path.slice(cycleStart).sort(compareIds));
    }
    for (const id of path) {
      state.set(id, 2);
    }
  }
  return found;
}

// Strongly connected sets of the parent graph that contain a loop (Tarjan's algorithm,
// iterative so deep hierarchies cannot overflow the stack). Each set's ids are sorted.
function loops(parents: ReadonlyMap<ResourceId, ReadonlySet<ResourceId>>): ResourceId[][] {
  const index = new Map<ResourceId, number>();
  const lowLink = new Map<ResourceId, number>();
  const stack: ResourceId[] = [];
  const onStack = new Set<ResourceId>();
  const found: ResourceId[][] = [];
  let next = 0;

  for (const root of parents.keys()) {
    if (index.has(root)) {
      continue;
    }
    const work: { id: ResourceId; edges: Iterator<ResourceId> }[] = [];
    const enter = (id: ResourceId) => {
      index.set(id, next);
      lowLink.set(id, next);
      next += 1;
      stack.push(id);
      onStack.add(id);
      work.push({ id, edges: (parents.get(id) ?? new Set<ResourceId>()).values() });
    };
    enter(root);
    while (work.length > 0) {
      const frame = work[work.length - 1]!;
      const edge = frame.edges.next();
      if (!edge.done) {
        const target = edge.value;
        if (!index.has(target)) {
          enter(target);
        } else if (onStack.has(target)) {
          lowLink.set(frame.id, Math.min(lowLink.get(frame.id)!, index.get(target)!));
        }
        continue;
      }
      work.pop();
      const parent = work[work.length - 1];
      if (parent !== undefined) {
        lowLink.set(parent.id, Math.min(lowLink.get(parent.id)!, lowLink.get(frame.id)!));
      }
      if (lowLink.get(frame.id) === index.get(frame.id)) {
        const members: ResourceId[] = [];
        let member: ResourceId | undefined;
        do {
          member = stack.pop();
          if (member === undefined) {
            break;
          }
          onStack.delete(member);
          members.push(member);
        } while (member !== frame.id);
        if (members.length > 1 || parents.get(frame.id)?.has(frame.id)) {
          found.push(members.sort(compareIds));
        }
      }
    }
  }
  return found;
}
