// What a table or tree shows in place of rows: one classification and one way to clear the
// filters, shared by both views so they never disagree. Internal.
import { UnsupportedQueryError, type CollectionQuery } from '@wolfmcnally/hielo-core';

import type { HieloMessages } from '../locale/messages.js';

/**
 * `loading` before the first rows, `failed` when nothing loaded, `page` for an empty later page
 * (which says nothing about matches), `matches` for an empty filtered result, `none` for an
 * empty collection; `undefined` while there are rows to show.
 */
export type EmptyState = 'loading' | 'failed' | 'page' | 'matches' | 'none';

export function emptyStateOf(view: {
  readonly rowCount: number;
  readonly status: 'idle' | 'loading' | 'loaded' | 'error';
  readonly pageIndex: number | undefined;
  readonly query: CollectionQuery;
}): EmptyState | undefined {
  if (view.rowCount > 0) {
    return undefined;
  }
  if (view.status === 'loading' || view.status === 'idle') {
    return 'loading';
  }
  if (view.status === 'error') {
    return 'failed';
  }
  if ((view.pageIndex ?? 1) > 1) {
    return 'page';
  }
  return filtering(view.query) ? 'matches' : 'none';
}

/** Whether the query narrows the collection by free text or a structured filter. */
export const filtering = (query: CollectionQuery): boolean =>
  (query.text ?? '') !== '' || query.filter !== undefined;

/**
 * The text a failure shows: Hielo's own errors in the catalogue's words, an application's
 * error as its own message, and the catalogue's fallback for anything else.
 */
export function errorText(error: unknown, messages: HieloMessages['states']): string {
  if (error instanceof UnsupportedQueryError) {
    return {
      text: messages.unsupportedText,
      filter: messages.unsupportedFilter,
      sort: messages.unsupportedSort,
      page: messages.unsupportedPage,
    }[error.part];
  }
  return error instanceof Error && error.message !== '' ? error.message : messages.loadFailed;
}

/**
 * Whether reloading can recover: a refused query part fails again until whoever owns the query
 * changes it, so it offers no Retry.
 */
export const retryable = (error: unknown): boolean => !(error instanceof UnsupportedQueryError);

/**
 * The short text of a failure while earlier rows stay shown: the refused part in the
 * catalogue's words, otherwise that the latest results could not load.
 */
export function refreshText(error: unknown, messages: HieloMessages['states']): string {
  return error instanceof UnsupportedQueryError
    ? errorText(error, messages)
    : messages.refreshFailed;
}
