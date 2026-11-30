import { describe, expect, it } from 'vitest';

import { createTreeNavigation } from '../src/lib/tree/tree-navigation';
import type { TreeModel } from '../src/lib/tree/tree-navigation';

// A displayed tree of depth `d`, labels and expansion: `[depth, label, expandable?, open?]`.
function model(items: readonly (readonly [number, string, boolean?, boolean?])[]): TreeModel {
  return {
    count: () => items.length,
    item: (at) => ({
      depth: items[at]![0],
      expandable: items[at]![2] ?? false,
      expanded: items[at]![3] ?? false,
    }),
    label: (at) => items[at]![1],
  };
}
const key = (
  k: string,
  mods: Partial<Record<'shiftKey' | 'ctrlKey' | 'metaKey' | 'altKey', boolean>> = {},
) => ({
  key: k,
  shiftKey: false,
  ctrlKey: false,
  metaKey: false,
  altKey: false,
  ...mods,
});

describe('tree keyboard model by position', () => {
  // docs (open) > 400 files; the tree is far longer than any rendered window.
  const files = Array.from({ length: 400 }, (_, n) => [1, `file ${n}`] as const);
  const long = model([[0, 'docs', true, true], ...files, [0, 'zeta']]);

  it('moves Left from a deep child to its parent far above, and End to the last item', () => {
    const navigation = createTreeNavigation();
    expect(navigation.command(key('ArrowLeft'), 399, long)).toEqual({ kind: 'focus', index: 0 });
    expect(navigation.command(key('End'), 0, long)).toEqual({ kind: 'focus', index: 401 });
  });

  it('moves ten items with Page Down and Page Up, clamping at the ends', () => {
    const navigation = createTreeNavigation();
    expect(navigation.command(key('PageDown'), 3, long)).toEqual({ kind: 'focus', index: 13 });
    expect(navigation.command(key('PageUp'), 3, long)).toEqual({ kind: 'focus', index: 0 });
  });

  it('finds a typeahead match anywhere in the displayed items', () => {
    const navigation = createTreeNavigation();
    expect(navigation.command(key('z'), 3, long)).toEqual({ kind: 'focus', index: 401 });
  });

  it('turns `*` into sibling expansion and leaves modified keys alone', () => {
    const navigation = createTreeNavigation();
    expect(navigation.command(key('*'), 5, long)).toEqual({ kind: 'expand-siblings', index: 5 });
    expect(navigation.command(key('ArrowDown', { altKey: true }), 5, long)).toBeUndefined();
    expect(navigation.command(key('F10', { shiftKey: true }), 5, long)).toEqual({ kind: 'menu' });
  });
});
