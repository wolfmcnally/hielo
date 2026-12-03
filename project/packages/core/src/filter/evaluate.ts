import type { FilterExpression } from './expression.js';
import { matchesTokens, normalizeText, searchTokens } from './text.js';

/** How a filter reads a record: its searchable strings and its property values. */
export interface FilterAccess<T> {
  readonly searchable: (value: T) => readonly string[];
  readonly property: (value: T, property: string) => unknown;
}

type Compare = Extract<FilterExpression, { kind: 'compare' }>;

const MISSING = Symbol('missing');
const UNSUPPORTED = Symbol('unsupported');
type Operand = string | number | boolean | typeof MISSING | typeof UNSUPPORTED;

function operand(value: unknown): Operand {
  if (value === null || value === undefined) {
    return MISSING;
  }
  if (typeof value === 'string') {
    return normalizeText(value);
  }
  if (typeof value === 'number') {
    return Number.isFinite(value) ? value : UNSUPPORTED;
  }
  if (typeof value === 'boolean') {
    return value;
  }
  return UNSUPPORTED;
}

function compare(operator: Compare['operator'], left: Operand, right: Operand): boolean {
  if (left === UNSUPPORTED || right === UNSUPPORTED) {
    return false;
  }
  if (operator === '=') {
    return left === right;
  }
  if (operator === '!=') {
    return left !== right;
  }
  if (operator === 'contains') {
    return typeof left === 'string' && typeof right === 'string' && left.includes(right);
  }
  if (left === MISSING || right === MISSING || typeof left !== typeof right) {
    return false;
  }
  switch (operator) {
    case '<':
      return left < right;
    case '<=':
      return left <= right;
    case '>':
      return left > right;
    default:
      return left >= right;
  }
}

/** Pre-normalized constant leaf operands for evaluating one filter across many records. */
export type PreparedFilter = ReadonlyMap<FilterExpression, Operand | readonly string[]>;

/** Pre-computes normalized compare operands and search tokens iteratively (internal helper). */
export function prepareFilter(expression: FilterExpression): PreparedFilter {
  const prepared = new Map<FilterExpression, Operand | readonly string[]>();
  const pending: FilterExpression[] = [expression];
  while (pending.length > 0) {
    const node = pending.pop()!;
    if (prepared.has(node)) {
      continue;
    }
    if (node.kind === 'text') {
      prepared.set(node, searchTokens(node.text));
    } else if (node.kind === 'compare') {
      prepared.set(node, operand(node.value));
    } else if (node.kind === 'not') {
      pending.push(node.operand);
    } else {
      for (const child of node.operands) {
        pending.push(child);
      }
    }
  }
  return prepared;
}

function leaf<T>(
  expression: FilterExpression,
  value: T,
  access: FilterAccess<T>,
  prepared?: PreparedFilter,
): boolean {
  if (expression.kind === 'text') {
    const tokens =
      (prepared?.get(expression) as readonly string[] | undefined) ?? searchTokens(expression.text);
    return tokens.length === 0 || matchesTokens(tokens, access.searchable(value));
  }
  const node = expression as Compare;
  const right = prepared?.has(node) ? (prepared.get(node) as Operand) : operand(node.value);
  return compare(node.operator, operand(access.property(value, node.property)), right);
}

interface Frame {
  readonly node: FilterExpression;
  next: number;
}

/**
 * Evaluates a filter against one value, without recursion, so arbitrarily deep expressions
 * work. `undefined` and `null` are missing: `= null` matches a missing property and `!= null`
 * a present one. Strings compare after `normalizeText`. Objects, arrays, `NaN` and infinite
 * numbers are unsupported, on either side, and make every comparison false. Scalars of
 * different types are unequal; ordering operators need two present values of one type;
 * `contains` applies to strings. A `text` leaf matches like the search box. `and` and `or`
 * short-circuit; an empty `and` is true and an empty `or` false.
 */
export function evaluateFilter<T>(
  expression: FilterExpression,
  value: T,
  access: FilterAccess<T>,
): boolean {
  return evaluateFilterWith(expression, value, access);
}

/** Evaluates a filter using pre-normalized constant leaf operands (internal helper). */
export function evaluateFilterWith<T>(
  expression: FilterExpression,
  value: T,
  access: FilterAccess<T>,
  prepared?: PreparedFilter,
): boolean {
  const stack: Frame[] = [{ node: expression, next: 0 }];
  let result = false;
  let returning = false;
  while (stack.length > 0) {
    const frame = stack[stack.length - 1]!;
    const { node } = frame;
    if (node.kind === 'text' || node.kind === 'compare') {
      result = leaf(node, value, access, prepared);
      returning = true;
      stack.pop();
      continue;
    }
    if (node.kind === 'not') {
      if (returning) {
        result = !result;
        stack.pop();
      } else {
        returning = false;
        stack.push({ node: node.operand, next: 0 });
      }
      continue;
    }
    // and / or: decide from the last child's result, or descend into the next child.
    if (returning && frame.next > 0) {
      const decided = node.kind === 'and' ? !result : result;
      if (decided) {
        stack.pop();
        continue;
      }
    }
    if (frame.next >= node.operands.length) {
      result = node.kind === 'and';
      returning = true;
      stack.pop();
      continue;
    }
    const child = node.operands[frame.next]!;
    frame.next += 1;
    returning = false;
    stack.push({ node: child, next: 0 });
  }
  return result;
}

/**
 * Structural equality of two filters, independent of object member order and without
 * recursion; operand order counts. Values compare with `Object.is`, so a filter is equal to
 * itself even when it holds `NaN`.
 */
export function filterEquals(
  a: FilterExpression | undefined,
  b: FilterExpression | undefined,
): boolean {
  if (a === b) {
    return true;
  }
  if (a === undefined || b === undefined) {
    return false;
  }
  const pairs: [FilterExpression, FilterExpression][] = [[a, b]];
  while (pairs.length > 0) {
    const [x, y] = pairs.pop()!;
    if (x.kind !== y.kind) {
      return false;
    }
    switch (x.kind) {
      case 'and':
      case 'or': {
        const other = y as typeof x;
        if (x.operands.length !== other.operands.length) {
          return false;
        }
        x.operands.forEach((item, index) => pairs.push([item, other.operands[index]!]));
        break;
      }
      case 'not':
        pairs.push([x.operand, (y as typeof x).operand]);
        break;
      case 'text':
        if (x.text !== (y as typeof x).text) {
          return false;
        }
        break;
      case 'compare': {
        const other = y as typeof x;
        if (
          x.property !== other.property ||
          x.operator !== other.operator ||
          !Object.is(x.value, other.value)
        ) {
          return false;
        }
        break;
      }
    }
  }
  return true;
}
