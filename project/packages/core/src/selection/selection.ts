import { filterEquals } from '../filter/evaluate.js';
import type { CollectionQuery } from '../model/query.js';
import type { ResourceId, ResourceRecord } from '../model/resource.js';

/** ADR-003's four orthogonal selection policies. */
export interface SelectionPolicy {
  readonly mode: 'none' | 'single' | 'multiple';
  readonly selectAllScope: 'visible' | 'page' | 'loaded' | 'allMatching';
  readonly hierarchyPolicy: 'independent' | 'cascade';
  readonly retention: 'clearOnQueryChange' | 'retainIds';
}

/** ADR-003's defaults: selection is off until a consumer opts in. */
export const DEFAULT_SELECTION_POLICY: SelectionPolicy = {
  mode: 'none',
  selectAllScope: 'page',
  hierarchyPolicy: 'independent',
  retention: 'clearOnQueryChange',
};

export interface SelectionState {
  readonly selected: ReadonlySet<ResourceId>;
  /** The last row selected directly, the start of a range. */
  readonly anchor?: ResourceId;
}

export const EMPTY_SELECTION: SelectionState = { selected: new Set() };

/** What a selection change may consult. */
export interface SelectionContext<T> {
  readonly policy: SelectionPolicy;
  /** Every loaded record; cascade reaches loaded descendants only. */
  readonly records: readonly ResourceRecord<T>[];
  readonly isDisabled?: (id: ResourceId) => boolean;
}

function descendants<T>(records: readonly ResourceRecord<T>[], id: ResourceId): ResourceId[] {
  const children = new Map<ResourceId, ResourceId[]>();
  for (const record of records) {
    if (record.parentId !== undefined) {
      const siblings = children.get(record.parentId) ?? [];
      siblings.push(record.id);
      children.set(record.parentId, siblings);
    }
  }
  const found: ResourceId[] = [];
  const seen = new Set<ResourceId>([id]);
  const pending = [...(children.get(id) ?? [])];
  while (pending.length > 0) {
    const next = pending.pop()!;
    if (!seen.has(next)) {
      seen.add(next);
      found.push(next);
      for (const child of children.get(next) ?? []) {
        pending.push(child);
      }
    }
  }
  return found;
}

function selectable<T>(context: SelectionContext<T>, id: ResourceId): boolean {
  return context.isDisabled?.(id) !== true;
}

/** Selects one resource; refused (state unchanged) when selection is off or the row disabled. */
export function select<T>(
  state: SelectionState,
  id: ResourceId,
  context: SelectionContext<T>,
): SelectionState {
  const { policy } = context;
  if (policy.mode === 'none' || !selectable(context, id)) {
    return state;
  }
  if (policy.mode === 'single') {
    return { selected: new Set([id]), anchor: id };
  }
  const selected = new Set(state.selected).add(id);
  if (policy.hierarchyPolicy === 'cascade') {
    for (const descendant of descendants(context.records, id)) {
      if (selectable(context, descendant)) {
        selected.add(descendant);
      }
    }
  }
  return { selected, anchor: id };
}

/** Deselects one resource and, under cascade, its loaded descendants; refused when selection is off. */
export function deselect<T>(
  state: SelectionState,
  id: ResourceId,
  context: SelectionContext<T>,
): SelectionState {
  if (context.policy.mode === 'none') {
    return state;
  }
  const selected = new Set(state.selected);
  selected.delete(id);
  if (context.policy.hierarchyPolicy === 'cascade') {
    for (const descendant of descendants(context.records, id)) {
      selected.delete(descendant);
    }
  }
  return { selected, ...keepAnchor(state) };
}

/** The ids each select-all scope covers, from the current projection. */
export interface SelectAllScope {
  /** The rows of the current logical page. */
  readonly page: readonly ResourceId[];
  /** Every loaded matching resource, whatever the page or expansion. */
  readonly loaded: readonly ResourceId[];
}

function keepAnchor(state: SelectionState): { anchor?: ResourceId } {
  return state.anchor === undefined ? {} : { anchor: state.anchor };
}

/**
 * Selects exactly the selectable resources of the policy's scope: `page` or `loaded` from
 * `scope`. `visible` is the rows the view shows, the current page's roots flattened with their
 * expanded, loaded descendants, which is the `page` scope (ADR-003). Cascade does not extend
 * it. `allMatching` needs a source that declares `selectAllMatching` and resolves it, which
 * nothing does yet, so it is refused. Refused (state unchanged) unless the mode is `multiple`.
 */
export function selectAll<T>(
  state: SelectionState,
  scope: SelectAllScope,
  context: SelectionContext<T>,
): SelectionState {
  if (context.policy.mode !== 'multiple') {
    return state;
  }
  const { selectAllScope } = context.policy;
  if (selectAllScope === 'allMatching') {
    return state;
  }
  const selected = new Set(state.selected);
  for (const id of scope[selectAllScope === 'visible' ? 'page' : selectAllScope]) {
    if (selectable(context, id)) {
      selected.add(id);
    }
  }
  return { selected, ...keepAnchor(state) };
}

/**
 * Adds exactly the given selectable ids, preserving every other selected id; cascade does not
 * extend it. A page-level "select all on this page" uses it so the whole page is one change.
 * Refused (state unchanged) unless the mode is `multiple`.
 */
export function selectIds<T>(
  state: SelectionState,
  ids: readonly ResourceId[],
  context: SelectionContext<T>,
): SelectionState {
  if (context.policy.mode !== 'multiple') {
    return state;
  }
  const selected = new Set(state.selected);
  for (const id of ids) {
    if (selectable(context, id)) {
      selected.add(id);
    }
  }
  return { selected, ...keepAnchor(state) };
}

/**
 * Removes exactly the given ids, preserving every other selected id; cascade does not extend
 * it. Refused unless the mode is `multiple`.
 */
export function deselectIds<T>(
  state: SelectionState,
  ids: readonly ResourceId[],
  context: SelectionContext<T>,
): SelectionState {
  if (context.policy.mode !== 'multiple') {
    return state;
  }
  const selected = new Set(state.selected);
  for (const id of ids) {
    selected.delete(id);
  }
  return { selected, ...keepAnchor(state) };
}

/**
 * Adds exactly the selectable rows between the anchor and `target`, inclusive, in the logical
 * display order `orderedIds`, whatever a viewport has mounted; cascade does not extend it.
 * A target outside the order is refused. Without an anchor in the order, selects `target` and
 * makes it the anchor. Refused unless the mode is `multiple`.
 */
export function selectRange<T>(
  state: SelectionState,
  target: ResourceId,
  orderedIds: readonly ResourceId[],
  context: SelectionContext<T>,
): SelectionState {
  if (context.policy.mode !== 'multiple') {
    return state;
  }
  const to = orderedIds.indexOf(target);
  if (to === -1) {
    return state;
  }
  const from = state.anchor === undefined ? -1 : orderedIds.indexOf(state.anchor);
  if (from === -1) {
    return selectable(context, target)
      ? { selected: new Set(state.selected).add(target), anchor: target }
      : state;
  }
  const selected = new Set(state.selected);
  for (const id of orderedIds.slice(Math.min(from, to), Math.max(from, to) + 1)) {
    if (selectable(context, id)) {
      selected.add(id);
    }
  }
  return { selected, ...keepAnchor(state) };
}

/**
 * Applies the retention policy to a query change. Under `clearOnQueryChange` a change of the
 * free text or a structurally different filter clears the selection; sort and page changes
 * never do. With selection off (mode `none`) nothing changes.
 */
export function retainOnQueryChange<T>(
  state: SelectionState,
  previous: CollectionQuery,
  next: CollectionQuery,
  context: SelectionContext<T>,
): SelectionState {
  if (context.policy.mode === 'none' || context.policy.retention === 'retainIds') {
    return state;
  }
  const textChanged = (previous.text ?? '') !== (next.text ?? '');
  return textChanged || !filterEquals(previous.filter, next.filter) ? EMPTY_SELECTION : state;
}
