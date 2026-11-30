import type { ResourceId, ResourceRecord } from '../model/resource.js';
import { deselectIds, selectIds } from './selection.js';
import type { SelectionContext, SelectionState } from './selection.js';

/** Classification key and resource IDs occupy separate domains, even when their text matches. */
export interface ClassifiedPageGroup<Key extends string> {
  readonly key: Key;
  readonly memberIds: readonly ResourceId[];
  readonly eligibleIds: readonly ResourceId[];
}

/**
 * Classifies the accepted logical page after filtering, sorting and paging. The caller supplies
 * eligibility for each record in that snapshot. The first occurrence of a resource ID defines
 * its membership. Groups appear in first-occurrence order, including groups with no eligible
 * members. Display membership includes ineligible records. This says nothing about unloaded or
 * off-page members.
 */
export function classifyPageGroups<T, Key extends string>(
  page: readonly ResourceRecord<T>[],
  classify: (record: ResourceRecord<T>) => Key,
  isEligible: (record: ResourceRecord<T>) => boolean,
): readonly ClassifiedPageGroup<Key>[] {
  const groups = new Map<Key, { memberIds: ResourceId[]; eligibleIds: ResourceId[] }>();
  const seen = new Set<ResourceId>();
  for (const record of page) {
    if (seen.has(record.id)) {
      continue;
    }
    seen.add(record.id);
    const key = classify(record);
    let group = groups.get(key);
    if (group === undefined) {
      group = { memberIds: [], eligibleIds: [] };
      groups.set(key, group);
    }
    group.memberIds.push(record.id);
    if (isEligible(record)) {
      group.eligibleIds.push(record.id);
    }
  }
  return [...groups].map(([key, group]) => ({ key, ...group }));
}

export interface ClassifiedPageSelection {
  readonly eligibleCount: number;
  readonly selectedCount: number;
  readonly checked: boolean;
  readonly indeterminate: boolean;
  readonly disabled: boolean;
}

function summarizeScope(
  state: SelectionState,
  eligibleIds: readonly ResourceId[],
  context: SelectionContext<unknown>,
): ClassifiedPageSelection {
  let selectedCount = 0;
  for (const id of eligibleIds) {
    if (state.selected.has(id)) {
      selectedCount++;
    }
  }
  const eligibleCount = eligibleIds.length;
  return {
    eligibleCount,
    selectedCount,
    checked: eligibleCount > 0 && selectedCount === eligibleCount,
    indeterminate: selectedCount > 0 && selectedCount < eligibleCount,
    disabled: eligibleCount === 0 || context.policy.mode !== 'multiple',
  };
}

function eligibleScope(
  group: ClassifiedPageGroup<string>,
  context: SelectionContext<unknown>,
): readonly ResourceId[] {
  return context.isDisabled === undefined
    ? group.eligibleIds
    : group.eligibleIds.filter((id) => context.isDisabled?.(id) !== true);
}

export function summarizeClassifiedPageGroup(
  state: SelectionState,
  group: ClassifiedPageGroup<string>,
  context: SelectionContext<unknown>,
): ClassifiedPageSelection {
  return summarizeScope(state, eligibleScope(group, context), context);
}

/**
 * Applies the group from the current accepted page at activation time, rechecking disabled IDs.
 * The scope cannot extend through hierarchy cascade or select-all policy.
 */
export function toggleClassifiedPageGroup(
  state: SelectionState,
  group: ClassifiedPageGroup<string>,
  context: SelectionContext<unknown>,
): SelectionState {
  const eligibleIds = eligibleScope(group, context);
  const selection = summarizeScope(state, eligibleIds, context);
  if (selection.disabled) {
    return state;
  }
  return selection.checked
    ? deselectIds(state, eligibleIds, context)
    : selectIds(state, eligibleIds, context);
}
