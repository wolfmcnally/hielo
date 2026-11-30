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

const DIGIT = /^[0-9]$/u;

// Compares two strings by Unicode code point, except that runs of ASCII digits compare by
// numeric value (leading zeros ignored). Character by character, so a digit run is compared as
// a number only against another digit run; anywhere else a digit is just its code point.
function compareNatural(a: string, b: string): number {
  const x = Array.from(a);
  const y = Array.from(b);
  let i = 0;
  let j = 0;
  while (i < x.length && j < y.length) {
    if (DIGIT.test(x[i]!) && DIGIT.test(y[j]!)) {
      let iEnd = i;
      while (iEnd < x.length && DIGIT.test(x[iEnd]!)) {
        iEnd += 1;
      }
      let jEnd = j;
      while (jEnd < y.length && DIGIT.test(y[jEnd]!)) {
        jEnd += 1;
      }
      const left = x
        .slice(i, iEnd)
        .join('')
        .replace(/^0+(?=\d)/u, '');
      const right = y
        .slice(j, jEnd)
        .join('')
        .replace(/^0+(?=\d)/u, '');
      const order = left.length - right.length || compareCodePoints(left, right);
      if (order !== 0) {
        return sign(order);
      }
      i = iEnd;
      j = jEnd;
    } else {
      const order = x[i]!.codePointAt(0)! - y[j]!.codePointAt(0)!;
      if (order !== 0) {
        return sign(order);
      }
      i += 1;
      j += 1;
    }
  }
  return sign(x.length - i - (y.length - j));
}

function compareCodePoints(a: string, b: string): number {
  const x = Array.from(a);
  const y = Array.from(b);
  for (let i = 0; i < Math.min(x.length, y.length); i += 1) {
    const order = x[i]!.codePointAt(0)! - y[i]!.codePointAt(0)!;
    if (order !== 0) {
      return sign(order);
    }
  }
  return sign(x.length - y.length);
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
