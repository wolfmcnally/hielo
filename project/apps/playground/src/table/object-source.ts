import {
  createComparator,
  evaluateFilter,
  matchesTokens,
  searchTokens,
} from '@wolfmcnally/hielo-core';
import type {
  AbortSignalLike,
  CollectionPage,
  CollectionQuery,
  FilterAccess,
  ResourceRecord,
  ResourceSource,
  SortColumn,
} from '@wolfmcnally/hielo-core';

import type { StoredObject } from './objects';

export interface ObjectSourceSettings {
  delayMs: number;
  fail: boolean;
  /** Requests wait until released. */
  hold: boolean;
  /** Whether the server counts its objects and matches; read when the source is created. */
  counts: boolean;
}

export interface SuggestionSettings {
  /** The next suggestion request fails; later ones answer. */
  failNext: boolean;
  /** Suggestion requests wait until released, then answer even if they were aborted. */
  hold: boolean;
}

export interface ObjectSource extends ResourceSource<StoredObject> {
  /** The server's objects; actions change them, and a reload shows the change. */
  readonly stored: ResourceRecord<StoredObject>[];
  /** Releases every held request. */
  release(): void;
  /** Stored names starting with the text, after the server's delay. Default limit 20. */
  suggestNames(
    text: string,
    settings: SuggestionSettings,
    limit?: number,
  ): Promise<{ value: string; label: string }[]>;
  /** Lets the oldest held suggestion request answer. */
  releaseSuggestion(): void;
}

export const objectAccess: FilterAccess<StoredObject> = {
  searchable: (value) => [value.name],
  property: (value, property) => (value as unknown as Record<string, unknown>)[property],
};

export const objectSort: Record<string, SortColumn<StoredObject>> = {
  name: { value: (v) => v.name },
  type: { value: (v) => v.type },
  size: { value: (v) => v.size },
  modified: { value: (v) => v.modified },
  readingState: { value: (v) => v.readingState },
};

/**
 * A remote object store simulated in the browser. The server searches, filters, sorts and
 * counts, unless told not to; it pages by offset or by cursor, as chosen at creation. Every request waits
 * `delayMs`, fails when `fail` is set, waits while `hold` is set, and honours cancellation.
 */
export function createObjectSource(
  records: readonly ResourceRecord<StoredObject>[],
  paging: 'offset' | 'cursor',
  settings: ObjectSourceSettings,
): ObjectSource {
  const stored = records.map((record) => ({ ...record, value: { ...record.value } }));
  const held: (() => void)[] = [];
  const heldSuggestions: (() => void)[] = [];
  const counts = settings.counts;

  function answer(query: CollectionQuery): CollectionPage<StoredObject> {
    const tokens = searchTokens(query.text ?? '');
    let matching = stored.filter(
      (record) =>
        matchesTokens(tokens, [record.value.name]) &&
        (query.filter === undefined || evaluateFilter(query.filter, record.value, objectAccess)),
    );
    if (query.sort !== undefined && query.sort.length > 0) {
      const compare = createComparator(query.sort, objectSort);
      matching = [...matching].sort((a, b) => compare(a.value, b.value));
    }
    const page = query.page;
    const size = page?.size ?? matching.length;
    const start =
      page?.kind === 'offset'
        ? (page.index - 1) * size
        : page?.kind === 'cursor' && page.cursor !== undefined
          ? Number(page.cursor)
          : 0;
    const end = start + size;
    return {
      items: matching.slice(start, end),
      ...(counts ? { totalCount: stored.length, matchingCount: matching.length } : {}),
      ...(page?.kind === 'cursor' && end < matching.length ? { nextCursor: String(end) } : {}),
    };
  }

  return {
    stored,
    capabilities: {
      textSearch: true,
      filtering: true,
      sorting: true,
      paging: [paging],
      totalCount: counts,
      matchingCount: counts,
      selectAllMatching: false,
    },
    release() {
      for (const resume of held.splice(0)) {
        resume();
      }
    },
    suggestNames(text, suggestion, limit = 20) {
      const wanted = text.trim().toLowerCase();
      // Read when the request is made, as a server would answer it.
      const names = [...new Set(stored.map((record) => record.value.name))]
        .filter((name) => name.toLowerCase().startsWith(wanted))
        .slice(0, limit)
        .map((name) => ({ value: name, label: name }));
      const failing = suggestion.failNext;
      suggestion.failNext = false;
      return new Promise((resolve, reject) => {
        const answer = () =>
          failing ? reject(new Error('Suggestions are unavailable (simulated)')) : resolve(names);
        if (suggestion.hold) {
          heldSuggestions.push(answer);
        } else {
          setTimeout(answer, settings.delayMs);
        }
      });
    },
    releaseSuggestion() {
      heldSuggestions.shift()?.();
    },
    loadRoots(query, signal: AbortSignalLike) {
      return new Promise((resolve, reject) => {
        let timer: ReturnType<typeof setTimeout> | undefined;
        const onAbort = () => {
          clearTimeout(timer);
          reject(signal.reason);
        };
        signal.addEventListener('abort', onAbort);
        const respond = () => {
          timer = setTimeout(() => {
            signal.removeEventListener('abort', onAbort);
            if (settings.fail) {
              reject(new Error('The object store is unavailable (simulated)'));
            } else {
              resolve(answer(query));
            }
          }, settings.delayMs);
        };
        if (settings.hold) {
          held.push(() => {
            if (!signal.aborted) {
              respond();
            }
          });
        } else {
          respond();
        }
      });
    },
  };
}
