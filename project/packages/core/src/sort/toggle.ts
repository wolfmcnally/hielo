import type { SortRule } from '../model/query.js';

export interface ToggleSortOptions {
  /** Add the column as a further key, or toggle it in place when it already is one. */
  readonly additive?: boolean;
}

function flipped(rule: SortRule): SortRule {
  return { columnId: rule.columnId, direction: rule.direction === 'asc' ? 'desc' : 'asc' };
}

/**
 * The sort after a header activation. A column not yet sorted sorts ascending; the primary
 * column toggles its direction. Without `additive` the result has exactly that one rule; with
 * it, a new column is appended and an existing key toggles in place. A sort is never emptied.
 */
export function toggleSort(
  rules: readonly SortRule[],
  columnId: string,
  options: ToggleSortOptions = {},
): SortRule[] {
  const index = rules.findIndex((rule) => rule.columnId === columnId);
  if (options.additive === true) {
    if (index < 0) {
      return [...rules, { columnId, direction: 'asc' }];
    }
    return rules.map((rule, at) => (at === index ? flipped(rule) : rule));
  }
  return [index === 0 ? flipped(rules[0]!) : { columnId, direction: 'asc' }];
}
