import type {
  AbortSignalLike,
  CollectionPage,
  CollectionQuery,
  ResourceId,
  ResourceRecord,
  ResourceSource,
} from '../src/index';

/**
 * A simulated S3-like remote source: cursor pages only, children listed per prefix on demand,
 * no counts, and `hasChildren` unknown for prefixes, as a common-prefix listing reports them.
 * `stored` is everything the server holds, including records no client has loaded yet. An
 * explicit request's page size governs and must be a positive integer; a cursor must be one
 * this source issued. An omitted page returns the whole listing.
 */
export function createRemoteObjectStore<T extends { readonly kind: string }>(
  stored: readonly ResourceRecord<T>[],
): ResourceSource<T> {
  function listed(record: ResourceRecord<T>): ResourceRecord<T> {
    const base = {
      id: record.id,
      value: record.value,
      ...(record.parentId === undefined ? {} : { parentId: record.parentId }),
    };
    return record.value.kind === 'prefix' ? base : { ...base, hasChildren: false };
  }

  function page(
    members: readonly ResourceRecord<T>[],
    query: CollectionQuery,
    signal: AbortSignalLike,
  ): Promise<CollectionPage<T>> {
    if (signal.aborted) {
      return Promise.reject(signal.reason);
    }
    const request = query.page;
    if (request === undefined) {
      return Promise.resolve({ items: members.map(listed) });
    }
    if (request.kind !== 'cursor') {
      return Promise.reject(new Error('this source pages by cursor only'));
    }
    if (!Number.isInteger(request.size) || request.size < 1) {
      return Promise.reject(new RangeError(`invalid page size: ${request.size}`));
    }
    const start = request.cursor === undefined ? 0 : Number(request.cursor);
    if (
      request.cursor !== undefined &&
      (!/^[0-9]+$/.test(request.cursor) || start <= 0 || start >= members.length)
    ) {
      return Promise.reject(new RangeError(`invalid cursor: ${request.cursor}`));
    }
    const end = start + request.size;
    const items = members.slice(start, end).map(listed);
    return Promise.resolve(end < members.length ? { items, nextCursor: String(end) } : { items });
  }

  return {
    capabilities: {
      textSearch: false,
      filtering: false,
      sorting: false,
      paging: ['cursor'],
      totalCount: false,
      matchingCount: false,
      selectAllMatching: false,
    },
    loadRoots: (query, signal) =>
      page(
        stored.filter((record) => record.parentId === undefined),
        query,
        signal,
      ),
    loadChildren: (parentId: ResourceId, query, signal) =>
      page(
        stored.filter((record) => record.parentId === parentId),
        query,
        signal,
      ),
  };
}
