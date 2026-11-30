// Query helpers every view shares: removing parts of a query and returning to its first page.
import type { CollectionQuery, PageRequest } from '@wolfmcnally/hielo-core';

/** The query without the given parts. */
export function withoutParts(
  query: CollectionQuery,
  ...parts: readonly ('text' | 'filter' | 'sort' | 'page')[]
): CollectionQuery {
  const next: { -readonly [K in keyof CollectionQuery]: CollectionQuery[K] } = { ...query };
  for (const part of parts) {
    delete next[part];
  }
  return next;
}

/** The query from its first page, of the kind it already pages by; an unpaged query is unchanged. */
export function firstPage(query: CollectionQuery, size?: number): CollectionQuery {
  const page = query.page;
  if (page === undefined) {
    return query;
  }
  const next: PageRequest =
    page.kind === 'offset'
      ? { kind: 'offset', index: 1, size: size ?? page.size }
      : { kind: 'cursor', size: size ?? page.size };
  return { ...query, page: next };
}

/** The query without its text and filter, from the first page. */
export const clearFiltersQuery = (query: CollectionQuery): CollectionQuery =>
  firstPage(withoutParts(query, 'filter', 'text'));
