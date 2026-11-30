import type { StickyPlace } from './base/contracts.js';
import type {
  CollectionPreferences,
  CollectionQuery,
  FilterAccess,
  ResourceRecord,
  SortColumn,
  SourceCapabilities,
} from '@wolfmcnally/hielo-core';
import type { Snippet } from 'svelte';

import type { Formatters } from '../locale/format.js';
import type { HieloMessages } from '../locale/messages.js';
import type { CollectionRow } from '../state/collection.svelte.js';
import { clampToBounds, widthBounds } from './base/contracts.js';

/** Inline editing of a column. `submit` owns persistence and updates the canonical record. */
export interface ColumnEdit<T> {
  readonly input?: 'text' | 'number';
  /** A message when the entered value is invalid, `undefined` when it is acceptable. */
  readonly validate?: (value: string, record: ResourceRecord<T>) => string | undefined;
  /** Saves the value; reject with an `Error` whose message is shown to the user. */
  readonly submit: (record: ResourceRecord<T>, value: string) => Promise<void>;
}

/** A typed column of a `ResourceTable`. */
export interface TableColumn<T> {
  /** Stable id, used in queries, preferences and focus. */
  readonly id: string;
  readonly header: string;
  /** The value sorted, filtered on and shown by default. */
  readonly value: (value: T) => unknown;
  /** Display text; defaults to the value as a string. */
  readonly text?: ((value: T) => string) | undefined;
  readonly cell?: Snippet<[CollectionRow<T>]> | undefined;
  /** Custom header content inside the sort button or header cell. */
  readonly headerCell?: Snippet<[]> | undefined;
  readonly compare?: SortColumn<T>['compare'] | undefined;
  readonly sortable?: boolean | undefined;
  /** Included in free-text search; text-valued columns are searchable by default. */
  readonly searchable?: boolean | undefined;
  readonly resizable?: boolean | undefined;
  readonly hideable?: boolean | undefined;
  /** This column names its rows (`<th scope="row">`); defaults to the first column. */
  readonly rowHeader?: boolean | undefined;
  readonly align?: 'start' | 'end' | undefined;
  readonly width?: number | undefined;
  readonly minWidth?: number | undefined;
  readonly maxWidth?: number | undefined;
  readonly edit?: ColumnEdit<T> | undefined;
  /** The id of the `ColumnGroup` whose header spans this column. */
  readonly group?: string | undefined;
}

/** A header spanning its visible columns and nested groups. */
export interface ColumnGroup {
  readonly id: string;
  readonly header: string;
  readonly parent?: string | undefined;
}

/** How many leading and trailing columns stay in place while the table scrolls sideways. */
export interface StickyColumns {
  /** Leading columns, counting the selection column when there is one. */
  readonly first?: number | undefined;
  /** Trailing columns, counting the actions column when there is one. */
  readonly last?: number | undefined;
}

/** Count only available leaves and keep at least one leaf free to scroll. */
export function stickyCounts(
  count: number,
  sticky: StickyColumns,
): NonNullable<CollectionPreferences['stickyColumns']> {
  const available = Math.max(0, count - 1);
  const limit = (value: number | undefined, max: number) =>
    Number.isSafeInteger(value) && value !== undefined ? Math.max(0, Math.min(value, max)) : 0;
  const first = limit(sticky.first, available);
  return { first, last: limit(sticky.last, available - first) };
}

/**
 * The sticky place of each of `widths.length` leaf columns, in display order, or `undefined`
 * for a scrolling one. When the counts would leave no column to scroll, `last` gives way.
 */
export function stickyOffsets(
  widths: readonly number[],
  first: number,
  last: number,
): (StickyPlace | undefined)[] {
  const count = widths.length;
  const { first: lead, last: trail } = stickyCounts(count, { first, last });
  const places: (StickyPlace | undefined)[] = widths.map(() => undefined);
  let offset = 0;
  for (let at = 0; at < lead; at += 1) {
    places[at] = { side: 'start', offset, edge: at === lead - 1 };
    offset += widths[at]!;
  }
  offset = 0;
  for (let at = count - 1; at >= count - trail; at -= 1) {
    places[at] = { side: 'end', offset, edge: at === count - trail };
    offset += widths[at]!;
  }
  return places;
}

/**
 * `entries` with every group made contiguous at the place of its first member, members in their
 * relative order; ungrouped entries keep their places. Every column order (the table's, the
 * preferences draft's, every way of reordering it) goes through this, so they all agree.
 */
export function groupedOrder<E extends { readonly id: string }>(
  entries: readonly E[],
  groupOf: (id: string) => string | undefined,
): E[] {
  const members: Record<string, E[]> = Object.create(null);
  for (const entry of entries) {
    const group = groupOf(entry.id);
    if (group !== undefined) {
      (members[group] ??= []).push(entry);
    }
  }
  const placed: Record<string, true> = Object.create(null);
  const result: E[] = [];
  for (const entry of entries) {
    const group = groupOf(entry.id);
    if (group === undefined) {
      result.push(entry);
    } else if (placed[group] !== true) {
      placed[group] = true;
      result.push(...members[group]!);
    }
  }
  return result;
}

export type ColumnGroupHeader = {
  /** Zero-based start among visible data columns. */
  readonly start: number;
  readonly span: number;
} & ({ readonly kind: 'group'; readonly group: ColumnGroup } | { readonly kind: 'gap' });

/**
 * Groups sibling branches at their first member in preference order. Hidden columns keep
 * their place when computing order but add no header cells. Each group row covers the same
 * visible columns, including gaps where a branch ends before the final leaf row.
 */
export function projectColumnTopology<E extends { readonly id: string }>(
  entries: readonly E[],
  groups: readonly ColumnGroup[],
  groupOf: (id: string) => string | undefined,
  visible: (entry: E) => boolean = () => true,
): {
  readonly ordered: readonly E[];
  readonly leaves: readonly { readonly entry: E; readonly ancestors: readonly ColumnGroup[] }[];
  readonly groupRows: readonly (readonly ColumnGroupHeader[])[];
} {
  const byId = new Map<string, ColumnGroup>();
  for (const group of groups) {
    if (!byId.has(group.id)) byId.set(group.id, group);
  }
  const paths = new Map<string, readonly ColumnGroup[]>();
  function path(id: string | undefined): readonly ColumnGroup[] {
    if (id === undefined) return [];
    const known = paths.get(id);
    if (known !== undefined) return known;
    const ancestors: ColumnGroup[] = [];
    const seen = new Set<string>();
    let current = byId.get(id);
    while (current !== undefined) {
      // A cyclic chain makes this membership unusable. An unknown parent ends a known chain.
      if (seen.has(current.id)) {
        paths.set(id, []);
        return [];
      }
      seen.add(current.id);
      ancestors.push(current);
      current = current.parent === undefined ? undefined : byId.get(current.parent);
    }
    ancestors.reverse();
    paths.set(id, ancestors);
    return ancestors;
  }

  type Leaf = { readonly entry: E; readonly ancestors: readonly ColumnGroup[] };
  type Branch = { items: (Leaf | Branch)[]; branches: Map<string, Branch> };
  const root: Branch = { items: [], branches: new Map() };
  for (const entry of entries) {
    const ancestors = path(groupOf(entry.id));
    let branch = root;
    for (const group of ancestors) {
      let child = branch.branches.get(group.id);
      if (child === undefined) {
        child = { items: [], branches: new Map() };
        branch.branches.set(group.id, child);
        branch.items.push(child);
      }
      branch = child;
    }
    branch.items.push({ entry, ancestors });
  }
  const ordered: E[] = [];
  const leaves: Leaf[] = [];
  function collect(branch: Branch): void {
    for (const item of branch.items) {
      if ('entry' in item) {
        ordered.push(item.entry);
        if (visible(item.entry)) leaves.push(item);
      } else {
        collect(item);
      }
    }
  }
  collect(root);

  const depth = leaves.reduce((max, leaf) => Math.max(max, leaf.ancestors.length), 0);
  const groupRows = Array.from({ length: depth }, (_, level) => {
    const row: ColumnGroupHeader[] = [];
    for (const [start, leaf] of leaves.entries()) {
      const group = leaf.ancestors[level];
      const last = row[row.length - 1];
      const lastGroup = last?.kind === 'group' ? last.group : undefined;
      if (last !== undefined && lastGroup === group) {
        row[row.length - 1] = { ...last, span: last.span + 1 };
      } else {
        row.push(
          group === undefined
            ? { kind: 'gap', start, span: 1 }
            : { kind: 'group', group, start, span: 1 },
        );
      }
    }
    return row;
  });
  return { ordered, leaves, groupRows };
}

/**
 * `entries` (in canonical grouped order) with `id` moved one step up (`-1`) or down (`1`),
 * keeping every group together: a grouped column moves only among its own group, and any
 * other column passes a whole group in one step. A string says why the move goes nowhere.
 */
export function stepColumn<E extends { readonly id: string }>(
  entries: readonly E[],
  id: string,
  step: -1 | 1,
  groupOf: (id: string) => string | undefined,
  reasons: HieloMessages['preferences'],
): E[] | string {
  const at = entries.findIndex((entry) => entry.id === id);
  const neighbour = entries[at + step];
  if (at < 0 || neighbour === undefined) {
    return step === -1 ? reasons.alreadyFirst : reasons.alreadyLast;
  }
  const group = groupOf(id);
  if (group !== undefined) {
    if (groupOf(neighbour.id) !== group) {
      return reasons.staysWithGroup;
    }
    const next = [...entries];
    [next[at], next[at + step]] = [neighbour, entries[at]!];
    return next;
  }
  const passed = groupOf(neighbour.id);
  const rest = entries.filter((entry) => entry.id !== id);
  let to = rest.indexOf(neighbour);
  if (passed !== undefined) {
    // The far edge of the group being passed.
    const members = rest
      .map((entry, index) => (groupOf(entry.id) === passed ? index : -1))
      .filter((index) => index >= 0);
    to = step === -1 ? members[0]! : members[members.length - 1]!;
  }
  rest.splice(step === -1 ? to : to + 1, 0, entries[at]!);
  return rest;
}

/**
 * `entries` with `id` placed before or after `target`, by the same rule as `stepColumn`: a
 * grouped column only beside another member of its group; any other column beside a whole
 * group (before its first member or after its last) when `target` is grouped.
 */
export function placeColumn<E extends { readonly id: string }>(
  entries: readonly E[],
  id: string,
  target: string,
  zone: 'before' | 'after',
  groupOf: (id: string) => string | undefined,
  reasons: HieloMessages['preferences'],
): E[] | string {
  const moving = entries.find((entry) => entry.id === id);
  if (moving === undefined || target === id) {
    return reasons.alreadyHere;
  }
  const group = groupOf(id);
  const targetGroup = groupOf(target);
  if (group !== undefined && targetGroup !== group) {
    return reasons.staysWithGroup;
  }
  const rest = entries.filter((entry) => entry.id !== id);
  let anchor = rest.findIndex((entry) => entry.id === target);
  if (anchor < 0) {
    return reasons.unavailable;
  }
  if (group === undefined && targetGroup !== undefined) {
    const members = rest
      .map((entry, index) => (groupOf(entry.id) === targetGroup ? index : -1))
      .filter((index) => index >= 0);
    anchor = zone === 'before' ? members[0]! : members[members.length - 1]!;
  }
  rest.splice(zone === 'before' ? anchor : anchor + 1, 0, moving);
  return rest.every((entry, index) => entry.id === entries[index]!.id) ? reasons.alreadyHere : rest;
}

export const DEFAULT_PAGE_SIZE = 20;

/**
 * The display text of a column's value for a record: its own `text`, or the value, with numbers
 * and dates formatted for the locale when `format` is given. Search reads it without one.
 */
export function cellText<T>(column: TableColumn<T>, value: T, format?: Formatters): string {
  if (column.text !== undefined) {
    return column.text(value);
  }
  const raw = column.value(value);
  if (format !== undefined) {
    return format.value(raw);
  }
  return raw === null || raw === undefined ? '' : String(raw);
}

/** The column that names rows: the first marked `rowHeader`, else the first column. */
export function rowHeaderColumn<T>(columns: readonly TableColumn<T>[]): TableColumn<T> | undefined {
  return columns.find((column) => column.rowHeader === true) ?? columns[0];
}

/**
 * The local data access a controller needs, derived from column definitions: free text searches
 * the searchable columns' display text, structured filters read values by column id, and
 * sorting uses each column's value and comparator. Pass it to `createResourceCollection` when
 * the consumer owns the controller, so the table and the controller share one definition.
 */
export function columnData<T>(columns: readonly TableColumn<T>[]): {
  readonly access: FilterAccess<T>;
  readonly columns: Readonly<Record<string, SortColumn<T>>>;
} {
  const byId = new Map(columns.map((column) => [column.id, column]));
  const searchable = (value: T) =>
    columns.flatMap((column) => {
      const included = column.searchable ?? typeof column.value(value) === 'string';
      return included ? [cellText(column, value)] : [];
    });
  const sortColumns: Record<string, SortColumn<T>> = {};
  for (const column of columns) {
    sortColumns[column.id] = {
      value: column.value,
      ...(column.compare === undefined ? {} : { compare: column.compare }),
    };
  }
  return {
    access: { searchable, property: (value, property) => byId.get(property)?.value(value) },
    columns: sortColumns,
  };
}

/** A column with its resolved width, in display order. */
export interface ArrangedColumn<T> {
  readonly column: TableColumn<T>;
  readonly width: number | undefined;
  readonly minWidth: number;
  readonly maxWidth: number;
}

function bounds<T>(column: TableColumn<T>): { minWidth: number; maxWidth: number } {
  return widthBounds(column.minWidth, column.maxWidth);
}

export function clampWidth<T>(column: TableColumn<T>, width: number): number {
  return clampToBounds(width, bounds(column));
}

/** Whether preferences may hide a column: never the row-header column or a non-hideable one. */
export function canHide<T>(column: TableColumn<T>, columns: readonly TableColumn<T>[]): boolean {
  return column.hideable !== false && column !== rowHeaderColumn(columns);
}

/**
 * The visible columns in preference order. Columns the preferences do not list follow the
 * listed ones in definition order; ids no column has are ignored. A column that cannot be
 * hidden is shown whatever the preferences say, so a table always keeps its row names.
 */
export function arrangeColumns<T>(
  columns: readonly TableColumn<T>[],
  preferences: CollectionPreferences | undefined,
  groups: readonly ColumnGroup[] = [],
): ArrangedColumn<T>[] {
  const listed = preferences?.columns ?? [];
  const byId = new Map(columns.map((column) => [column.id, column]));
  const seen = new Set<string>();
  const ordered: { column: TableColumn<T>; visible: boolean; width: number | undefined }[] = [];
  for (const entry of listed) {
    const column = byId.get(entry.id);
    if (column !== undefined && !seen.has(entry.id)) {
      seen.add(entry.id);
      ordered.push({ column, visible: entry.visible, width: entry.width ?? column.width });
    }
  }
  for (const column of columns) {
    if (!seen.has(column.id)) {
      ordered.push({ column, visible: true, width: column.width });
    }
  }
  const entries = ordered.map((entry) => ({ ...entry, id: entry.column.id }));
  const groupOf = (id: string) => byId.get(id)?.group;
  const visible = (entry: (typeof entries)[number]) =>
    entry.visible || !canHide(entry.column, columns);
  const shown = groups.some((group) => group.parent !== undefined)
    ? projectColumnTopology(entries, groups, groupOf, visible).leaves.map(({ entry }) => entry)
    : groupedOrder(entries, groupOf).filter(visible);
  return shown.map(({ column, width }) => ({
    column,
    width: width === undefined ? undefined : clampWidth(column, width),
    ...bounds(column),
  }));
}

/**
 * The initial query a set of preferences describes for a source with these capabilities: the
 * first page of the preferred page kind (offset when declared, else cursor, else none) at the
 * preferred page size, and the saved sort when the source sorts, keeping only rules for
 * sortable columns.
 */
export function queryFromPreferences<T>(
  preferences: CollectionPreferences | undefined,
  capabilities: SourceCapabilities,
  columns: readonly TableColumn<T>[] = [],
): CollectionQuery {
  const size = preferences?.pageSize ?? DEFAULT_PAGE_SIZE;
  const kind = capabilities.paging.includes('offset')
    ? 'offset'
    : capabilities.paging.includes('cursor')
      ? 'cursor'
      : undefined;
  const sortable = new Set(columns.filter((c) => c.sortable !== false).map((c) => c.id));
  const sort = capabilities.sorting
    ? (preferences?.sort ?? []).filter(
        (rule) => columns.length === 0 || sortable.has(rule.columnId),
      )
    : [];
  return {
    ...(kind === 'offset' ? { page: { kind, index: 1, size } } : {}),
    ...(kind === 'cursor' ? { page: { kind, size } } : {}),
    ...(sort.length === 0 ? {} : { sort }),
  };
}
