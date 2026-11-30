import { describe, expect, it } from 'vitest';

import { currentCursor, FIRST_CURSOR_PAGE, nextCursorPage, previousCursorPage } from '../src/index';

describe('cursor pages', () => {
  const second = nextCursorPage(FIRST_CURSOR_PAGE, 'c2');
  const third = nextCursorPage(second, 'c3');

  it('moves forward with the returned cursor and back to earlier pages', () => {
    expect([currentCursor(FIRST_CURSOR_PAGE), currentCursor(second), currentCursor(third)]).toEqual(
      [undefined, 'c2', 'c3'],
    );
    expect(currentCursor(previousCursorPage(third))).toBe('c2');
  });

  it('discards later pages when moving forward after going back', () => {
    expect(nextCursorPage(previousCursorPage(third), 'c3b').cursors).toEqual([
      undefined,
      'c2',
      'c3b',
    ]);
  });

  it('stays on the first page when going back from it', () => {
    expect(previousCursorPage(FIRST_CURSOR_PAGE)).toBe(FIRST_CURSOR_PAGE);
  });

  it('stays put when the source returns no next cursor', () => {
    expect(nextCursorPage(third, undefined)).toBe(third);
  });
});
