import type {
  AbortSignalLike,
  CollectionPage,
  CollectionQuery,
  ResourceRecord,
  ResourceSource,
} from '@wolfmcnally/hielo-core';

export interface ObjectValue {
  readonly name: string;
  readonly kind: 'prefix' | 'object';
}

export interface RequestLogEntry {
  readonly id: number;
  readonly what: string;
  outcome: 'pending' | 'done' | 'failed' | 'cancelled';
}

export interface SimulatedSettings {
  delayMs: number;
  fail: boolean;
  /** How many prefixes the simulated collection has (default four, named), and objects in each (default 7). */
  parents?: number;
  childrenPer?: number;
  /** Fails every n-th child listing, counting from the first. */
  failEvery?: number;
}

function prefixes(count: number | undefined): string[] {
  return count === undefined
    ? ['archive', 'logs', 'reports', 'uploads']
    : Array.from({ length: count }, (_, n) => `prefix-${String(n + 1).padStart(3, '0')}`);
}

function tree(settings: SimulatedSettings): ResourceRecord<ObjectValue>[] {
  const records: ResourceRecord<ObjectValue>[] = [];
  for (const prefix of prefixes(settings.parents)) {
    records.push({ id: `${prefix}/`, value: { name: prefix, kind: 'prefix' } });
    for (let i = 1; i <= (settings.childrenPer ?? 7); i += 1) {
      records.push({
        id: `${prefix}/${prefix}-${i}.txt`,
        value: { name: `${prefix}-${i}.txt`, kind: 'object' },
        parentId: `${prefix}/`,
        hasChildren: false,
      });
    }
  }
  return records;
}

/**
 * A remote object store simulated in the browser: every request waits `delayMs`, fails when
 * `fail` is set, honours cancellation, searches names on the server side and lists children
 * three at a time by cursor.
 */
export function createSimulatedSource(
  settings: SimulatedSettings,
  log: (entry: RequestLogEntry) => void,
): ResourceSource<ObjectValue> {
  const stored = tree(settings);
  let next = 1;
  let childListings = 0;

  function respond(
    what: string,
    members: ResourceRecord<ObjectValue>[],
    query: CollectionQuery,
    signal: AbortSignalLike,
    failing = settings.fail,
  ): Promise<CollectionPage<ObjectValue>> {
    const entry: RequestLogEntry = { id: next++, what, outcome: 'pending' };
    log(entry);
    return new Promise((resolve, reject) => {
      const onAbort = () => {
        clearTimeout(timer);
        entry.outcome = 'cancelled';
        log(entry);
        reject(signal.reason);
      };
      const timer = setTimeout(() => {
        signal.removeEventListener('abort', onAbort);
        if (failing) {
          entry.outcome = 'failed';
          log(entry);
          reject(new Error(`${what} failed (simulated)`));
          return;
        }
        const text = (query.text ?? '').trim().toLowerCase();
        const matching = text === '' ? members : members.filter((r) => r.value.name.includes(text));
        const page = query.page;
        const start =
          page?.kind === 'cursor' && page.cursor !== undefined ? Number(page.cursor) : 0;
        const end = page === undefined ? matching.length : start + page.size;
        entry.outcome = 'done';
        log(entry);
        resolve({
          items: matching.slice(start, end),
          ...(end < matching.length ? { nextCursor: String(end) } : {}),
        });
      }, settings.delayMs);
      signal.addEventListener('abort', onAbort);
    });
  }

  return {
    capabilities: {
      textSearch: true,
      filtering: false,
      sorting: false,
      paging: ['cursor'],
      totalCount: false,
      matchingCount: false,
      selectAllMatching: false,
    },
    loadRoots: (query, signal) =>
      respond(
        query.text ? `roots for "${query.text}"` : 'roots',
        stored.filter((r) => r.parentId === undefined),
        query,
        signal,
      ),
    loadChildren: (parentId, query, signal) => {
      childListings += 1;
      const periodic = settings.failEvery !== undefined && childListings % settings.failEvery === 0;
      return respond(
        `children of ${parentId}${query.page?.kind === 'cursor' && query.page.cursor ? ` from ${query.page.cursor}` : ''}`,
        stored.filter((r) => r.parentId === parentId),
        query,
        signal,
        settings.fail || periodic,
      );
    },
  };
}
