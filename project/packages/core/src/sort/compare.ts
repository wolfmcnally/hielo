import { normalizeText } from '../filter/text.js';
import type { SortRule } from '../model/query.js';

/**
 * How a column is read and ordered. A custom `compare` orders present values only: `null`,
 * `undefined`, `NaN` and invalid dates are missing for every column and always sort last.
 */
export interface SortColumn<T> {
  readonly value: (value: T) => unknown;
  readonly compare?: (a: unknown, b: unknown) => number;
}

function isMissing(value: unknown): boolean {
  return (
    value === null ||
    value === undefined ||
    (typeof value === 'number' && Number.isNaN(value)) ||
    (value instanceof Date && Number.isNaN(value.getTime()))
  );
}

// The default domain: booleans, finite or infinite numbers, valid dates and strings, ranked in
// that order. Anything else counts as missing for the default ordering.
function rank(value: unknown): number {
  if (isMissing(value)) {
    return -1;
  }
  if (typeof value === 'boolean') {
    return 0;
  }
  if (typeof value === 'number') {
    return 1;
  }
  if (value instanceof Date) {
    return 2;
  }
  return typeof value === 'string' ? 3 : -1;
}

function sign(difference: number): number {
  return difference < 0 ? -1 : difference > 0 ? 1 : 0;
}

function isAsciiDigit(codePoint: number): boolean {
  return codePoint >= 48 && codePoint <= 57;
}

// Compares two strings by Unicode code point, except that runs of ASCII digits compare by
// numeric value (leading zeros ignored). Character by character, so a digit run is compared as
// a number only against another digit run; anywhere else a digit is just its code point.
function compareNatural(a: string, b: string): number {
  let i = 0;
  let j = 0;
  while (i < a.length && j < b.length) {
    const cpA = a.codePointAt(i)!;
    const cpB = b.codePointAt(j)!;
    if (isAsciiDigit(cpA) && isAsciiDigit(cpB)) {
      let iEnd = i + 1;
      while (iEnd < a.length && isAsciiDigit(a.charCodeAt(iEnd))) {
        iEnd += 1;
      }
      let jEnd = j + 1;
      while (jEnd < b.length && isAsciiDigit(b.charCodeAt(jEnd))) {
        jEnd += 1;
      }
      let iStart = i;
      while (iStart < iEnd - 1 && a.charCodeAt(iStart) === 48) {
        iStart += 1;
      }
      let jStart = j;
      while (jStart < jEnd - 1 && b.charCodeAt(jStart) === 48) {
        jStart += 1;
      }
      const lengthOrder = iEnd - iStart - (jEnd - jStart);
      if (lengthOrder !== 0) {
        return sign(lengthOrder);
      }
      for (let k = 0; k < iEnd - iStart; k += 1) {
        const digitOrder = a.charCodeAt(iStart + k) - b.charCodeAt(jStart + k);
        if (digitOrder !== 0) {
          return sign(digitOrder);
        }
      }
      i = iEnd;
      j = jEnd;
    } else {
      if (cpA !== cpB) {
        return cpA < cpB ? -1 : 1;
      }
      i += cpA > 0xffff ? 2 : 1;
      j += cpB > 0xffff ? 2 : 1;
    }
  }
  return sign(a.length - i - (b.length - j));
}

function compareCodePoints(a: string, b: string): number {
  let i = 0;
  let j = 0;
  while (i < a.length && j < b.length) {
    const cpA = a.codePointAt(i)!;
    const cpB = b.codePointAt(j)!;
    if (cpA !== cpB) {
      return cpA < cpB ? -1 : 1;
    }
    i += cpA > 0xffff ? 2 : 1;
    j += cpB > 0xffff ? 2 : 1;
  }
  return sign(a.length - i - (b.length - j));
}

/**
 * The default ordering, total over every value: booleans, then numbers, then valid dates, then
 * strings, then missing or unsupported values (`null`, `undefined`, `NaN`, invalid dates,
 * objects), which tie with each other. Strings compare by their normalized form (accent and
 * case insensitive), by code point with ASCII digit runs compared numerically, ties broken by
 * the exact code points. No locale data is used, so the order is the same on every host for a
 * given Unicode version.
 */
export function compareValues(a: unknown, b: unknown): number {
  const rankA = rank(a);
  const rankB = rank(b);
  if (rankA === -1 || rankB === -1) {
    return rankA === rankB ? 0 : rankA === -1 ? 1 : -1;
  }
  if (rankA !== rankB) {
    return sign(rankA - rankB);
  }
  if (typeof a === 'boolean' && typeof b === 'boolean') {
    return sign(Number(a) - Number(b));
  }
  if (typeof a === 'number' && typeof b === 'number') {
    return a < b ? -1 : a > b ? 1 : 0;
  }
  if (a instanceof Date && b instanceof Date) {
    return sign(a.getTime() - b.getTime());
  }
  const x = String(a);
  const y = String(b);
  return compareNatural(normalizeText(x), normalizeText(y)) || compareCodePoints(x, y);
}

/**
 * A comparator for the sort rules in priority order. Missing values sort last in both
 * directions, for default and custom comparators alike; with the default comparator,
 * unsupported values are missing too. Rules naming a column the record does not own are
 * ignored; ties return 0, so a stable sort keeps source order.
 */
export function createComparator<T>(
  rules: readonly SortRule[],
  columns: Readonly<Record<string, SortColumn<T>>>,
): (a: T, b: T) => number {
  const active = rules.flatMap((rule) => {
    if (!Object.hasOwn(columns, rule.columnId)) {
      return [];
    }
    const column = columns[rule.columnId]!;
    return [{ column, direction: rule.direction === 'desc' ? -1 : 1 }];
  });
  return (a, b) => {
    for (const { column, direction } of active) {
      const left = column.value(a);
      const right = column.value(b);
      const leftMissing = column.compare === undefined ? rank(left) === -1 : isMissing(left);
      const rightMissing = column.compare === undefined ? rank(right) === -1 : isMissing(right);
      let order: number;
      if (leftMissing || rightMissing) {
        order = leftMissing === rightMissing ? 0 : leftMissing ? 1 : -1;
      } else {
        order = direction * sign((column.compare ?? compareValues)(left, right));
      }
      if (order !== 0) {
        return order;
      }
    }
    return 0;
  };
}

interface DefaultSortKey {
  readonly rank: number;
  readonly raw: unknown;
  readonly normalized?: string;
}

interface CustomSortKey {
  readonly missing: boolean;
  readonly raw: unknown;
}

/**
 * Internal comparator for sorting `ResourceRecord<T>` lists in one projection pass.
 * Returns `undefined` when no sort rules apply so callers can skip sorting altogether,
 * and caches per-record extracted/normalized keys lazily per accessed rule.
 */
export function createCachedRecordComparator<T>(
  rules: readonly SortRule[],
  columns: Readonly<Record<string, SortColumn<T>>>,
): ((a: { readonly value: T }, b: { readonly value: T }) => number) | undefined {
  const active = rules.flatMap((rule) => {
    if (!Object.hasOwn(columns, rule.columnId)) {
      return [];
    }
    const column = columns[rule.columnId]!;
    return [
      {
        column,
        direction: rule.direction === 'desc' ? -1 : 1,
        defaultKeys:
          column.compare === undefined
            ? new Map<{ readonly value: T }, DefaultSortKey>()
            : undefined,
        customKeys:
          column.compare !== undefined
            ? new Map<{ readonly value: T }, CustomSortKey>()
            : undefined,
      },
    ];
  });
  if (active.length === 0) {
    return undefined;
  }
  return (a, b) => {
    for (const rule of active) {
      let order: number;
      if (rule.defaultKeys !== undefined) {
        let left = rule.defaultKeys.get(a);
        if (left === undefined) {
          const raw = rule.column.value(a.value);
          const r = rank(raw);
          left =
            r === 3 ? { rank: r, raw, normalized: normalizeText(raw as string) } : { rank: r, raw };
          rule.defaultKeys.set(a, left);
        }
        let right = rule.defaultKeys.get(b);
        if (right === undefined) {
          const raw = rule.column.value(b.value);
          const r = rank(raw);
          right =
            r === 3 ? { rank: r, raw, normalized: normalizeText(raw as string) } : { rank: r, raw };
          rule.defaultKeys.set(b, right);
        }
        if (left.rank === -1 || right.rank === -1) {
          order = left.rank === right.rank ? 0 : left.rank === -1 ? 1 : -1;
        } else if (left.rank !== right.rank) {
          order = rule.direction * sign(left.rank - right.rank);
        } else if (left.rank === 0) {
          order = rule.direction * sign(Number(left.raw) - Number(right.raw));
        } else if (left.rank === 1) {
          const x = left.raw as number;
          const y = right.raw as number;
          order = rule.direction * (x < y ? -1 : x > y ? 1 : 0);
        } else if (left.rank === 2) {
          order =
            rule.direction * sign((left.raw as Date).getTime() - (right.raw as Date).getTime());
        } else {
          order =
            rule.direction *
            (compareNatural(left.normalized!, right.normalized!) ||
              compareCodePoints(left.raw as string, right.raw as string));
        }
      } else {
        const keys = rule.customKeys!;
        let left = keys.get(a);
        if (left === undefined) {
          const raw = rule.column.value(a.value);
          left = { missing: isMissing(raw), raw };
          keys.set(a, left);
        }
        let right = keys.get(b);
        if (right === undefined) {
          const raw = rule.column.value(b.value);
          right = { missing: isMissing(raw), raw };
          keys.set(b, right);
        }
        if (left.missing || right.missing) {
          order = left.missing === right.missing ? 0 : left.missing ? 1 : -1;
        } else {
          order = rule.direction * sign(rule.column.compare!(left.raw, right.raw));
        }
      }
      if (order !== 0) {
        return order;
      }
    }
    return 0;
  };
}
