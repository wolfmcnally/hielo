import { describe, expect, it } from 'vitest';

import { keyboardDragStep, zoneAt } from '../src/lib/drag/drag.svelte.js';

const rect = { top: 100, height: 40 };

describe('zoneAt', () => {
  it('splits a list item into halves, and a tree item into quarters around inside', () => {
    expect(zoneAt(rect, 119, ['before', 'after'])).toBe('before');
    expect(zoneAt(rect, 121, ['before', 'after'])).toBe('after');
    expect(zoneAt(rect, 105, ['before', 'inside', 'after'])).toBe('before');
    expect(zoneAt(rect, 120, ['before', 'inside', 'after'])).toBe('inside');
    expect(zoneAt(rect, 135, ['before', 'inside', 'after'])).toBe('after');
  });

  it('never offers a zone the item does not accept', () => {
    expect(zoneAt(rect, 101, ['inside'])).toBe('inside');
    expect(zoneAt(rect, 139, ['before'])).toBe('before');
    expect(zoneAt(rect, 101, ['after'])).toBe('after');
    expect(zoneAt(rect, 101, ['inside', 'after'])).toBe('inside');
    expect(zoneAt(rect, 120, [])).toBeUndefined();
  });
});

describe('keyboardDragStep', () => {
  it('picks up, moves within the list, and drops or cancels', () => {
    const up = keyboardDragStep({ held: false }, ' ', 2, 5);
    expect(up).toEqual({ state: { held: true, index: 2 }, action: 'pickup' });
    const moved = keyboardDragStep(up!.state, 'ArrowUp', 2, 5);
    expect(moved).toEqual({ state: { held: true, index: 1 }, action: 'move', from: 2, to: 1 });
    expect(keyboardDragStep(moved!.state, 'Enter', 1, 5)?.action).toBe('drop');
    expect(keyboardDragStep(moved!.state, 'Escape', 1, 5)?.action).toBe('cancel');
  });

  it('stays at the ends, and leaves other keys alone', () => {
    const top = keyboardDragStep({ held: true, index: 0 }, 'ArrowUp', 0, 3);
    expect(top).toMatchObject({ action: 'move', from: 0, to: 0 });
    const bottom = keyboardDragStep({ held: true, index: 2 }, 'ArrowDown', 2, 3);
    expect(bottom).toMatchObject({ action: 'move', from: 2, to: 2 });
    expect(keyboardDragStep({ held: false }, 'ArrowDown', 0, 3)).toBeUndefined();
    expect(keyboardDragStep({ held: true, index: 1 }, 'Tab', 1, 3)).toBeUndefined();
  });
});
