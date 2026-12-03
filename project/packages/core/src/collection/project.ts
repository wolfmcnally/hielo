import type { FilterAccess } from '../filter/evaluate.js';
import { evaluateFilterWith, prepareFilter } from '../filter/evaluate.js';
import { matchesTokens, searchTokens } from '../filter/text.js';
import type { HierarchyViolation } from '../model/hierarchy.js';
import { validateHierarchy } from '../model/hierarchy.js';
import type { CollectionQuery } from '../model/query.js';
import type { ResourceId, ResourceRecord } from '../model/resource.js';
import type { SortColumn } from '../sort/compare.js';
import { createCachedRecordComparator } from '../sort/compare.js';

/** Everything a local projection needs. `expanded` is the user's expansion; it is only read. */
export interface ProjectionInput<T> {
  readonly records: readonly ResourceRecord<T>[];
  readonly query: CollectionQuery;
  readonly expanded: ReadonlySet<ResourceId>;
  readonly access: FilterAccess<T>;
  readonly columns: Readonly<Record<string, SortColumn<T>>>;
}

/** One displayed row. A context row is shown only because a descendant matches. */
export interface ProjectedRow<T> {
  readonly record: ResourceRecord<T>;
  readonly depth: number;
  readonly context: boolean;
  /** The row has children it can show: loaded children for local data, or loadable ones. */
  readonly expandable: boolean;
  /** The row is shown open: in the user's expansion, or revealed by a search. */
  readonly expanded: boolean;
}

export interface Projection<T> {
  readonly rows: readonly ProjectedRow<T>[];
  /** Root rows after filtering, across all pages. */
  readonly rootCount: number;
  /** Matching resources at every depth, excluding context rows. */
  readonly matchingCount: number;
  /** Every matching id at every depth in display order, whatever the page or expansion. */
  readonly matchingIds: readonly ResourceId[];
  readonly pageCount: number;
  /** The one-based page shown, clamped to the pages that exist. */
  readonly pageIndex: number;
}

/** Local records that break an identity or hierarchy invariant cannot be projected. */
export class InvalidCollectionError extends Error {
  readonly violations: readonly HierarchyViolation[];
  constructor(violations: readonly HierarchyViolation[]) {
    super(`invalid collection: ${violations.map((violation) => violation.kind).join(', ')}`);
    this.name = 'InvalidCollectionError';
    this.violations = violations;
  }
}

function integer(value: number, name: string, minimum: number): number {
  if (!Number.isInteger(value) || value < minimum) {
    throw new RangeError(`invalid page ${name}: ${value}`);
  }
  return value;
}

/**
 * Projects local records into the rows a view shows, in the order of brief section 8: validate
 * identities and hierarchy, filter with ancestor context, stable sort within each sibling
 * group, page the root rows, then flatten expanded branches. Free text and the filter
 * expression combine with AND. While either is active, every branch leading to a match is
 * shown expanded, whatever the user's expansion, which this function never changes.
 *
 * Throws `InvalidCollectionError` when `validateHierarchy` reports anything: local data is
 * complete, so a missing parent is an error. Local collections page by offset; a cursor page,
 * a non-integer index or a size below 1 throws `RangeError`. An integer index is clamped to
 * the pages that exist; an empty collection has one empty page.
 */
export function projectCollection<T>(input: ProjectionInput<T>): Projection<T> {
  const { records, query, expanded, access, columns } = input;
  const violations = validateHierarchy(records);
  if (violations.length > 0) {
    throw new InvalidCollectionError(violations);
  }
  const page = query.page;
  if (page !== undefined && page.kind !== 'offset') {
    throw new RangeError('local collections page by offset');
  }

  const children = new Map<ResourceId | undefined, ResourceRecord<T>[]>();
  for (const record of records) {
    const siblings = children.get(record.parentId) ?? [];
    siblings.push(record);
    children.set(record.parentId, siblings);
  }

  const tokens = searchTokens(query.text ?? '');
  const filtering = tokens.length > 0 || query.filter !== undefined;
  const preparedFilter = query.filter === undefined ? undefined : prepareFilter(query.filter);
  const matches = (record: ResourceRecord<T>) =>
    (tokens.length === 0 || matchesTokens(tokens, access.searchable(record.value))) &&
    (query.filter === undefined ||
      evaluateFilterWith(query.filter, record.value, access, preparedFilter));
  const compareRecords = createCachedRecordComparator(query.sort ?? [], columns);

  // Post-order without recursion: a record is kept when it matches or a kept child leads to a
  // match; each kept record's kept children are sorted once.
  const own = new Map<ResourceId, boolean>();
  const kept = new Map<ResourceId, ResourceRecord<T>[]>();
  const order: ResourceRecord<T>[] = [];
  const pending = [...(children.get(undefined) ?? [])];
  while (pending.length > 0) {
    const record = pending.pop()!;
    order.push(record);
    for (const child of children.get(record.id) ?? []) {
      pending.push(child);
    }
  }
  for (let i = order.length - 1; i >= 0; i -= 1) {
    const record = order[i]!;
    own.set(record.id, !filtering || matches(record));
    const keptChildren = (children.get(record.id) ?? []).filter((child) => kept.has(child.id));
    if (own.get(record.id) === true || keptChildren.length > 0) {
      if (compareRecords !== undefined && keptChildren.length > 1) {
        keptChildren.sort(compareRecords);
      }
      kept.set(record.id, keptChildren);
    }
  }
  const roots = (children.get(undefined) ?? []).filter((record) => kept.has(record.id));
  if (compareRecords !== undefined && roots.length > 1) {
    roots.sort(compareRecords);
  }

  const size = page === undefined ? Math.max(roots.length, 1) : integer(page.size, 'size', 1);
  const pageCount = Math.max(1, Math.ceil(roots.length / size));
  const requested = page === undefined ? 1 : integer(page.index, 'index', -Infinity);
  const pageIndex = Math.min(Math.max(requested, 1), pageCount);
  const pageRoots = new Set(roots.slice((pageIndex - 1) * size, pageIndex * size));

  const rows: ProjectedRow<T>[] = [];
  const matchingIds: ResourceId[] = [];
  const stack = [...roots]
    .reverse()
    .map((record) => ({ record, depth: 0, shown: pageRoots.has(record) }));
  while (stack.length > 0) {
    const { record, depth, shown } = stack.pop()!;
    const isMatch = own.get(record.id) === true;
    if (isMatch) {
      matchingIds.push(record.id);
    }
    const keptChildren = kept.get(record.id) ?? [];
    // Without a search, the children are every child record; with one, the kept children,
    // which are always shown open (ADR-002).
    const expandable = keptChildren.length > 0;
    const isOpen = expandable && (filtering || expanded.has(record.id));
    if (shown) {
      rows.push({ record, depth, context: !isMatch, expandable, expanded: isOpen });
    }
    const open = shown && isOpen;
    for (let i = keptChildren.length - 1; i >= 0; i -= 1) {
      stack.push({ record: keptChildren[i]!, depth: depth + 1, shown: open });
    }
  }
  return {
    rows,
    rootCount: roots.length,
    matchingCount: matchingIds.length,
    matchingIds,
    pageCount,
    pageIndex,
  };
}
