import { describe, expect, it } from 'vitest';

import { replaceFilterExpressionAt } from '../src/index';
import type { FilterExpression, FilterExpressionPath } from '../src/index';

const first = { kind: 'compare', property: 'ready', operator: '=', value: true } as const;
const second = { ...first };
const text = { kind: 'text', text: 'report' } as const;
const empty = { kind: 'and', operands: [] } as const;
const disjunction = { kind: 'or', operands: [second, text, empty] } as const;
const basis = {
  kind: 'and',
  operands: [first, { kind: 'not', operand: disjunction }],
} as const satisfies FilterExpression;
const path = [1, 'operand', 0] as const;
const replacement = { ...second, value: null };
const address = { basis, path };

describe('nested filter edit addresses', () => {
  it('replaces one equal operand occurrence and shares the rest of the tree', () => {
    const edit = replaceFilterExpressionAt(basis, address, replacement);
    if (edit.status !== 'proposed' || edit.filter.kind !== 'and') {
      throw new Error('Expected the replacement in an AND root');
    }
    const [unaffected, negation] = edit.filter.operands;
    expect(unaffected).toBe(first);
    expect(edit.filter.operands).not.toBe(basis.operands);
    if (negation?.kind !== 'not' || negation.operand.kind !== 'or') {
      throw new Error('Expected the existing NOT and OR');
    }
    expect(negation.operand.operands[0]).toBe(replacement);
    expect(negation.operand.operands[1]).toBe(text);
    expect(negation.operand.operands[2]).toBe(empty);
    expect(disjunction.operands[0]).toBe(second);
    expect(replaceFilterExpressionAt(edit.filter, address, text)).toEqual({ status: 'stale' });
  });

  it('refuses a cleared root or a new root whose equal occurrences traded places', () => {
    const reordered = {
      kind: 'and',
      operands: [
        second,
        { kind: 'not', operand: { ...disjunction, operands: [first, text, empty] } },
      ],
    } as const satisfies FilterExpression;
    expect(reordered).toEqual(basis);
    expect(replaceFilterExpressionAt(reordered, address, replacement)).toEqual({ status: 'stale' });
    expect(replaceFilterExpressionAt(undefined, address, replacement)).toEqual({ status: 'stale' });
  });

  it('validates each step against its parent and accepts the empty root path', () => {
    const invalidPaths: FilterExpressionPath[] = [
      [1, 0],
      ['operand'],
      [1, 'operand', 3],
      [1, 'operand', 2, 0],
      [0, 0],
      [-1],
      [0.5],
      [Number.NaN],
      new Array<number>(1),
    ];
    for (const path of invalidPaths) {
      expect(replaceFilterExpressionAt(basis, { basis, path }, replacement)).toEqual({
        status: 'invalid-path',
      });
    }
    const root = { basis, path: [] };
    expect(replaceFilterExpressionAt(basis, root, replacement)).toEqual({
      status: 'proposed',
      filter: replacement,
    });
    expect(replaceFilterExpressionAt(basis, root, basis)).toEqual({ status: 'unchanged' });
  });

  it('walks and rebuilds deep paths without depending on the call stack', () => {
    let root: FilterExpression = second;
    const steps: 'operand'[] = [];
    for (let depth = 0; depth < 20_000; depth += 1) {
      root = { kind: 'not', operand: root };
      steps.push('operand');
    }
    const edit = replaceFilterExpressionAt(root, { basis: root, path: steps }, replacement);
    if (edit.status !== 'proposed') throw new Error('Expected a deep replacement');
    let result = edit.filter;
    for (let index = 0; index < steps.length; index += 1) {
      if (result.kind !== 'not') throw new Error('Expected a NOT ancestor');
      result = result.operand;
    }
    expect(result).toBe(replacement);
  });
});
