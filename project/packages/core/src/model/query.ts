import type { FilterExpression } from '../filter/expression.js';

export interface SortRule {
  readonly columnId: string;
  readonly direction: 'asc' | 'desc';
}

export type PageKind = 'offset' | 'cursor';

/**
 * An offset page counts from 1. A cursor page starts at the source's first page when the
 * cursor is omitted.
 */
export type PageRequest =
  | { readonly kind: 'offset'; readonly index: number; readonly size: number }
  | { readonly kind: 'cursor'; readonly cursor?: string; readonly size: number };

/** What a collection is asked to show. Every part is optional and serializable. */
export interface CollectionQuery {
  /** The search box's text. */
  readonly text?: string;
  readonly filter?: FilterExpression;
  readonly sort?: readonly SortRule[];
  readonly page?: PageRequest;
}
