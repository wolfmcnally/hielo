import type { ResourceId, ResourceRecord } from '@wolfmcnally/hielo-core';

interface LeafRange {
  start: number;
  end: number;
  enabled: boolean;
}

// Each subtree occupies one contiguous range in depth-first leaf order. Store one
// range per item rather than copying descendant IDs into every ancestor.
export function indexTreeChecks<T>(
  records: readonly ResourceRecord<T>[],
  isEnabled: (record: ResourceRecord<T>) => boolean,
) {
  const children = new Map<ResourceId | undefined, ResourceRecord<T>[]>();
  for (const record of records) {
    const siblings = children.get(record.parentId);
    if (siblings === undefined) children.set(record.parentId, [record]);
    else siblings.push(record);
  }

  const leaves: ResourceId[] = [];
  const ranges = new Map<ResourceId, LeafRange>();
  const stack = (children.get(undefined) ?? []).map((record) => ({ record, leaving: false }));
  stack.reverse();
  while (stack.length > 0) {
    const { record, leaving } = stack.pop()!;
    if (leaving) {
      ranges.get(record.id)!.end = leaves.length;
      continue;
    }
    if (ranges.has(record.id)) continue;
    const enabled = isEnabled(record);
    const start = leaves.length;
    const descendants = children.get(record.id);
    if (descendants !== undefined) {
      stack.push({ record, leaving: true });
      for (let i = descendants.length - 1; i >= 0; i -= 1) {
        stack.push({ record: descendants[i]!, leaving: false });
      }
    } else if (enabled && record.hasChildren !== true) {
      leaves.push(record.id);
    }
    ranges.set(record.id, { start, end: leaves.length, enabled });
  }
  return { leaves, ranges };
}

export function treeChecks(
  { leaves, ranges }: ReturnType<typeof indexTreeChecks>,
  checked: ReadonlySet<ResourceId>,
) {
  const accepted = new Set<ResourceId>();
  const prefix = [0];
  for (const id of leaves) {
    if (checked.has(id)) accepted.add(id);
    prefix.push(accepted.size);
  }

  function state(id: ResourceId): boolean | 'mixed' | undefined {
    const range = ranges.get(id);
    if (range === undefined || !range.enabled || range.start === range.end) return undefined;
    const count = prefix[range.end]! - prefix[range.start]!;
    return count === 0 ? false : count === range.end - range.start ? true : 'mixed';
  }

  function toggle(id: ResourceId): ReadonlySet<ResourceId> | undefined {
    const current = state(id);
    if (current === undefined) return undefined;
    const { start, end } = ranges.get(id)!;
    const next = new Set(accepted);
    for (let i = start; i < end; i += 1) {
      const leaf = leaves[i]!;
      if (current === true) next.delete(leaf);
      else next.add(leaf);
    }
    return next;
  }

  return { state, toggle };
}
