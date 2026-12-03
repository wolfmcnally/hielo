import { describe, expect, it } from 'vitest';

import { createMoveIndex, validateMove, validatePlacement } from '../src/index';
import type { ResourceRecord } from '../src/index';

const rec = (id: string, parentId?: string): ResourceRecord<null> => ({
  id,
  value: null,
  ...(parentId === undefined ? {} : { parentId }),
});
// root ─ docs ─ guides ─ intro
//      └ src
const records = [
  rec('root'),
  rec('docs', 'root'),
  rec('guides', 'docs'),
  rec('intro', 'guides'),
  rec('src', 'root'),
  rec('other'),
];

describe('move validation', () => {
  it('accepts a move under another parent or to the roots', () => {
    expect(validateMove(records, ['guides'], 'src')).toBeUndefined();
    expect(validateMove(records, ['guides', 'src'], null)).toBeUndefined();
    expect(validateMove(records, ['intro', 'src'], 'other')).toBeUndefined();
  });

  it('refuses a target that is moved or lies under any moved resource', () => {
    expect(validateMove(records, ['docs'], 'docs')).toEqual({ kind: 'into-self' });
    expect(validateMove(records, ['docs'], 'intro')).toEqual({
      kind: 'into-descendant',
      id: 'docs',
    });
    expect(validateMove(records, ['src', 'docs'], 'guides')).toEqual({
      kind: 'into-descendant',
      id: 'docs',
    });
  });

  it('refuses unknown resources, unknown targets and moves that change nothing', () => {
    expect(validateMove(records, ['ghost'], 'src')).toEqual({
      kind: 'unknown-resource',
      id: 'ghost',
    });
    expect(validateMove(records, ['intro'], 'ghost')).toEqual({ kind: 'unknown-target' });
    expect(validateMove(records, ['docs', 'src'], 'root')).toEqual({ kind: 'no-change' });
    expect(validateMove(records, ['root'], null)).toEqual({ kind: 'no-change' });
  });

  it('refuses a target whose ancestry is incomplete or loops', () => {
    // A cached child list whose parent is no longer loaded: guides is missing.
    const partial = records.filter((record) => record.id !== 'guides');
    expect(validateMove(partial, ['docs'], 'intro')).toEqual({ kind: 'unverifiable' });
    const looped = [rec('a', 'b'), rec('b', 'a'), rec('m')];
    expect(validateMove(looped, ['m'], 'a')).toEqual({ kind: 'unverifiable' });
  });
});

describe('reorder validation', () => {
  // docs and src are children of root, in that order; guides is under docs.
  const order = ['docs', 'src'];

  it('accepts a reorder among siblings and refuses one that changes nothing', () => {
    expect(
      validatePlacement(records, 'src', { parent: 'root', before: 'docs' }, order),
    ).toBeUndefined();
    expect(
      validatePlacement(records, 'docs', { parent: 'root', before: null }, order),
    ).toBeUndefined();
    expect(validatePlacement(records, 'docs', { parent: 'root', before: 'src' }, order)).toEqual({
      kind: 'no-change',
    });
    expect(validatePlacement(records, 'src', { parent: 'root', before: null }, order)).toEqual({
      kind: 'no-change',
    });
  });

  it('refuses a placement under another parent and an anchor that is not a sibling', () => {
    expect(validatePlacement(records, 'guides', { parent: 'root', before: 'src' }, order)).toEqual({
      kind: 'other-parent',
    });
    expect(validatePlacement(records, 'src', { parent: 'root', before: 'guides' }, order)).toEqual({
      kind: 'invalid-anchor',
    });
    expect(validatePlacement(records, 'src', { parent: 'root', before: 'src' }, order)).toEqual({
      kind: 'invalid-anchor',
    });
  });

  it('still refuses a reparent that changes nothing', () => {
    expect(validateMove(records, ['src'], 'root')).toEqual({ kind: 'no-change' });
  });

  it('refuses a sibling anchor missing from order instead of wrapping with negative slice', () => {
    const siblings = [rec('root'), rec('a', 'root'), rec('b', 'root'), rec('c', 'root')];
    expect(validatePlacement(siblings, 'b', { parent: 'root', before: 'c' }, ['a', 'b'])).toEqual({
      kind: 'invalid-anchor',
    });
  });

  it('matches validateMove and validatePlacement through createMoveIndex', () => {
    const index = createMoveIndex(records);
    expect(index.validateMove(['src'], 'docs')).toBeUndefined();
    expect(index.validateMove(['docs'], 'intro')).toEqual({
      kind: 'into-descendant',
      id: 'docs',
    });
    expect(index.validateMove(['src'], 'root')).toEqual({ kind: 'no-change' });
    expect(
      index.validatePlacement('src', { parent: 'root', before: 'docs' }, ['docs', 'src']),
    ).toBeUndefined();
    expect(
      index.validatePlacement('src', { parent: 'root', before: 'docs' }, ['src', 'docs']),
    ).toEqual({ kind: 'no-change' });
  });
});
