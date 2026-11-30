import type {
  AbortSignalLike,
  CollectionPage,
  CollectionQuery,
  ResourceId,
  ResourceRecord,
  ResourceSource,
} from '@wolfmcnally/hielo-core';

/** A synthetic prefix node or a stored object, as an S3-style listing reports them. */
export interface CabinetEntry {
  readonly name: string;
  readonly kind: 'prefix' | 'object';
  /** The full key, ending in `/` for a prefix. */
  readonly key: string;
  readonly size?: number;
  /** An object whose key ends in `/`: a folder marker, a distinct resource from its prefix. */
  readonly marker?: boolean;
}

export interface PrefixSourceSettings {
  latencyMs: number;
}

export interface PrefixSource extends ResourceSource<CabinetEntry> {
  readonly settings: PrefixSourceSettings;
  /** The next listing of this prefix (`''` for the top level) fails once. */
  failNext(prefix: string): void;
  /**
   * Copy-and-delete rename: returns the new resource's id; the old one no longer exists. Throws,
   * changing nothing, when the new key is taken or the resource is a folder marker.
   */
  rename(id: ResourceId, name: string): ResourceId;
  /** Copy-and-delete move under `target` (a prefix id, or `null` for the top level); as rename. */
  move(id: ResourceId, target: ResourceId | null): ResourceId;
  /** How many stored objects a prefix holds, seen or not. */
  objectsUnder(id: ResourceId): number;
}

const PREFIX = 'prefix:';
const OBJECT = 'object:';
export const keyOf = (id: ResourceId) =>
  id.startsWith(PREFIX) ? id.slice(PREFIX.length) : id.slice(OBJECT.length);
const parentPrefix = (key: string) => {
  const trimmed = key.endsWith('/') ? key.slice(0, -1) : key;
  const slash = trimmed.lastIndexOf('/');
  return slash < 0 ? '' : trimmed.slice(0, slash + 1);
};
const nameOf = (key: string) => key.slice(parentPrefix(key).length);

function wait(ms: number, signal: AbortSignalLike): Promise<void> {
  return new Promise((resolve, reject) => {
    if (signal.aborted) {
      reject(signal.reason);
      return;
    }
    const timer = setTimeout(() => {
      signal.removeEventListener('abort', onAbort);
      resolve();
    }, ms);
    const onAbort = () => {
      clearTimeout(timer);
      reject(signal.reason);
    };
    signal.addEventListener('abort', onAbort);
  });
}

/**
 * A reference adapter over an in-memory specimen cabinet with S3-style listing: one prefix at a time
 * with the delimiter `/`, a page size and an opaque continuation cursor. Common prefixes
 * become synthetic `prefix:` resources whose children are unknown until listed, and objects
 * `object:` resources with no children, so a folder-marker object (`object:plates/`) stays a
 * distinct resource from the prefix (`prefix:plates/`) it resembles (ADR-005). It cannot search,
 * filter or sort and reports no counts, so it declares none of those (ADR-004).
 */
export function createPrefixSource(
  initial: readonly { readonly key: string; readonly size: number }[],
  settings: PrefixSourceSettings = { latencyMs: 400 },
): PrefixSource {
  const objects = new Map(initial.map((entry) => [entry.key, entry.size]));
  const failing = new Set<string>();

  function listing(prefix: string): ResourceRecord<CabinetEntry>[] {
    const prefixes = new Set<string>();
    const listed: ResourceRecord<CabinetEntry>[] = [];
    const parentId = prefix === '' ? undefined : `${PREFIX}${prefix}`;
    for (const [key, size] of [...objects].sort(([a], [b]) => (a < b ? -1 : a > b ? 1 : 0))) {
      if (!key.startsWith(prefix)) {
        continue;
      }
      const rest = key.slice(prefix.length);
      const slash = rest.indexOf('/');
      if (rest !== '' && slash >= 0 && slash < rest.length - 1) {
        prefixes.add(prefix + rest.slice(0, slash + 1));
        continue;
      }
      if (rest.endsWith('/') && rest !== '') {
        // A key such as `plates/` under the top level rolls up into its prefix.
        prefixes.add(key);
        continue;
      }
      listed.push({
        id: `${OBJECT}${key}`,
        value: {
          name: rest === '' ? `${nameOf(key)} (folder marker)` : rest,
          kind: 'object',
          key,
          size,
          ...(key.endsWith('/') ? { marker: true } : {}),
        },
        ...(parentId === undefined ? {} : { parentId }),
        hasChildren: false,
      });
    }
    const prefixRecords = [...prefixes].map((key): ResourceRecord<CabinetEntry> => ({
      id: `${PREFIX}${key}`,
      value: { name: nameOf(key), kind: 'prefix', key },
      ...(parentId === undefined ? {} : { parentId }),
    }));
    return [...prefixRecords, ...listed].sort((a, b) =>
      a.value.key < b.value.key ? -1 : a.value.key > b.value.key ? 1 : 0,
    );
  }

  async function list(
    prefix: string,
    query: CollectionQuery,
    signal: AbortSignalLike,
  ): Promise<CollectionPage<CabinetEntry>> {
    await wait(settings.latencyMs, signal);
    if (failing.delete(prefix)) {
      throw new Error(`Couldn't list ${prefix === '' ? 'the cabinet' : prefix}`);
    }
    const all = listing(prefix);
    const page = query.page?.kind === 'cursor' ? query.page : undefined;
    const start = page?.cursor === undefined ? 0 : Number(atob(page.cursor).split(':')[1]);
    const size = page?.size ?? all.length;
    const end = start + size;
    return {
      items: all.slice(start, end),
      ...(end < all.length ? { nextCursor: btoa(`after:${end}`) } : {}),
    };
  }

  // Copy-and-delete of one object or of everything under a prefix. The whole mapping is
  // computed first and refused, changing nothing, when a destination key already holds an
  // object that is not itself being moved, or when the source is a folder marker (which moves
  // with its folder).
  function relocate(id: ResourceId, to: string): ResourceId {
    const from = keyOf(id);
    const isPrefix = id.startsWith(PREFIX);
    if (!isPrefix && from.endsWith('/')) {
      throw new Error('A folder marker moves and is renamed with its folder');
    }
    const mapping = [...objects]
      .filter(([key]) => (isPrefix ? key.startsWith(from) : key === from))
      .map(([key, size]) => [key, to + key.slice(from.length), size] as const);
    const moving = new Set(mapping.map(([key]) => key));
    const taken = mapping.find(([, next]) => objects.has(next) && !moving.has(next));
    if (taken !== undefined) {
      throw new Error(`${taken[1]} already exists`);
    }
    for (const [key] of mapping) {
      objects.delete(key);
    }
    for (const [, next, size] of mapping) {
      objects.set(next, size);
    }
    return `${isPrefix ? PREFIX : OBJECT}${to}`;
  }

  return {
    settings,
    capabilities: {
      textSearch: false,
      filtering: false,
      sorting: false,
      paging: ['cursor'],
      totalCount: false,
      matchingCount: false,
      selectAllMatching: false,
    },
    loadRoots: (query, signal) => list('', query, signal),
    loadChildren: (parentId, query, signal) => list(keyOf(parentId), query, signal),
    failNext(prefix) {
      failing.add(prefix);
    },
    rename(id, name) {
      const key = keyOf(id);
      return relocate(id, parentPrefix(key) + name + (id.startsWith(PREFIX) ? '/' : ''));
    },
    move(id, target) {
      const key = keyOf(id);
      return relocate(id, (target === null ? '' : keyOf(target)) + nameOf(key));
    },
    objectsUnder(id) {
      const from = keyOf(id);
      return [...objects.keys()].filter((key) => key.startsWith(from)).length;
    },
  };
}

/** A specimen cabinet with nested prefixes, a folder marker, an empty-looking prefix and long listings. */
export const cabinetKeys = [
  { key: 'plates/', size: 0 },
  { key: 'plates/basalt-01.jpg', size: 204_800 },
  { key: 'plates/quartz-02.jpg', size: 198_400 },
  { key: 'plates/scans/rotation.mp4', size: 9_400_000 },
  ...Array.from({ length: 12 }, (_, index) => ({
    key: `notes/2026-11-${String(index + 1).padStart(2, '0')}.log`,
    size: 10_000 + index * 731,
  })),
  { key: 'cabinet/2025/quartz.csv', size: 48_000 },
  { key: 'cabinet/2025/mica.csv', size: 46_100 },
  { key: 'cabinet/2024/quartz.csv', size: 41_900 },
  { key: 'register.txt', size: 1_834 },
  { key: 'index.html', size: 4_200 },
];
