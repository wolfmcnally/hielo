/**
 * Navigation state for a cursor-paged source: the cursor that opened each page visited so far
 * (the first page's is undefined) and the page shown. A source that cannot count its pages
 * offers next and previous only.
 */
export interface CursorPages {
  readonly cursors: readonly (string | undefined)[];
  readonly index: number;
}

export const FIRST_CURSOR_PAGE: CursorPages = { cursors: [undefined], index: 0 };

/** The cursor to request for the page shown. */
export function currentCursor(pages: CursorPages): string | undefined {
  return pages.cursors[pages.index];
}

/** Moves to the next page, given the `nextCursor` the current page returned; none stays put. */
export function nextCursorPage(pages: CursorPages, nextCursor: string | undefined): CursorPages {
  if (nextCursor === undefined) {
    return pages;
  }
  return {
    cursors: [...pages.cursors.slice(0, pages.index + 1), nextCursor],
    index: pages.index + 1,
  };
}

/** Moves back one page, if there is one. */
export function previousCursorPage(pages: CursorPages): CursorPages {
  return pages.index === 0 ? pages : { cursors: pages.cursors, index: pages.index - 1 };
}
