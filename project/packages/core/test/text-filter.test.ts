import { describe, expect, it } from 'vitest';

import {
  evaluateFilter,
  filterEquals,
  matchesTokens,
  normalizeText,
  searchTokens,
} from '../src/index';
import type { FilterAccess, FilterExpression } from '../src/index';

type Row = Record<string, unknown>;
const access: FilterAccess<Row> = {
  searchable: (row) => [String(row.name ?? '')],
  property: (row, property) => row[property],
};
const compare = (
  property: string,
  operator: '=' | '!=' | '<' | '<=' | '>' | '>=' | 'contains',
  value: string | number | boolean | null,
): FilterExpression => ({ kind: 'compare', property, operator, value });

describe('text matching', () => {
  it('ignores case, accents and compatibility forms but not full case folding', () => {
    expect(normalizeText('Café ＡＢＣ')).toBe('cafe abc');
    expect(matchesTokens(searchTokens('CAFE'), ['café crème'])).toBe(true);
    expect(matchesTokens(searchTokens('strasse'), ['Straße'])).toBe(false);
  });

  it('requires every token somewhere in the searchable strings, and matches everything with none', () => {
    expect(matchesTokens(searchTokens('logs 2026'), ['logs/', '2026-11-01.log'])).toBe(true);
    expect(matchesTokens(searchTokens('logs 2027'), ['logs/', '2026-11-01.log'])).toBe(false);
    expect(matchesTokens(searchTokens('   '), [])).toBe(true);
  });
});

describe('filter evaluation', () => {
  const row: Row = { name: 'Poster', size: 10, archived: false, tags: ['a'], owner: null };

  it('treats null and undefined as missing', () => {
    expect(evaluateFilter(compare('owner', '=', null), row, access)).toBe(true);
    expect(evaluateFilter(compare('absent', '=', null), row, access)).toBe(true);
    expect(evaluateFilter(compare('size', '!=', null), row, access)).toBe(true);
    expect(evaluateFilter(compare('owner', '<', 3), row, access)).toBe(false);
  });

  it('makes every comparison false for unsupported values', () => {
    expect(evaluateFilter(compare('tags', '=', 'a'), row, access)).toBe(false);
    expect(evaluateFilter(compare('tags', '!=', 'a'), row, access)).toBe(false);
  });

  it('compares scalars of different types as unequal and never orders them', () => {
    expect(evaluateFilter(compare('size', '=', '10'), row, access)).toBe(false);
    expect(evaluateFilter(compare('size', '!=', '10'), row, access)).toBe(true);
    expect(evaluateFilter(compare('size', '>', '1'), row, access)).toBe(false);
  });

  it('normalizes strings and orders numbers', () => {
    expect(evaluateFilter(compare('name', '=', 'poster'), row, access)).toBe(true);
    expect(evaluateFilter(compare('name', 'contains', 'OST'), row, access)).toBe(true);
    expect(evaluateFilter(compare('size', '>=', 10), row, access)).toBe(true);
    expect(evaluateFilter(compare('size', '<', 10), row, access)).toBe(false);
  });

  it('requires every operand of and, and an empty and is true', () => {
    const big = compare('size', '>', 100);
    const ten = compare('size', '>=', 10);
    expect(evaluateFilter({ kind: 'and', operands: [ten, big] }, row, access)).toBe(false);
    expect(evaluateFilter({ kind: 'and', operands: [ten, ten] }, row, access)).toBe(true);
    expect(evaluateFilter({ kind: 'and', operands: [] }, row, access)).toBe(true);
  });

  it('needs one operand of or, and an empty or is false', () => {
    const big = compare('size', '>', 100);
    const ten = compare('size', '>=', 10);
    expect(evaluateFilter({ kind: 'or', operands: [big, ten] }, row, access)).toBe(true);
    expect(evaluateFilter({ kind: 'or', operands: [big, big] }, row, access)).toBe(false);
    expect(evaluateFilter({ kind: 'or', operands: [] }, row, access)).toBe(false);
  });

  it('negates with not', () => {
    expect(
      evaluateFilter({ kind: 'not', operand: compare('archived', '=', true) }, row, access),
    ).toBe(true);
    expect(
      evaluateFilter({ kind: 'not', operand: compare('archived', '=', false) }, row, access),
    ).toBe(false);
  });

  it('matches a text leaf like the search box', () => {
    expect(evaluateFilter({ kind: 'text', text: 'POST' }, row, access)).toBe(true);
    expect(evaluateFilter({ kind: 'text', text: 'post zzz' }, row, access)).toBe(false);
  });

  it('treats NaN and infinite operands as unsupported', () => {
    expect(evaluateFilter(compare('size', '!=', Number.NaN), row, access)).toBe(false);
    expect(evaluateFilter(compare('size', '<', Number.POSITIVE_INFINITY), row, access)).toBe(false);
  });

  it('evaluates and compares deeply nested expressions without exhausting the stack', () => {
    const nest = (): FilterExpression => {
      let expression = compare('size', '>=', 10);
      for (let i = 0; i < 20000; i += 1) {
        expression = { kind: 'not', operand: expression };
      }
      return expression;
    };
    expect(evaluateFilter(nest(), row, access)).toBe(true);
    expect(filterEquals(nest(), nest())).toBe(true);
  });

  it('compares filters structurally, whatever the member order', () => {
    const a: FilterExpression = { kind: 'compare', property: 'size', operator: '>', value: 1 };
    const b = JSON.parse(
      '{"value":1,"operator":">","property":"size","kind":"compare"}',
    ) as FilterExpression;
    expect(filterEquals(a, b)).toBe(true);
    expect(filterEquals(a, { ...a, value: 2 })).toBe(false);
    expect(filterEquals({ kind: 'and', operands: [a] }, { kind: 'or', operands: [a] })).toBe(false);
    expect(filterEquals(undefined, undefined)).toBe(true);
    expect(filterEquals(a, undefined)).toBe(false);
    const nan = compare('size', '=', Number.NaN);
    expect(filterEquals(nan, compare('size', '=', Number.NaN))).toBe(true);
  });
});
