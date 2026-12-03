import { describe, expect, it } from 'vitest';

import { createTypeahead, nextRovingIndex, nextTreeItem } from '../src/index';
import type { RovingKeyOptions } from '../src/index';

const base: Omit<RovingKeyOptions, 'key' | 'index'> = {
  count: 4,
  orientation: 'vertical',
  wrap: true,
};
const move = (key: string, index: number, options: Partial<RovingKeyOptions> = {}) =>
  nextRovingIndex({ ...base, key, index, ...options });

describe('nextRovingIndex', () => {
  it('wraps past either end, or stays on the end item without wrap', () => {
    expect(move('ArrowDown', 3)).toBe(0);
    expect(move('ArrowUp', 0)).toBe(3);
    expect(move('ArrowDown', 3, { wrap: false })).toBe(3);
    expect(move('ArrowUp', 0, { wrap: false })).toBe(0);
    expect(move('ArrowDown', 1)).toBe(2);
  });

  it('goes to the first and last item with Home and End', () => {
    expect(move('Home', 2)).toBe(0);
    expect(move('End', 1)).toBe(3);
  });

  it('leaves keys off its axis and unrelated keys unhandled', () => {
    expect(move('ArrowRight', 1)).toBeUndefined();
    expect(move('ArrowDown', 1, { orientation: 'horizontal' })).toBeUndefined();
    expect(move('ArrowRight', 1, { orientation: 'horizontal' })).toBe(2);
    expect(move('Enter', 1)).toBeUndefined();
  });

  it('passes over disabled items only when asked to', () => {
    const isDisabled = (i: number) => i === 1 || i === 0;
    expect(move('ArrowDown', 3, { isDisabled, skipDisabled: true })).toBe(2);
    expect(move('Home', 3, { isDisabled, skipDisabled: true })).toBe(2);
    expect(move('ArrowDown', 3, { isDisabled })).toBe(0);
    expect(move('Home', 3, { isDisabled })).toBe(0);
  });

  it('returns nothing when no item is eligible', () => {
    const all = () => true;
    expect(move('ArrowDown', -1, { isDisabled: all, skipDisabled: true })).toBeUndefined();
    expect(move('Home', -1, { isDisabled: all, skipDisabled: true })).toBeUndefined();
    expect(move('ArrowDown', 0, { count: 0 })).toBeUndefined();
  });
});

describe('createTypeahead', () => {
  const labels = ['Copy', 'Cut', 'Delete', 'Duplicate', 'cancel'];

  it('accumulates characters typed within the timeout into one prefix', () => {
    let time = 0;
    const typeahead = createTypeahead({ now: () => time });
    expect(typeahead.match('d', labels, 0)).toBe(2);
    time = 100;
    expect(typeahead.match('u', labels, 2)).toBe(3);
  });

  it('reads labels lazily through matchAt and stops once matched', () => {
    let reads = 0;
    const typeahead = createTypeahead({ now: () => 0 });
    const found = typeahead.matchAt(
      'c',
      10_000,
      (i) => {
        reads += 1;
        return i === 1 ? 'Copy' : 'Other';
      },
      0,
    );
    expect(found).toBe(1);
    expect(reads).toBe(1);
  });

  it('starts a new prefix after the timeout', () => {
    let time = 0;
    const typeahead = createTypeahead({ now: () => time });
    expect(typeahead.match('d', labels, 0)).toBe(2);
    time = 600;
    expect(typeahead.match('u', labels, 2)).toBeUndefined();
  });

  it('cycles through items that start with a repeated character, ignoring case', () => {
    let time = 0;
    const typeahead = createTypeahead({ now: () => time });
    expect(typeahead.match('c', labels, 0)).toBe(1);
    time = 100;
    expect(typeahead.match('c', labels, 1)).toBe(4);
    time = 200;
    expect(typeahead.match('C', labels, 4)).toBe(0);
  });

  it('searches onward from the current item and wraps, skipping disabled items', () => {
    const typeahead = createTypeahead({ now: () => 0 });
    expect(typeahead.match('c', labels, 3, (i) => i === 4)).toBe(0);
  });
});

describe('nextTreeItem', () => {
  // a (open), a1 (closed parent), a2 (leaf), b (closed parent)
  const items = [
    { depth: 0, expandable: true, expanded: true },
    { depth: 1, expandable: true, expanded: false },
    { depth: 1, expandable: false, expanded: false },
    { depth: 0, expandable: true, expanded: false },
  ];
  const key = (k: string, index: number, pageItems?: number) =>
    nextTreeItem({
      key: k,
      index,
      count: items.length,
      item: (at: number) => items[at]!,
      ...(pageItems === undefined ? {} : { pageItems }),
    });

  it('moves one item, to the ends and by pages, clamping without wrap', () => {
    expect(key('ArrowDown', 3)).toEqual({ focus: 3 });
    expect(key('ArrowUp', 0)).toEqual({ focus: 0 });
    expect(key('ArrowDown', 1)).toEqual({ focus: 2 });
    expect(key('Home', 2)).toEqual({ focus: 0 });
    expect(key('End', 0)).toEqual({ focus: 3 });
    expect(key('PageDown', 0, 10)).toEqual({ focus: 3 });
    expect(key('PageUp', 3, 2)).toEqual({ focus: 1 });
    expect(key('PageDown', 0)).toBeUndefined();
  });

  it('expands a closed parent, then enters its first child, with Right', () => {
    expect(key('ArrowRight', 1)).toEqual({ expand: 1 });
    expect(key('ArrowRight', 0)).toEqual({ focus: 1 });
    expect(key('ArrowRight', 2)).toBeUndefined();
  });

  it('collapses an open parent, else moves to the parent, with Left', () => {
    expect(key('ArrowLeft', 0)).toEqual({ collapse: 0 });
    expect(key('ArrowLeft', 2)).toEqual({ focus: 0 });
    expect(key('ArrowLeft', 1)).toEqual({ focus: 0 });
    expect(key('ArrowLeft', 3)).toBeUndefined();
    expect(key('Enter', 0)).toBeUndefined();
  });
});
