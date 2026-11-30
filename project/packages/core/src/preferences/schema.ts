import type { SortRule } from '../model/query.js';

/**
 * Version 1 of a collection's saved preferences, serialized as plain JSON:
 * `{ "version": 1, "pageSize"?: positive integer, "density"?: "comfortable" | "compact",
 *    "wrapLines"?: boolean, "stripedRows"?: boolean,
 *    "stickyColumns"?: { "first": nonnegative integer, "last": nonnegative integer },
 *    "columns"?: [{ "id": string, "visible": boolean, "width"?: positive integer }],
 *    "sort"?: [{ "columnId": string, "direction": "asc" | "desc" }] }`.
 * Column order is the array order, and hidden columns keep their place. This is the first
 * version; no migration code exists until the project is released (hard rule 2).
 */
export interface CollectionPreferences {
  readonly version: 1;
  readonly pageSize?: number;
  readonly density?: 'comfortable' | 'compact';
  /** Whether the view wraps its built-in text. When absent, wrapping is on. */
  readonly wrapLines?: boolean;
  /** Whether the table shades alternating resource rows. When absent, striping is off. */
  readonly stripedRows?: boolean;
  /** Visible leaf counts from the leading and trailing edges, including structural columns. */
  readonly stickyColumns?: { readonly first: number; readonly last: number };
  readonly columns?: readonly ColumnPreference[];
  readonly sort?: readonly SortRule[];
}

export interface ColumnPreference {
  readonly id: string;
  readonly visible: boolean;
  readonly width?: number;
}

export type PreferencesResult =
  | { readonly ok: true; readonly value: CollectionPreferences }
  | { readonly ok: false; readonly errors: readonly string[] };

function isObject(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

function positiveInteger(value: unknown): value is number {
  return typeof value === 'number' && Number.isInteger(value) && value > 0;
}

// Describes a rejected value without serializing it, so any JavaScript value is safe to report.
function describe(value: unknown): string {
  if (typeof value === 'string') {
    return JSON.stringify(value);
  }
  if (typeof value === 'number' || typeof value === 'boolean' || value === null) {
    return String(value);
  }
  return typeof value;
}

// Reads every index of an array, so a sparse array's holes are reported, not skipped.
function entries(input: readonly unknown[]): unknown[] {
  return Array.from({ length: input.length }, (_, index) => input[index]);
}

function column(input: unknown, path: string, errors: string[]): ColumnPreference | undefined {
  if (!isObject(input)) {
    errors.push(`${path}: not an object`);
    return undefined;
  }
  const before = errors.length;
  if (typeof input.id !== 'string' || input.id.length === 0) {
    errors.push(`${path}.id: not a nonempty string`);
  }
  if (typeof input.visible !== 'boolean') {
    errors.push(`${path}.visible: not a boolean`);
  }
  if (input.width !== undefined && !positiveInteger(input.width)) {
    errors.push(`${path}.width: not a positive integer`);
  }
  if (errors.length > before) {
    return undefined;
  }
  return {
    id: input.id as string,
    visible: input.visible as boolean,
    ...(input.width === undefined ? {} : { width: input.width as number }),
  };
}

function stickyColumnCounts(
  input: unknown,
  errors: string[],
): CollectionPreferences['stickyColumns'] {
  if (!isObject(input)) {
    errors.push('stickyColumns: not an object');
    return undefined;
  }

  const { first, last } = input;
  const validCount = (value: unknown): value is number =>
    typeof value === 'number' && Number.isSafeInteger(value) && value >= 0;
  if (!validCount(first)) errors.push('stickyColumns.first: not a nonnegative safe integer');
  if (!validCount(last)) errors.push('stickyColumns.last: not a nonnegative safe integer');
  return validCount(first) && validCount(last) ? { first, last } : undefined;
}

function sortRule(input: unknown, path: string, errors: string[]): SortRule | undefined {
  if (!isObject(input)) {
    errors.push(`${path}: not an object`);
    return undefined;
  }
  const before = errors.length;
  if (typeof input.columnId !== 'string' || input.columnId.length === 0) {
    errors.push(`${path}.columnId: not a nonempty string`);
  }
  if (input.direction !== 'asc' && input.direction !== 'desc') {
    errors.push(`${path}.direction: not asc or desc`);
  }
  return errors.length > before
    ? undefined
    : { columnId: input.columnId as string, direction: input.direction as 'asc' | 'desc' };
}

/**
 * Validates untrusted saved preferences, such as parsed JSON from storage. Every field is
 * checked independently and every problem is reported with its path, including holes in a
 * sparse array; unknown fields are dropped; a version other than 1 is refused on its own.
 * Any JavaScript value is accepted as input and none makes the parser throw.
 */
export function parsePreferences(input: unknown): PreferencesResult {
  if (!isObject(input)) {
    return { ok: false, errors: ['preferences: not an object'] };
  }
  if (input.version !== 1) {
    return {
      ok: false,
      errors: [`version: unsupported ${describe(input.version)}`],
    };
  }
  const errors: string[] = [];
  let pageSize: number | undefined;
  let density: CollectionPreferences['density'];
  let wrapLines: boolean | undefined;
  let stripedRows: boolean | undefined;
  let columns: ColumnPreference[] | undefined;
  let sort: SortRule[] | undefined;
  if (input.pageSize !== undefined) {
    if (positiveInteger(input.pageSize)) {
      pageSize = input.pageSize;
    } else {
      errors.push('pageSize: not a positive integer');
    }
  }
  if (input.density !== undefined) {
    if (input.density === 'comfortable' || input.density === 'compact') {
      density = input.density;
    } else {
      errors.push('density: not comfortable or compact');
    }
  }
  if (input.wrapLines !== undefined) {
    if (typeof input.wrapLines === 'boolean') {
      wrapLines = input.wrapLines;
    } else {
      errors.push('wrapLines: not a boolean');
    }
  }
  if (input.stripedRows !== undefined) {
    if (typeof input.stripedRows === 'boolean') {
      stripedRows = input.stripedRows;
    } else {
      errors.push('stripedRows: not a boolean');
    }
  }
  const stickyColumns =
    input.stickyColumns === undefined ? undefined : stickyColumnCounts(input.stickyColumns, errors);
  if (input.columns !== undefined) {
    if (Array.isArray(input.columns)) {
      const seen = new Set<string>();
      columns = [];
      entries(input.columns).forEach((entry, index) => {
        const path = `columns[${index}]`;
        const id = isObject(entry) && typeof entry.id === 'string' ? entry.id : undefined;
        const duplicate = id !== undefined && id.length > 0 && seen.has(id);
        if (duplicate) {
          errors.push(`${path}.id: duplicate ${JSON.stringify(id)}`);
        } else if (id !== undefined) {
          seen.add(id);
        }
        const parsed = column(entry, path, errors);
        if (parsed !== undefined && !duplicate) {
          columns!.push(parsed);
        }
      });
    } else {
      errors.push('columns: not an array');
    }
  }
  if (input.sort !== undefined) {
    if (Array.isArray(input.sort)) {
      sort = entries(input.sort).flatMap(
        (entry, index) => sortRule(entry, `sort[${index}]`, errors) ?? [],
      );
    } else {
      errors.push('sort: not an array');
    }
  }
  if (errors.length > 0) {
    return { ok: false, errors };
  }
  return {
    ok: true,
    value: {
      version: 1,
      ...(pageSize === undefined ? {} : { pageSize }),
      ...(density === undefined ? {} : { density }),
      ...(wrapLines === undefined ? {} : { wrapLines }),
      ...(stripedRows === undefined ? {} : { stripedRows }),
      ...(stickyColumns === undefined ? {} : { stickyColumns }),
      ...(columns === undefined ? {} : { columns }),
      ...(sort === undefined ? {} : { sort }),
    },
  };
}
